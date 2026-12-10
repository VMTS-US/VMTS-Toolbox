'use client'

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowCounterClockwiseIcon, CheckIcon, EnvelopeSimpleIcon, TrayIcon, XIcon } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { Toast, useToast } from "@/components/ui/Toast";
import { buttonClass } from "@/components/ui/button";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { AccessRequest, RequestStatus } from "@/server/tools";
import { resolveRequestAction } from "./actions";

const RESOLVED_LABEL: Record<Exclude<RequestStatus, "open">, { text: string; className: string }> = {
  done: { text: "Done", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15" },
  declined: { text: "Declined", className: "bg-vmts-background text-vmts-text-muted ring-vmts-border" },
};

export default function RequestsList({ requests }: { requests: AccessRequest[] }) {
  const { toast, show, dismiss } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startAction] = useTransition();
  const [now] = useState(() => new Date());

  const open = requests.filter((r) => r.status === "open");
  const handled = requests.filter((r) => r.status !== "open").slice(0, 50);

  const resolve = (request: AccessRequest, status: RequestStatus) => {
    setBusyId(request.id);
    startAction(async () => {
      const result = await resolveRequestAction(request.id, status);
      setBusyId(null);
      if (!result.ok) show({ type: "error", text: result.error });
      else
        show({
          type: "success",
          text: status === "open" ? "Request reopened." : status === "done" ? "Marked as done." : "Request declined.",
        });
    });
  };

  const person = (request: AccessRequest) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={request.requester?.name ?? "?"} size="sm" tone="soft" />
      <div className="min-w-0">
        {request.requester ? (
          <Link
            href={`/admin/users/${request.requester.id}`}
            className="block truncate text-sm font-medium text-vmts-text hover:text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
          >
            {request.requester.name}
          </Link>
        ) : (
          <p className="text-sm italic text-vmts-text-muted">Deleted user</p>
        )}
        <p className="truncate text-xs text-vmts-text-muted">
          {[request.requester?.job_title, request.requester?.department].filter(Boolean).join(" · ") || request.requester?.email}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-vmts-primary">Access requests</h2>
        <p className="mt-1 text-sm text-vmts-text-muted">
          People ask here when they can&rsquo;t find a tool. Give access by editing the tool on the Tools tab, then mark the request done.
        </p>
      </div>

      <Card>
        <CardHeader title={`Waiting (${open.length})`} />
        {open.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
              <TrayIcon size={24} aria-hidden />
            </span>
            <p className="mt-4 text-base font-medium text-vmts-text">You&rsquo;re all caught up</p>
            <p className="mt-1 text-sm text-vmts-text-muted">New requests from the dashboard show up here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-vmts-border">
            {open.map((request) => {
              const busy = busyId === request.id;
              return (
                <li key={request.id} className="space-y-3 px-5 py-4">
                  <div className="flex items-start justify-between gap-4">
                    {person(request)}
                    <time dateTime={request.created_at} title={formatDateTime(request.created_at)} className="shrink-0 text-xs text-vmts-text-muted">
                      {formatRelative(request.created_at, now)}
                    </time>
                  </div>
                  <p className="whitespace-pre-wrap break-words rounded-lg bg-vmts-background/70 px-3.5 py-2.5 text-sm text-vmts-text">{request.message}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} onClick={() => resolve(request, "done")} className={buttonClass("primary", "sm")}>
                      <CheckIcon size={14} weight="bold" aria-hidden />
                      Mark done
                    </button>
                    <button type="button" disabled={busy} onClick={() => resolve(request, "declined")} className={buttonClass("secondary", "sm")}>
                      <XIcon size={14} aria-hidden />
                      Decline
                    </button>
                    {request.requester && (
                      <a href={`mailto:${request.requester.email}?subject=${encodeURIComponent("Your VMTS Toolbox request")}`} className={buttonClass("ghost", "sm")}>
                        <EnvelopeSimpleIcon size={14} aria-hidden />
                        Email them
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {handled.length > 0 && (
        <Card className="@container">
          <CardHeader title="Handled" description="The most recent 50" />
          <ul className="divide-y divide-vmts-border">
            {handled.map((request) => {
              const label = RESOLVED_LABEL[request.status as Exclude<RequestStatus, "open">];
              return (
                <li key={request.id} className="flex flex-col gap-3 px-5 py-3.5 @3xl:flex-row @3xl:items-center">
                  <div className="@3xl:w-64 @3xl:shrink-0">{person(request)}</div>
                  <p className="min-w-0 flex-1 truncate text-sm text-vmts-text-muted" title={request.message}>
                    {request.message}
                  </p>
                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${label.className}`}>{label.text}</span>
                    <span className="text-xs text-vmts-text-muted" title={request.resolved_at ? formatDateTime(request.resolved_at) : undefined}>
                      {request.resolverName ? `by ${request.resolverName}` : ""} {request.resolved_at ? formatRelative(request.resolved_at, now) : ""}
                    </span>
                    <button type="button" disabled={busyId === request.id} onClick={() => resolve(request, "open")} className={buttonClass("ghost", "sm")}>
                      <ArrowCounterClockwiseIcon size={14} aria-hidden />
                      Reopen
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
