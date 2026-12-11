import { pageBody } from "@/components/ui/PageHeader";
import type { ToolRecord } from "@/lib/tools";
import { requireAdmin } from "@/server/auth";
import { listGroupsForMatching } from "@/server/departments";
import { listKnownDepartments, listTools, ToolsSetupError } from "@/server/tools";
import ToolsManager from "./ToolsManager";

export const metadata = { title: "Tools" };

export default async function AdminToolsPage() {
  await requireAdmin();

  let tools: ToolRecord[] = [];
  let departments: string[] = [];
  let groups: string[] = [];
  let loadError: string | undefined;
  try {
    tools = await listTools();
    const groupRows = await listGroupsForMatching();
    groups = groupRows.map((g) => g.name);
    departments = await listKnownDepartments(tools, groupRows);
  } catch (error) {
    loadError = error instanceof ToolsSetupError ? error.message : "The tools couldn't be loaded. Refresh to try again.";
  }

  return (
    <main className={pageBody}>
      <ToolsManager tools={tools} groups={groups} departments={departments} loadError={loadError} />
    </main>
  );
}
