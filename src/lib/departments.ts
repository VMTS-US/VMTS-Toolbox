/**
 * Department groups: tidy names for the messy Microsoft 365 department values.
 * Pure functions only (no database access), so they work on the server and in tests.
 *
 * A group (e.g. "IT") lists the Microsoft 365 departments that belong to it ("IT", "IT USA"),
 * and can also take in every department that starts with a word (e.g. "TEC" for the stores).
 * A tool's audience can name groups, single departments, or both.
 */

/** A row of the `department_groups` table. */
export interface DepartmentGroup {
  id: string;
  name: string;
  departments: string[];
  /** Also include every department starting with this word, e.g. "TEC". Null for none. */
  match_prefix: string | null;
  revision: number;
  created_at: string;
  updated_at: string;
}

type GroupRule = Pick<DepartmentGroup, "name" | "departments" | "match_prefix">;

export function normalizeLabel(value: string | null | undefined): string {
  return (value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** Tidy spacing without changing capitals: "  IT   USA " -> "IT USA". */
export const cleanLabel = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");

/**
 * Is this Microsoft 365 department in the group? Listed departments match exactly (capitals and
 * extra spaces ignored). The prefix matches whole words only, so "TEC" takes in "TEC Mesa" but
 * not "Technology".
 */
export function groupContains(group: GroupRule, department: string | null | undefined): boolean {
  const dept = normalizeLabel(department);
  if (!dept) return false;
  if (group.departments.some((d) => normalizeLabel(d) === dept)) return true;
  const prefix = normalizeLabel(group.match_prefix);
  return !!prefix && (dept === prefix || dept.startsWith(`${prefix} `));
}

/** The groups a department belongs to (a department can be in more than one). */
export function groupsForDepartment<T extends GroupRule>(groups: T[], department: string | null | undefined): T[] {
  return groups.filter((group) => groupContains(group, department));
}

/**
 * Everything a person counts as, for matching a tool's audience: their own department
 * plus the names of every group it belongs to. All normalized.
 */
export function audienceKeysFor(department: string | null | undefined, groups: GroupRule[]): Set<string> {
  const keys = new Set<string>();
  const dept = normalizeLabel(department);
  if (!dept) return keys;
  keys.add(dept);
  for (const group of groupsForDepartment(groups, department)) keys.add(normalizeLabel(group.name));
  return keys;
}

/** Known departments that no group takes in yet, so admins can sort them. */
export function ungroupedDepartments(departments: string[], groups: GroupRule[]): string[] {
  return departments.filter((dept) => groupsForDepartment(groups, dept).length === 0);
}

/** Swap a renamed group in an audience list, keeping the order and dropping duplicates. */
export function renameInAudience(audience: string[], from: string, to: string): string[] {
  const out: string[] = [];
  for (const entry of audience) {
    const next = normalizeLabel(entry) === normalizeLabel(from) ? to : entry;
    if (!out.some((e) => normalizeLabel(e) === normalizeLabel(next))) out.push(next);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Admin input
// ---------------------------------------------------------------------------

export interface GroupInput {
  name: string;
  departments: string[];
  matchPrefix: string;
}

export type GroupInputErrors = Partial<Record<keyof GroupInput, string>>;

/** Check and tidy a group from the admin form. Runs on the server for every save. */
export function validateGroupInput(raw: unknown): { value?: GroupInput; errors: GroupInputErrors } {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: GroupInputErrors = {};

  const name = cleanLabel(input.name);
  const matchPrefix = cleanLabel(input.matchPrefix);
  const departments: string[] = [];
  for (const dept of Array.isArray(input.departments) ? input.departments.map(cleanLabel) : []) {
    if (dept && !departments.some((d) => normalizeLabel(d) === normalizeLabel(dept))) departments.push(dept);
  }

  if (!name) errors.name = "Enter a name.";
  else if (name.length > 60) errors.name = "Keep the name under 60 characters.";

  if (matchPrefix.length > 40) errors.matchPrefix = "Keep this under 40 characters.";

  if (departments.length > 200 || departments.some((d) => d.length > 100)) {
    errors.departments = "Too many departments, or one is too long.";
  } else if (departments.length === 0 && !matchPrefix) {
    errors.departments = "Add at least one department, or a starting word.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { name, departments, matchPrefix }, errors };
}
