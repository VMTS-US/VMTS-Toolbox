import Link from "next/link";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  ProhibitIcon,
  TrayIcon,
  UsersThreeIcon,
  WrenchIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { pageBody } from "@/components/ui/PageHeader";
import { formatDateTime, formatRelative, getAccountStatus } from "@/lib/format";
import { countOpenAccessRequests, getToolUsage, listTools, type ToolUsage } from "@/server/tools";
import { getUserProfiles } from "./users/actions";

async function getToolStats() {
  try {
    const [usage, tools, openRequests] = await Promise.all([getToolUsage(), listTools(), countOpenAccessRequests()]);
    return { usage, liveTools: tools.filter((t) => t.status === "live").length, openRequests };
  } catch {
    return null; // tools tables not set up yet; the Tools tab explains what to run
  }
}

export const metadata = { title: "Overview" };

function StatCard({
  label,
  value,
  icon: StatIcon,
  tone,
  href,
}: {
  label: string;
  value: number;
  icon: Icon;
  tone: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-vmts-border bg-white p-4 shadow-card sm:p-5 transition-all hover:-translate-y-0.5 hover:border-vmts-accent/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-vmts-text-muted">{label}</p>
        <span className={`flex size-9 items-center justify-center rounded-lg ${tone}`}>
          <StatIcon size={18} weight="duotone" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight text-vmts-primary sm:text-3xl">{value}</p>
    </Link>
  );
}

export default async function AdminOverviewPage() {
  const [profiles, toolStats] = await Promise.all([getUserProfiles(), getToolStats()]);
  const topTools: ToolUsage[] = toolStats?.usage.slice(0, 6) ?? [];
  const mostOpens = topTools[0]?.opens ?? 1;
  const now = new Date();
  const statuses = profiles.map((p) => getAccountStatus(p));
  const count = (status: string) => statuses.filter((s) => s === status).length;

  const recent = profiles
    .filter((p) => p.last_active_at)
    .sort((a, b) => (b.last_active_at ?? "").localeCompare(a.last_active_at ?? ""))
    .slice(0, 6);

  const byDepartment = Object.entries(
    profiles.reduce<Record<string, number>>((acc, p) => {
      const dept = p.department?.trim() || "No department";
      acc[dept] = (acc[dept] ?? 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);
  const topDepartments = byDepartment.slice(0, 8);
  const largest = topDepartments[0]?.[1] ?? 1;

  return (
    <main className={`${pageBody} space-y-6`}>
      {toolStats && toolStats.openRequests > 0 && (
        <Link
          href="/admin/requests"
          className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition-colors hover:bg-amber-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
        >
          <TrayIcon size={18} aria-hidden className="shrink-0" />
          <span className="flex-1">
            <strong className="font-medium">{toolStats.openRequests}</strong> access {toolStats.openRequests === 1 ? "request is" : "requests are"} waiting for you.
          </span>
          <ArrowRightIcon size={14} aria-hidden />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="All users" value={profiles.length} icon={UsersThreeIcon} tone="bg-vmts-accent/10 text-vmts-accent" href="/admin/users" />
        <StatCard label="Active" value={count("Active")} icon={CheckCircleIcon} tone="bg-emerald-50 text-emerald-600" href="/admin/users?status=Active" />
        <StatCard label="Invited" value={count("Invited")} icon={EnvelopeSimpleIcon} tone="bg-amber-50 text-amber-600" href="/admin/users?status=Invited" />
        <StatCard label="Disabled" value={count("Disabled")} icon={ProhibitIcon} tone="bg-red-50 text-red-600" href="/admin/users?status=Disabled" />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Recent sign-ins"
            description="The last people to sign in with Microsoft 365"
            action={
              <Link href="/admin/users" className="inline-flex items-center gap-1 rounded text-sm font-medium text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent">
                All users <ArrowRightIcon size={14} aria-hidden />
              </Link>
            }
          />
          {recent.length > 0 ? (
            <ul className="divide-y divide-vmts-border">
              {recent.map((p) => {
                const name = p.full_name || [p.first_name, p.last_name].filter(Boolean).join(" ") || p.email;
                return (
                  <li key={p.id}>
                    <Link
                      href={`/admin/users/${p.id}`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-vmts-background/60 focus-visible:bg-vmts-background focus-visible:outline-none"
                    >
                      <Avatar name={name} size="sm" tone="soft" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-vmts-text">{name}</p>
                        <p className="truncate text-xs text-vmts-text-muted">
                          {[p.job_title, p.department].filter(Boolean).join(" · ") || p.email}
                        </p>
                      </div>
                      <time dateTime={p.last_active_at ?? undefined} title={formatDateTime(p.last_active_at)} className="shrink-0 text-xs text-vmts-text-muted">
                        {formatRelative(p.last_active_at, now)}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-vmts-text-muted">No one has signed in yet.</p>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="People by department" description="From Microsoft 365, updated at each sign-in" />
          {topDepartments.length > 0 ? (
            <ul className="space-y-3.5 px-5 py-5">
              {topDepartments.map(([dept, total]) => (
                <li key={dept}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className={`truncate ${dept === "No department" ? "italic text-vmts-text-muted" : "text-vmts-text"}`}>{dept}</span>
                    <span className="shrink-0 font-medium tabular-nums text-vmts-primary">{total}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-vmts-background">
                    <div className="h-full rounded-full vmts-brand-gradient" style={{ width: `${Math.max(4, (total / largest) * 100)}%` }} />
                  </div>
                </li>
              ))}
              {byDepartment.length > topDepartments.length && (
                <li className="text-xs text-vmts-text-muted">+ {byDepartment.length - topDepartments.length} more departments</li>
              )}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-vmts-text-muted">No users yet.</p>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Most used tools"
          description={toolStats ? `Opens from the dashboard · ${toolStats.liveTools} tools live` : "Set up the tools tables to see usage"}
          action={
            <Link href="/admin/tools" className="inline-flex items-center gap-1 rounded text-sm font-medium text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent">
              Manage tools <ArrowRightIcon size={14} aria-hidden />
            </Link>
          }
        />
        {topTools.length > 0 ? (
          <ul className="grid gap-x-8 gap-y-3.5 px-5 py-5 md:grid-cols-2">
            {topTools.map((tool) => (
              <li key={tool.toolId}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-vmts-text">{tool.name}</span>
                  <span className="shrink-0 text-xs text-vmts-text-muted">
                    <span className="font-medium tabular-nums text-vmts-primary">{tool.opens}</span> {tool.opens === 1 ? "open" : "opens"} · {tool.people}{" "}
                    {tool.people === 1 ? "person" : "people"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-vmts-background">
                  <div className="h-full rounded-full vmts-brand-gradient" style={{ width: `${Math.max(4, (tool.opens / mostOpens) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-3 px-5 py-8 text-sm text-vmts-text-muted">
            <WrenchIcon size={18} aria-hidden className="text-vmts-accent" />
            No tools opened yet. Numbers appear here as people use the dashboard.
          </div>
        )}
      </Card>
    </main>
  );
}
