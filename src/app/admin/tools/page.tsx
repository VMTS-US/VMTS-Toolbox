import { pageContainer } from "@/components/ui/PageHeader";
import type { ToolRecord } from "@/lib/tools";
import { requireAdmin } from "@/server/auth";
import { listKnownDepartments, listTools, ToolsSetupError } from "@/server/tools";
import ToolsManager from "./ToolsManager";

export const metadata = { title: "Tools" };

export default async function AdminToolsPage() {
  await requireAdmin();

  let tools: ToolRecord[] = [];
  let departments: string[] = [];
  let loadError: string | undefined;
  try {
    tools = await listTools();
    departments = await listKnownDepartments(tools);
  } catch (error) {
    loadError = error instanceof ToolsSetupError ? error.message : "The tools couldn't be loaded. Refresh to try again.";
  }

  return (
    <main className={`${pageContainer} py-8`}>
      <ToolsManager tools={tools} departments={departments} loadError={loadError} />
    </main>
  );
}
