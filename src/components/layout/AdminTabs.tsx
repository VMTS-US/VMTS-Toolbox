'use client'

import { ChartPieSliceIcon, UsersThreeIcon } from "@phosphor-icons/react";
import NavTabs from "@/components/ui/NavTabs";

export default function AdminTabs() {
  return (
    <NavTabs
      label="Admin"
      tabs={[
        { name: "Overview", href: "/admin", icon: ChartPieSliceIcon, exact: true },
        { name: "Users", href: "/admin/users", icon: UsersThreeIcon },
      ]}
    />
  );
}
