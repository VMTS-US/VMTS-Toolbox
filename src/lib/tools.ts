/**
 * Toolbox tools and quick links: types, visibility rules and input checks.
 * Pure functions only (no database access), so they work on the server and in tests.
 *
 * Visibility:
 *   - `audience_departments` empty  -> everyone sees it.
 *   - otherwise each entry is a department group name ("IT") or a single Microsoft 365
 *     department ("IT USA"). A person sees the tool if their department is listed, or is in
 *     a listed group (see lib/departments). Capitals and extra spaces are ignored.
 *   - Admins see every tool that isn't retired, with a label saying who it's for.
 *   - Retired tools never show on the dashboard (they stay in /admin/tools to restore).
 * Filtering runs on the server, so people never receive tools they can't see.
 */
import { audienceKeysFor, normalizeLabel, type DepartmentGroup } from "./departments.ts";

export { normalizeLabel };

type Groups = Pick<DepartmentGroup, "name" | "departments" | "match_prefix">[];

export const TOOL_ICON_KEYS = [
  "wrench",
  "house",
  "id-badge",
  "book",
  "headset",
  "address-book",
  "kanban",
  "receipt",
  "calculator",
  "clipboard-text",
  "calendar",
  "chart-line",
  "megaphone",
  "buildings",
  "file-x",
  "truck",
  "shopping-cart",
  "tag",
  "currency-dollar",
  "key",
  "user-gear",
  "siren",
  "robot",
  "file-text",
  "list-checks",
  "cube",
  "map-pin",
  "heartbeat",
  "download",
  "storefront",
  "magnifying-glass",
  "link",
] as const;
export type ToolIconKey = (typeof TOOL_ICON_KEYS)[number];

export const TOOL_KINDS = ["tool", "link"] as const;
export type ToolKind = (typeof TOOL_KINDS)[number];

export const TOOL_STATUSES = ["live", "coming_soon", "retired"] as const;
export type ToolStatus = (typeof TOOL_STATUSES)[number];

export const TOOL_STATUS_LABELS: Record<ToolStatus, string> = {
  live: "Live",
  coming_soon: "Coming soon",
  retired: "Retired",
};

/** Section that always comes first on the dashboard. */
export const EVERYONE_SECTION = "Everyone";

/** A row of the `tools` table. */
export interface ToolRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  url: string | null;
  kind: ToolKind;
  section: string;
  icon: string;
  status: ToolStatus;
  network_only: boolean;
  audience_departments: string[];
  sort_order: number;
  revision: number;
  created_at: string;
  updated_at: string;
}

/** A tool as sent to someone's dashboard. */
export interface DashboardTool {
  id: string;
  name: string;
  description: string;
  url: string | null;
  kind: ToolKind;
  section: string;
  icon: ToolIconKey;
  status: Exclude<ToolStatus, "retired">;
  networkOnly: boolean;
  /** Admins only: who the tool is limited to. */
  restrictedTo?: string;
}

export function isToolIconKey(value: string): value is ToolIconKey {
  return (TOOL_ICON_KEYS as readonly string[]).includes(value);
}

/**
 * Does this person match the tool's audience, directly or through one of their department's
 * groups? An empty audience matches everyone.
 */
export function canSeeTool(
  tool: Pick<ToolRecord, "audience_departments">,
  person: { department?: string | null } | null,
  groups: Groups = []
): boolean {
  if (tool.audience_departments.length === 0) return true;
  const keys = audienceKeysFor(person?.department, groups);
  return tool.audience_departments.some((entry) => keys.has(normalizeLabel(entry)));
}

/** Sections in dashboard order: "Everyone" first, then A–Z. */
export function compareSections(a: string, b: string): number {
  if (a === b) return 0;
  if (a === EVERYONE_SECTION) return -1;
  if (b === EVERYONE_SECTION) return 1;
  return a.localeCompare(b);
}

/** Tools in display order: by section, then the admin's order, then name. */
export function compareTools(
  a: Pick<ToolRecord, "section" | "sort_order" | "name">,
  b: Pick<ToolRecord, "section" | "sort_order" | "name">
): number {
  return compareSections(a.section, b.section) || a.sort_order - b.sort_order || a.name.localeCompare(b.name);
}

/** The tools and quick links this person should see, in display order. */
export function getToolsForPerson(
  tools: ToolRecord[],
  person: { department?: string | null } | null,
  options: { isAdmin?: boolean; groups?: Groups } = {}
): DashboardTool[] {
  const keys = audienceKeysFor(person?.department, options.groups ?? []);
  return tools
    .filter((tool) => tool.status !== "retired")
    .filter(
      (tool) =>
        options.isAdmin ||
        tool.audience_departments.length === 0 ||
        tool.audience_departments.some((entry) => keys.has(normalizeLabel(entry)))
    )
    .sort(compareTools)
    .map((tool) => ({
      id: tool.id,
      name: tool.name,
      description: tool.description,
      url: tool.status === "live" ? tool.url : null,
      kind: tool.kind,
      section: tool.section,
      icon: isToolIconKey(tool.icon) ? tool.icon : "wrench",
      status: tool.status as DashboardTool["status"],
      networkOnly: tool.network_only,
      ...(options.isAdmin && tool.audience_departments.length > 0
        ? { restrictedTo: tool.audience_departments.join(", ") }
        : {}),
    }));
}

// ---------------------------------------------------------------------------
// Admin input
// ---------------------------------------------------------------------------

export interface ToolInput {
  name: string;
  description: string;
  url: string;
  kind: ToolKind;
  section: string;
  icon: string;
  status: ToolStatus;
  networkOnly: boolean;
  /** Empty = everyone. */
  departments: string[];
}

export type ToolInputErrors = Partial<Record<keyof ToolInput, string>>;

const clean = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");

/**
 * Check and tidy a tool from the admin form. Runs on the server for every save
 * (the form's own checks are only a convenience).
 */
export function validateToolInput(raw: unknown): { value?: ToolInput; errors: ToolInputErrors } {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: ToolInputErrors = {};

  const name = clean(input.name);
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const url = typeof input.url === "string" ? input.url.trim() : "";
  const kind = input.kind as ToolKind;
  const section = clean(input.section);
  const icon = typeof input.icon === "string" ? input.icon : "";
  const status = input.status as ToolStatus;
  const networkOnly = input.networkOnly === true;
  // Tidy, drop blanks and duplicates (keeping the first spelling).
  const departments: string[] = [];
  for (const dept of Array.isArray(input.departments) ? input.departments.map(clean) : []) {
    if (dept && !departments.some((d) => normalizeLabel(d) === normalizeLabel(dept))) departments.push(dept);
  }

  if (!name) errors.name = "Enter a name.";
  else if (name.length > 80) errors.name = "Keep the name under 80 characters.";

  if (description.length > 200) errors.description = "Keep the description under 200 characters.";

  if (url) {
    let parsed: URL | null = null;
    try {
      parsed = new URL(url);
    } catch {
      parsed = null;
    }
    if (!parsed || !["http:", "https:"].includes(parsed.protocol)) {
      errors.url = "Enter a full web address starting with http:// or https://";
    } else if (url.length > 2000) {
      errors.url = "That address is too long.";
    }
  } else if (status === "live") {
    errors.url = "A live tool needs a web address. Or set it to Coming soon.";
  }

  if (!TOOL_KINDS.includes(kind)) errors.kind = "Choose tool or quick link.";
  if (!section) errors.section = "Enter a section.";
  else if (section.length > 60) errors.section = "Keep the section under 60 characters.";
  if (!isToolIconKey(icon)) errors.icon = "Choose an icon.";
  if (!TOOL_STATUSES.includes(status)) errors.status = "Choose a status.";
  if (departments.length > 50 || departments.some((d) => d.length > 100)) {
    errors.departments = "Too many departments, or one is too long.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return {
    value: { name, description, url, kind, section, icon, status, networkOnly, departments },
    errors,
  };
}

/** URL-safe key from a name, e.g. "PO Deletion" -> "po-deletion". */
export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "tool"
  );
}
