import "server-only";
import { normalizeLabel, renameInAudience, type DepartmentGroup, type GroupInput } from "@/lib/departments";
import { check, ConflictError, db, ToolsSetupError } from "@/server/tools";

// Department groups (see lib/departments). Same rules as the tools tables: RLS on with no
// policies, so only this server code (service role) reads or writes them.

export class GroupsSetupError extends Error {
  constructor() {
    super(
      "Department groups aren't set up yet. Run supabase/setup/toolbox_schema.sql, then seed_department_groups.sql, in the Supabase SQL Editor."
    );
  }
}

const byName = (a: DepartmentGroup, b: DepartmentGroup) => a.name.localeCompare(b.name);

export async function listGroups(): Promise<DepartmentGroup[]> {
  const { data, error } = await db().from("department_groups").select("*");
  try {
    check(error, "list groups");
  } catch (e) {
    throw e instanceof ToolsSetupError ? new GroupsSetupError() : e;
  }
  return ((data ?? []) as DepartmentGroup[]).sort(byName);
}

/**
 * Groups for deciding who sees which tools. If the table isn't set up yet, there are no
 * groups, and tools fall back to matching single departments, so the dashboard keeps working.
 */
export async function listGroupsForMatching(): Promise<DepartmentGroup[]> {
  try {
    return await listGroups();
  } catch (error) {
    if (error instanceof GroupsSetupError) return [];
    throw error;
  }
}

/** Each Microsoft 365 department people have, with how many people (active or not) have it. */
export async function listDepartmentCounts(): Promise<Map<string, number>> {
  const { data, error } = await db().from("profiles").select("department").not("department", "is", null);
  check(error, "list departments");
  const labels = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const row of data ?? []) {
    const label = String(row.department ?? "").trim().replace(/\s+/g, " ");
    if (!label) continue;
    const key = normalizeLabel(label);
    if (!labels.has(key)) labels.set(key, label);
    const first = labels.get(key)!;
    counts.set(first, (counts.get(first) ?? 0) + 1);
  }
  return counts;
}

function toRow(input: GroupInput) {
  return { name: input.name, departments: input.departments, match_prefix: input.matchPrefix || null };
}

const DUPLICATE = "23505";

function checkSave(error: { code?: string; message: string } | null, name: string, context: string) {
  if (error?.code === DUPLICATE) throw new Error(`There's already a group called ${name}.`);
  check(error, context);
}

export async function createGroup(input: GroupInput, actorId: string): Promise<DepartmentGroup> {
  const { data, error } = await db()
    .from("department_groups")
    .insert({ ...toRow(input), updated_by: actorId })
    .select("*")
    .single();
  checkSave(error, input.name, "create group");
  return data as DepartmentGroup;
}

/**
 * Save an edit, unless someone else changed the group since this admin opened it.
 * A rename also updates every tool that names the group, so nobody loses access.
 */
export async function updateGroup(id: string, revision: number, input: GroupInput, actorId: string): Promise<DepartmentGroup> {
  const client = db();
  const { data: current, error: readError } = await client.from("department_groups").select("name").eq("id", id).maybeSingle();
  check(readError, "read group");
  if (!current) throw new Error("That group no longer exists.");

  const { data, error } = await client
    .from("department_groups")
    .update({ ...toRow(input), revision: revision + 1, updated_at: new Date().toISOString(), updated_by: actorId })
    .eq("id", id)
    .eq("revision", revision)
    .select("*");
  checkSave(error, input.name, "update group");
  if (!data || data.length === 0) {
    throw new ConflictError("Someone else changed this group while you were editing. Close this, then try again.");
  }

  const oldName = current.name as string;
  if (oldName !== input.name) await renameGroupInTools(oldName, input.name, actorId);
  return data[0] as DepartmentGroup;
}

async function renameGroupInTools(from: string, to: string, actorId: string): Promise<void> {
  const client = db();
  const { data: tools, error } = await client.from("tools").select("id, audience_departments, revision");
  check(error, "list tools for rename");
  for (const tool of tools ?? []) {
    const audience = tool.audience_departments as string[];
    if (!audience.some((entry) => normalizeLabel(entry) === normalizeLabel(from))) continue;
    const { error: updateError } = await client
      .from("tools")
      .update({
        audience_departments: renameInAudience(audience, from, to),
        revision: (tool.revision as number) + 1,
        updated_at: new Date().toISOString(),
        updated_by: actorId,
      })
      .eq("id", tool.id);
    check(updateError, "rename group in tool");
  }
}

/** Delete a group, unless a tool still uses it (deleting it would hide that tool from people). */
export async function deleteGroup(id: string): Promise<void> {
  const client = db();
  const { data: group, error: readError } = await client.from("department_groups").select("name").eq("id", id).maybeSingle();
  check(readError, "read group");
  if (!group) return;

  const { data: tools, error } = await client.from("tools").select("name, audience_departments");
  check(error, "list tools for delete");
  const users = (tools ?? [])
    .filter((tool) => (tool.audience_departments as string[]).some((entry) => normalizeLabel(entry) === normalizeLabel(group.name)))
    .map((tool) => tool.name as string);
  if (users.length > 0) {
    const list = users.length > 3 ? `${users.slice(0, 3).join(", ")} and ${users.length - 3} more` : users.join(", ");
    throw new Error(`${group.name} is still used by ${list}. Change who can see ${users.length === 1 ? "that tool" : "those tools"} first.`);
  }

  const { error: deleteError } = await client.from("department_groups").delete().eq("id", id);
  check(deleteError, "delete group");
}
