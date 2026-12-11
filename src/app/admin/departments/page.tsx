import { pageBody } from "@/components/ui/PageHeader";
import { normalizeLabel, type DepartmentGroup } from "@/lib/departments";
import { requireAdmin } from "@/server/auth";
import { GroupsSetupError, listDepartmentCounts, listGroups } from "@/server/departments";
import { listTools } from "@/server/tools";
import GroupsManager from "./GroupsManager";

export const metadata = { title: "Departments" };

export default async function AdminDepartmentsPage() {
  await requireAdmin();

  let groups: DepartmentGroup[] = [];
  let departments: { name: string; people: number }[] = [];
  let toolsByGroup: Record<string, string[]> = {};
  let loadError: string | undefined;
  try {
    const [groupRows, counts, tools] = await Promise.all([listGroups(), listDepartmentCounts(), listTools()]);
    groups = groupRows;
    departments = [...counts].map(([name, people]) => ({ name, people })).sort((a, b) => a.name.localeCompare(b.name));
    toolsByGroup = Object.fromEntries(
      groups.map((group) => [
        group.id,
        tools
          .filter((tool) => tool.status !== "retired")
          .filter((tool) => tool.audience_departments.some((entry) => normalizeLabel(entry) === normalizeLabel(group.name)))
          .map((tool) => tool.name),
      ])
    );
  } catch (error) {
    loadError = error instanceof GroupsSetupError ? error.message : "The departments couldn't be loaded. Refresh to try again.";
  }

  return (
    <main className={pageBody}>
      <GroupsManager groups={groups} departments={departments} toolsByGroup={toolsByGroup} loadError={loadError} />
    </main>
  );
}
