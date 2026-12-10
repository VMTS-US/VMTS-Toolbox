'use client'

import { ChartPieSliceIcon, TrayIcon, UsersThreeIcon, WrenchIcon } from "@phosphor-icons/react";
import NavTabs from "@/components/ui/NavTabs";

export default function AdminTabs() {
  return (
    <NavTabs
      label="Admin"
      tabs={[
        { name: "Overview", href: "/admin", icon: ChartPieSliceIcon, exact: true },
        { name: "Tools", href: "/admin/tools", icon: WrenchIcon },
        { name: "Requests", href: "/admin/requests", icon: TrayIcon },
        { name: "Users", href: "/admin/users", icon: UsersThreeIcon },
      ]}
    />
  );
}
