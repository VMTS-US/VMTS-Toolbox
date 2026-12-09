import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { pageContainer } from "@/components/ui/PageHeader";
import { requireAdmin } from "@/server/auth";
import { listAccessRequests, ToolsSetupError, type AccessRequest } from "@/server/tools";
import RequestsList from "./RequestsList";

export const metadata = { title: "Requests" };

export default async function AdminRequestsPage() {
  await requireAdmin();

  let requests: AccessRequest[] = [];
  let loadError: string | undefined;
  try {
    requests = await listAccessRequests();
  } catch (error) {
    loadError = error instanceof ToolsSetupError ? error.message : "Requests couldn't be loaded. Refresh to try again.";
  }

  return (
    <main className={`${pageContainer} py-8`}>
      {loadError ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
          {loadError}
        </p>
      ) : (
        <RequestsList requests={requests} />
      )}
    </main>
  );
}
