'use client'

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";

/** Underline tabs that sit on the bottom edge of a PageHeader. */
export default function NavTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { name: string; href: string; icon?: Icon; exact?: boolean }[];
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="scrollbar-none vmts-bleed relative -mb-px flex gap-6 overflow-x-auto">
      {tabs.map(({ name, href, icon: TabIcon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 whitespace-nowrap border-b-2 pb-3 text-sm font-medium pointer-coarse:pb-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent ${
              active
                ? "border-vmts-accent text-vmts-primary"
                : "border-transparent text-vmts-text-muted hover:border-vmts-border hover:text-vmts-primary"
            }`}
          >
            {TabIcon && <TabIcon size={18} aria-hidden weight={active ? "fill" : "regular"} />}
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
