import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import AdminTabs from "@/components/layout/AdminTabs";
import PageHeader from "@/components/ui/PageHeader";
import { getCurrentUser } from "@/lib/current-user";

export const metadata = { title: { default: "Admin", template: "%s · Admin | VMTS Toolbox" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Middleware also blocks non-admins; this keeps the page safe on its own.
  const { isAdmin } = await getCurrentUser();
  if (!isAdmin) redirect("/");

  return (
    <AppShell>
      <PageHeader title="Admin" description="Manage the tools, requests and people in the VMTS Toolbox." tabs={<AdminTabs />} />
      {children}
    </AppShell>
  );
}
