/**
 * Toolbox tool registry and visibility rules.
 *
 * Visibility model:
 *   - A tool with no `audience` is for everyone.
 *   - A tool with an `audience` is shown only to people whose profile matches it:
 *     their department is in `departments`, OR their job title is in `jobTitles`.
 *   - Matching is case-insensitive and ignores extra spaces. Department and job title
 *     come from Microsoft 365 (Entra ID) and are refreshed on every sign-in.
 *   - Admins see every tool (restricted ones are labelled) so they can check the setup.
 *   - Filtering runs on the server: people never receive tools they can't see.
 *
 * Planned: move this list into a Supabase table managed from /admin, and add
 * `locations` (store/branch) to `ToolAudience`.
 */

/** Icon keys map to Phosphor icons in src/components/tools/ToolBrowser.tsx. */
export type ToolIconKey =
  | "house"
  | "id-badge"
  | "book"
  | "headset"
  | "search"
  | "storefront";

export type ToolCategory = "Company" | "Branch Operations" | "IT & Support";

export interface ToolAudience {
  departments?: string[];
  jobTitles?: string[];
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  icon: ToolIconKey;
  /** Omit for tools that are not available yet; they render as "Coming soon". */
  href?: string;
  /** Opens in a new tab (anything outside the Toolbox). */
  external?: boolean;
  /** Short caveat shown on the tile, e.g. network requirements. */
  note?: string;
  /** Omit to show the tool to everyone. */
  audience?: ToolAudience;
}

/** A tool as sent to the dashboard, with a label describing who can see it (admins only). */
export interface VisibleTool extends Tool {
  restrictedTo?: string;
}

/** Display order of the sections on the dashboard. */
export const TOOL_CATEGORIES: ToolCategory[] = ["Company", "Branch Operations", "IT & Support"];

export const TOOLS: Tool[] = [
  {
    id: "the-reef",
    name: "The REEF",
    description: "Company intranet: news, announcements and team sites.",
    category: "Company",
    icon: "house",
    href: "https://vanmarckegroup.sharepoint.com/sites/TheREEF",
    external: true,
  },
  {
    id: "hr-portal",
    name: "HR Portal",
    description: "Pay, time off, benefits and HR contacts.",
    category: "Company",
    icon: "id-badge",
    href: "https://vanmarckegroup.sharepoint.com/sites/TheREEF/SitePages/Human-Resources.aspx?csf=1&web=1&e=g0wq8j",
    external: true,
  },
  {
    id: "employee-handbook",
    name: "Employee Handbook",
    description: "Company policies and expectations (PDF).",
    category: "Company",
    icon: "book",
    href: "https://vanmarckegroup.sharepoint.com/:b:/r/sites/IntranetTest/SiteAssets/Employee%20Handbook%202023.pdf?csf=1&web=1&e=gszn6W",
    external: true,
  },
  {
    id: "product-lookup",
    name: "Product Lookup",
    description: "Search products, pricing and availability across branches.",
    category: "Branch Operations",
    icon: "search",
  },
  {
    id: "store-resources",
    name: "Store Resources",
    description: "Branch procedures, forms and counter references.",
    category: "Branch Operations",
    icon: "storefront",
  },
  {
    id: "it-dashboard",
    name: "IT Dashboard",
    description: "Submit and track IT help requests.",
    category: "IT & Support",
    icon: "headset",
    href: "http://10.200.100.77:3000/it-helpdesk.html",
    external: true,
    note: "Company network or VPN only",
  },
];

function normalize(value: string | null | undefined): string {
  return (value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function describeAudience(audience: ToolAudience): string {
  return [...(audience.departments || []), ...(audience.jobTitles || [])].join(", ");
}

/** Does this person match the tool's audience? Tools without an audience match everyone. */
export function canSeeTool(
  tool: Tool,
  person: { department?: string | null; job_title?: string | null }
): boolean {
  const { audience } = tool;
  if (!audience) return true;

  const department = normalize(person.department);
  const jobTitle = normalize(person.job_title);

  const departmentMatch = !!department && (audience.departments || []).some((d) => normalize(d) === department);
  const jobTitleMatch = !!jobTitle && (audience.jobTitles || []).some((t) => normalize(t) === jobTitle);

  return departmentMatch || jobTitleMatch;
}

/** The tools this person should see on their dashboard. */
export function getToolsForPerson(
  person: { department?: string | null; job_title?: string | null } | null,
  options: { isAdmin?: boolean } = {}
): VisibleTool[] {
  if (options.isAdmin) {
    return TOOLS.map((tool) =>
      tool.audience ? { ...tool, restrictedTo: describeAudience(tool.audience) } : tool
    );
  }
  return TOOLS.filter((tool) => canSeeTool(tool, person || {}));
}
