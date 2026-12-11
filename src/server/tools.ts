import "server-only";
import { createAdminClient } from "@/utils/supabase/admin";
import { listDepartmentCounts, listGroupsForMatching } from "@/server/departments";
import type { DepartmentGroup } from "@/lib/departments";
import {
  compareTools,
  getToolsForPerson,
  normalizeLabel,
  slugify,
  type DashboardTool,
  type ToolInput,
  type ToolRecord,
  type ToolStatus,
} from "@/lib/tools";

// All tool data goes through here. Tables have RLS on with no policies, so only this
// server code (service role) can read or write them, always after checking who's asking.

const RECENT_LIMIT = 6;
const MAX_OPEN_REQUESTS_PER_PERSON = 5;

export class ToolsSetupError extends Error {
  constructor() {
    super("The tools tables aren't set up yet. Run supabase/setup/toolbox_schema.sql, then seed_tools.sql, in the Supabase SQL Editor.");
  }
}

export class ConflictError extends Error {}

export type DbError = { code?: string; message: string } | null;

export function check(error: DbError, context: string): void {
  if (!error) return;
  // 42P01: table missing (Postgres). PGRST205/PGRST202: table or function not found (PostgREST).
  if (error.code === "42P01" || error.code === "PGRST205" || error.code === "PGRST202") throw new ToolsSetupError();
  console.error(`[tools] ${context}:`, error.message);
  throw new Error("Something went wrong talking to the database. Try again.");
}

export const db = () => createAdminClient();

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export async function listTools(): Promise<ToolRecord[]> {
  const { data, error } = await db().from("tools").select("*");
  check(error, "list tools");
  return ((data ?? []) as ToolRecord[]).sort(compareTools);
}

export interface Dashboard {
  tools: DashboardTool[];
  favoriteIds: string[];
  recentIds: string[];
}

export async function getDashboard(
  profile: { id: string; department?: string | null },
  options: { isAdmin: boolean }
): Promise<Dashboard> {
  const client = db();
  const [tools, groups, favorites, visits] = await Promise.all([
    listTools(),
    listGroupsForMatching(),
    client.from("tool_favorites").select("tool_id").eq("profile_id", profile.id),
    client
      .from("tool_visits")
      .select("tool_id")
      .eq("profile_id", profile.id)
      .order("last_used_at", { ascending: false })
      .limit(RECENT_LIMIT * 2),
  ]);
  check(favorites.error, "list favorites");
  check(visits.error, "list visits");

  const visible = getToolsForPerson(tools, profile, { ...options, groups });
  const visibleIds = new Set(visible.map((tool) => tool.id));
  return {
    tools: visible,
    // Drop anything they can no longer see (moved department, tool retired...).
    favoriteIds: (favorites.data ?? []).map((row) => row.tool_id as string).filter((id) => visibleIds.has(id)),
    recentIds: (visits.data ?? [])
      .map((row) => row.tool_id as string)
      .filter((id) => visibleIds.has(id))
      .slice(0, RECENT_LIMIT),
  };
}

/** The tool, if this person is allowed to see it on their dashboard. */
async function getVisibleTool(
  toolId: string,
  profile: { department?: string | null },
  isAdmin: boolean
): Promise<DashboardTool | null> {
  const [{ data, error }, groups] = await Promise.all([
    db().from("tools").select("*").eq("id", toolId).maybeSingle(),
    listGroupsForMatching(),
  ]);
  check(error, "get tool");
  if (!data) return null;
  return getToolsForPerson([data as ToolRecord], profile, { isAdmin, groups })[0] ?? null;
}

export async function setFavorite(
  profile: { id: string; department?: string | null },
  isAdmin: boolean,
  toolId: string,
  favorite: boolean
): Promise<void> {
  const client = db();
  if (!favorite) {
    const { error } = await client.from("tool_favorites").delete().eq("profile_id", profile.id).eq("tool_id", toolId);
    check(error, "remove favorite");
    return;
  }
  if (!(await getVisibleTool(toolId, profile, isAdmin))) throw new Error("That tool isn't available to you.");
  const { error } = await client
    .from("tool_favorites")
    .upsert({ profile_id: profile.id, tool_id: toolId }, { onConflict: "profile_id,tool_id", ignoreDuplicates: true });
  check(error, "add favorite");
}

export async function recordVisit(
  profile: { id: string; department?: string | null },
  isAdmin: boolean,
  toolId: string
): Promise<void> {
  if (!(await getVisibleTool(toolId, profile, isAdmin))) return;
  const { error } = await db().rpc("record_tool_visit", { p_profile_id: profile.id, p_tool_id: toolId });
  check(error, "record visit");
}

export async function createAccessRequest(profileId: string, message: string): Promise<void> {
  const client = db();
  const { count, error: countError } = await client
    .from("access_requests")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", profileId)
    .eq("status", "open");
  check(countError, "count requests");
  if ((count ?? 0) >= MAX_OPEN_REQUESTS_PER_PERSON) {
    throw new Error("You already have several requests waiting. An admin will get back to you soon.");
  }
  const { error } = await client.from("access_requests").insert({ profile_id: profileId, message });
  check(error, "create request");
}

// ---------------------------------------------------------------------------
// Admin: tools
// ---------------------------------------------------------------------------

function toRow(input: ToolInput) {
  return {
    name: input.name,
    description: input.description,
    url: input.url || null,
    kind: input.kind,
    section: input.section,
    icon: input.icon,
    status: input.status,
    network_only: input.networkOnly,
    audience_departments: input.departments,
  };
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const { data, error } = await db().from("tools").select("slug").like("slug", `${base}%`);
  check(error, "check slugs");
  const taken = new Set((data ?? []).map((row) => row.slug as string));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

export async function createTool(input: ToolInput, actorId: string): Promise<ToolRecord> {
  const client = db();
  const { data: last, error: lastError } = await client
    .from("tools")
    .select("sort_order")
    .eq("section", input.section)
    .order("sort_order", { ascending: false })
    .limit(1);
  check(lastError, "find last in section");

  const { data, error } = await client
    .from("tools")
    .insert({
      ...toRow(input),
      slug: await uniqueSlug(input.name),
      sort_order: (last?.[0]?.sort_order ?? 0) + 10,
      updated_by: actorId,
    })
    .select("*")
    .single();
  check(error, "create tool");
  return data as ToolRecord;
}

/** Save an edit, unless someone else changed the tool since this admin opened it. */
export async function updateTool(id: string, revision: number, input: ToolInput, actorId: string): Promise<ToolRecord> {
  const { data, error } = await db()
    .from("tools")
    .update({ ...toRow(input), revision: revision + 1, updated_at: new Date().toISOString(), updated_by: actorId })
    .eq("id", id)
    .eq("revision", revision)
    .select("*");
  check(error, "update tool");
  if (!data || data.length === 0) {
    throw new ConflictError("Someone else changed this tool while you were editing. Close this, then try again.");
  }
  return data[0] as ToolRecord;
}

export async function setToolStatus(id: string, status: ToolStatus, actorId: string): Promise<ToolRecord> {
  const client = db();
  const { data: current, error: readError } = await client.from("tools").select("*").eq("id", id).maybeSingle();
  check(readError, "read tool");
  if (!current) throw new Error("That tool no longer exists.");
  if (status === "live" && !current.url) throw new Error("Add a web address before making this tool live.");

  const { data, error } = await client
    .from("tools")
    .update({ status, revision: current.revision + 1, updated_at: new Date().toISOString(), updated_by: actorId })
    .eq("id", id)
    .select("*")
    .single();
  check(error, "set status");
  return data as ToolRecord;
}

/** Move a tool one place up or down within its section (and kind). Renumbers the section 10, 20, 30... */
export async function moveTool(id: string, direction: "up" | "down"): Promise<void> {
  const client = db();
  const { data: tool, error: readError } = await client.from("tools").select("*").eq("id", id).maybeSingle();
  check(readError, "read tool");
  if (!tool) throw new Error("That tool no longer exists.");

  // Retired tools are hidden in the admin list by default, so leave them out of the order too.
  let siblingsQuery = client
    .from("tools")
    .select("id, name, section, sort_order")
    .eq("section", tool.section)
    .eq("kind", tool.kind);
  if (tool.status !== "retired") siblingsQuery = siblingsQuery.neq("status", "retired");
  const { data: siblings, error } = await siblingsQuery;
  check(error, "list section");

  const ordered = [...(siblings ?? [])].sort(compareTools);
  const index = ordered.findIndex((row) => row.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= ordered.length) return;
  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];

  const changes = ordered
    .map((row, i) => ({ id: row.id, sort_order: (i + 1) * 10, before: row.sort_order }))
    .filter((row) => row.sort_order !== row.before);
  for (const change of changes) {
    const { error: updateError } = await client.from("tools").update({ sort_order: change.sort_order }).eq("id", change.id);
    check(updateError, "reorder");
  }
}

/**
 * Single departments to offer in the audience picker: from people's profiles, the groups,
 * and any already used on tools (leaving out group names, which are offered separately).
 */
export async function listKnownDepartments(tools: ToolRecord[], groups: DepartmentGroup[]): Promise<string[]> {
  const counts = await listDepartmentCounts();
  const groupNames = new Set(groups.map((g) => normalizeLabel(g.name)));
  const byKey = new Map<string, string>();
  const used = tools.flatMap((t) => t.audience_departments).filter((d) => !groupNames.has(normalizeLabel(d)));
  for (const value of [...counts.keys(), ...groups.flatMap((g) => g.departments), ...used]) {
    const label = (value || "").trim().replace(/\s+/g, " ");
    if (label && !byKey.has(normalizeLabel(label))) byKey.set(normalizeLabel(label), label);
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

// ---------------------------------------------------------------------------
// Admin: usage and access requests
// ---------------------------------------------------------------------------

export interface ToolUsage {
  toolId: string;
  name: string;
  opens: number;
  people: number;
}

export async function getToolUsage(): Promise<ToolUsage[]> {
  const client = db();
  const [{ data: visits, error }, tools] = await Promise.all([client.from("tool_visits").select("tool_id, use_count"), listTools()]);
  check(error, "usage");
  const names = new Map(tools.map((tool) => [tool.id, tool.name]));
  const totals = new Map<string, ToolUsage>();
  for (const visit of visits ?? []) {
    const id = visit.tool_id as string;
    const entry = totals.get(id) ?? { toolId: id, name: names.get(id) ?? "Deleted tool", opens: 0, people: 0 };
    entry.opens += visit.use_count as number;
    entry.people += 1;
    totals.set(id, entry);
  }
  return [...totals.values()].sort((a, b) => b.opens - a.opens);
}

export type RequestStatus = "open" | "done" | "declined";

export interface AccessRequest {
  id: string;
  message: string;
  status: RequestStatus;
  created_at: string;
  resolved_at: string | null;
  requester: { id: string; name: string; email: string; department: string | null; job_title: string | null } | null;
  resolverName: string | null;
}

type PersonRow = {
  id: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string;
  department: string | null;
  job_title: string | null;
};

const personName = (p: PersonRow) => p.full_name || [p.first_name, p.last_name].filter(Boolean).join(" ") || p.email;

export async function listAccessRequests(): Promise<AccessRequest[]> {
  const client = db();
  const { data, error } = await client
    .from("access_requests")
    .select("id, profile_id, message, status, created_at, resolved_at, resolved_by")
    .order("created_at", { ascending: false })
    .limit(200);
  check(error, "list requests");
  const rows = data ?? [];

  const ids = [...new Set(rows.flatMap((row) => [row.profile_id, row.resolved_by]).filter(Boolean))] as string[];
  const people = new Map<string, PersonRow>();
  if (ids.length > 0) {
    const { data: profiles, error: profilesError } = await client
      .from("profiles")
      .select("id, full_name, first_name, last_name, email, department, job_title")
      .in("id", ids);
    check(profilesError, "request people");
    for (const p of (profiles ?? []) as PersonRow[]) people.set(p.id, p);
  }

  return rows.map((row) => {
    const requester = people.get(row.profile_id);
    const resolver = row.resolved_by ? people.get(row.resolved_by) : undefined;
    return {
      id: row.id,
      message: row.message,
      status: row.status as RequestStatus,
      created_at: row.created_at,
      resolved_at: row.resolved_at,
      requester: requester
        ? { id: requester.id, name: personName(requester), email: requester.email, department: requester.department, job_title: requester.job_title }
        : null,
      resolverName: resolver ? personName(resolver) : null,
    };
  });
}

export async function countOpenAccessRequests(): Promise<number> {
  const { count, error } = await db().from("access_requests").select("id", { count: "exact", head: true }).eq("status", "open");
  check(error, "count open requests");
  return count ?? 0;
}

export async function resolveAccessRequest(id: string, status: RequestStatus, actorId: string): Promise<void> {
  const { error } = await db()
    .from("access_requests")
    .update(
      status === "open"
        ? { status, resolved_at: null, resolved_by: null }
        : { status, resolved_at: new Date().toISOString(), resolved_by: actorId }
    )
    .eq("id", id);
  check(error, "resolve request");
}
