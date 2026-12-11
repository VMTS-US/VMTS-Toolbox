'use client'

import { useState, useTransition } from "react";
import {
  ArchiveIcon,
  ArrowCounterClockwiseIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  UsersThreeIcon,
  WarningCircleIcon,
  WifiHighIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { Card } from "@/components/ui/Card";
import { Toast, useToast } from "@/components/ui/Toast";
import { buttonClass } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/field";
import { ToolGlyph } from "@/components/tools/tool-icons";
import { compareSections, compareTools, TOOL_STATUS_LABELS, type ToolRecord, type ToolStatus } from "@/lib/tools";
import { moveToolAction, setToolStatusAction } from "./actions";
import ToolForm, { QUICK_LINKS_SECTION } from "./ToolForm";


type StatusFilter = "current" | ToolStatus | "all";

const STATUS_STYLES: Record<ToolStatus, string> = {
  live: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  coming_soon: "bg-amber-50 text-amber-800 ring-amber-600/15",
  retired: "bg-vmts-background text-vmts-text-muted ring-vmts-border",
};

function StatusPill({ status }: { status: ToolStatus }) {
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}>
      {TOOL_STATUS_LABELS[status]}
    </span>
  );
}

export default function ToolsManager({
  tools,
  groups: groupNames,
  departments,
  loadError,
}: {
  tools: ToolRecord[];
  /** Department group names, offered first in the audience picker. */
  groups: string[];
  departments: string[];
  loadError?: string;
}) {
  const { toast, show, dismiss } = useToast();
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "tool" | "link">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("current");
  const [editing, setEditing] = useState<{ tool: ToolRecord | null; section?: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startAction] = useTransition();

  const q = search.trim().toLowerCase();
  const visible = tools
    .filter((t) => kindFilter === "all" || t.kind === kindFilter)
    .filter((t) => (statusFilter === "all" ? true : statusFilter === "current" ? t.status !== "retired" : t.status === statusFilter))
    .filter((t) => !q || `${t.name} ${t.description} ${t.section} ${t.url ?? ""} ${t.audience_departments.join(" ")}`.toLowerCase().includes(q));

  const linkRows = visible.filter((t) => t.kind === "link").sort(compareTools);
  const toolSections = [...new Set(visible.filter((t) => t.kind === "tool").map((t) => t.section))].sort(compareSections);
  const groups = [
    ...(linkRows.length > 0 ? [{ name: QUICK_LINKS_SECTION, rows: linkRows }] : []),
    ...toolSections.map((name) => ({ name, rows: visible.filter((t) => t.kind === "tool" && t.section === name).sort(compareTools) })),
  ];
  const allSections = [...new Set(tools.filter((t) => t.kind === "tool").map((t) => t.section))].sort(compareSections);
  const canReorder = !q && statusFilter === "current";

  const run = (id: string, action: () => Promise<{ ok: boolean; error?: string }>, success?: string) => {
    setBusyId(id);
    startAction(async () => {
      const result = await action();
      setBusyId(null);
      if (!result.ok) show({ type: "error", text: result.error ?? "Something went wrong." });
      else if (success) show({ type: "success", text: success });
    });
  };

  const counts = {
    live: tools.filter((t) => t.status === "live").length,
    soon: tools.filter((t) => t.status === "coming_soon").length,
    retired: tools.filter((t) => t.status === "retired").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-vmts-primary">Tools &amp; quick links</h2>
          <p className="mt-1 text-sm text-vmts-text-muted">
            {counts.live} live · {counts.soon} coming soon · {counts.retired} retired. Changes show on the dashboard right away.
          </p>
        </div>
        <button type="button" onClick={() => setEditing({ tool: null })} className={buttonClass("primary", "md", "w-full sm:w-auto")}>
          <PlusIcon size={16} weight="bold" aria-hidden />
          Add tool
        </button>
      </div>

      {loadError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
          {loadError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-2 xs:grid-cols-2 sm:flex sm:flex-wrap">
        <div className="relative xs:col-span-2 sm:w-80">
          <label htmlFor="tool-admin-search" className="sr-only">
            Search tools
          </label>
          <MagnifyingGlassIcon size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-vmts-text-muted" />
          <input
            id="tool-admin-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, address or department"
            className={`${fieldClass} w-full pl-9 pr-3`}
          />
        </div>
        <label className="sr-only" htmlFor="tool-kind-filter">
          Type
        </label>
        <select
          id="tool-kind-filter"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
          className={`${fieldClass} cursor-pointer pl-3 pr-8`}
        >
          <option value="all">Tools and links</option>
          <option value="tool">Tools only</option>
          <option value="link">Quick links only</option>
        </select>
        <label className="sr-only" htmlFor="tool-status-filter">
          Status
        </label>
        <select
          id="tool-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className={`${fieldClass} cursor-pointer pl-3 pr-8`}
        >
          <option value="current">Live and coming soon</option>
          <option value="live">Live</option>
          <option value="coming_soon">Coming soon</option>
          <option value="retired">Retired</option>
          <option value="all">Any status</option>
        </select>
      </div>

      {groups.length === 0 && !loadError && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-vmts-border bg-white px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
            <WrenchIcon size={24} aria-hidden />
          </span>
          <h3 className="mt-4 text-base font-medium text-vmts-text">{tools.length === 0 ? "No tools yet" : "Nothing matches"}</h3>
          <p className="mt-1 max-w-sm text-sm text-vmts-text-muted">
            {tools.length === 0
              ? "Add your first tool, or run supabase/setup/seed_tools.sql to load the starter list."
              : "Try a different search or status."}
          </p>
        </div>
      )}

      {groups.map((group) => (
        <Card key={group.name} className="@container">
          <div className="flex items-center justify-between gap-4 border-b border-vmts-border px-5 py-3.5">
            <h3 className="text-[15px] font-bold text-vmts-primary">
              {group.name} <span className="ml-1 text-sm font-normal text-vmts-text-muted">{group.rows.length}</span>
            </h3>
            {group.name !== QUICK_LINKS_SECTION && (
              <button type="button" onClick={() => setEditing({ tool: null, section: group.name })} className={buttonClass("ghost", "sm")}>
                <PlusIcon size={14} aria-hidden />
                Add here
              </button>
            )}
          </div>
          <ul className="divide-y divide-vmts-border">
            {group.rows.map((tool, index) => {
              const busy = busyId === tool.id;
              return (
                <li key={tool.id} className={`flex flex-col gap-3 px-4 py-4 @md:px-5 @2xl:flex-row @2xl:items-center ${tool.status === "retired" ? "bg-vmts-background/40" : ""}`}>
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                        tool.status === "live" ? "vmts-brand-gradient text-white" : "bg-vmts-background text-vmts-text-muted ring-1 ring-inset ring-vmts-border"
                      }`}
                    >
                      <ToolGlyph name={tool.icon} size={20} weight="duotone" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className={`font-medium ${tool.status === "retired" ? "text-vmts-text-muted line-through decoration-vmts-text-muted/40" : "text-vmts-text"}`}>
                          {tool.name}
                        </p>
                        {tool.status !== "live" && <StatusPill status={tool.status} />}
                      </div>
                      {tool.url ? (
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 block truncate text-sm text-vmts-text-muted hover:text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
                        >
                          {tool.url}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-sm italic text-vmts-text-muted">No web address yet</p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        {tool.audience_departments.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-vmts-primary/5 px-1.5 py-0.5 font-medium text-vmts-primary ring-1 ring-inset ring-vmts-primary/10">
                            <LockSimpleIcon size={12} aria-hidden />
                            {tool.audience_departments.join(", ")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-vmts-accent/10 px-1.5 py-0.5 font-medium text-vmts-primary">
                            <UsersThreeIcon size={12} aria-hidden />
                            Everyone
                          </span>
                        )}
                        {tool.network_only && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-vmts-background px-1.5 py-0.5 text-vmts-text-muted ring-1 ring-inset ring-vmts-border">
                            <WifiHighIcon size={12} aria-hidden />
                            Network or VPN
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-[3.375rem] @2xl:pl-0">
                    {canReorder && tool.status !== "retired" && (
                      <>
                        <button
                          type="button"
                          disabled={busy || index === 0}
                          onClick={() => run(tool.id, () => moveToolAction(tool.id, "up"))}
                          aria-label={`Move ${tool.name} up`}
                          title="Move up"
                          className={buttonClass("ghost", "sm", "w-8 px-0! pointer-coarse:w-10")}
                        >
                          <ArrowUpIcon size={16} aria-hidden />
                        </button>
                        <button
                          type="button"
                          disabled={busy || index === group.rows.length - 1}
                          onClick={() => run(tool.id, () => moveToolAction(tool.id, "down"))}
                          aria-label={`Move ${tool.name} down`}
                          title="Move down"
                          className={buttonClass("ghost", "sm", "w-8 px-0! pointer-coarse:w-10")}
                        >
                          <ArrowDownIcon size={16} aria-hidden />
                        </button>
                      </>
                    )}
                    <button type="button" disabled={busy} onClick={() => setEditing({ tool })} className={buttonClass("secondary", "sm")}>
                      <PencilSimpleIcon size={14} aria-hidden />
                      Edit
                    </button>
                    {tool.status === "retired" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(tool.id, () => setToolStatusAction(tool.id, tool.url ? "live" : "coming_soon"), `${tool.name} is back on the dashboard.`)
                        }
                        className={buttonClass("ghost", "sm")}
                      >
                        <ArrowCounterClockwiseIcon size={14} aria-hidden />
                        Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(tool.id, () => setToolStatusAction(tool.id, "retired"), `${tool.name} is retired and hidden from the dashboard.`)}
                        className={buttonClass("ghost", "sm")}
                      >
                        <ArchiveIcon size={14} aria-hidden />
                        Retire
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}

      {editing && (
        <ToolForm
          tool={editing.tool}
          defaultSection={editing.section}
          sections={allSections}
          groups={groupNames}
          departments={departments}
          onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            setEditing(null);
            show({ type: "success", text: created ? `${saved.name} added.` : `${saved.name} saved.` });
          }}
        />
      )}

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
