'use client'

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  UserPlusIcon,
  UsersThreeIcon,
  XIcon,
} from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import { RoleBadge, StatusBadge } from "@/components/ui/Badge";
import Dialog from "@/components/ui/Dialog";
import { Toast, useToast } from "@/components/ui/Toast";
import { buttonClass } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/field";
import { formatDateTime, formatRelative, getAccountStatus, type AccountStatus } from "@/lib/format";
import { inviteEmployeeAction, type ProfileRecord } from "./actions";
import UserActions, { type ProfilePatch } from "./UserActions";

const PAGE_SIZE = 25;
const STATUSES: AccountStatus[] = ["Active", "Invited", "Disabled"];


const displayNameOf = (p: ProfileRecord) =>
  p.full_name || [p.first_name, p.last_name].filter(Boolean).join(" ") || p.email.split("@")[0];

export default function UsersManager({
  initialProfiles,
  initialStatus,
  currentProfileId,
}: {
  initialProfiles: ProfileRecord[];
  initialStatus?: string;
  currentProfileId?: string;
}) {
  const router = useRouter();
  const [profiles, setProfiles] = useState(initialProfiles);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState(STATUSES.includes(initialStatus as AccountStatus) ? initialStatus! : "all");
  const [role, setRole] = useState("all");
  const [page, setPage] = useState(1);
  const { toast, show, dismiss } = useToast();
  const [now] = useState(() => new Date());

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isInviting, startInvite] = useTransition();

  // Pick up fresh data after router.refresh() (e.g. after an invite).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfiles(initialProfiles);
  }, [initialProfiles]);

  const departments = Array.from(new Set(profiles.map((p) => p.department).filter(Boolean) as string[])).sort();
  const q = search.trim().toLowerCase();
  const filtered = profiles.filter((p) => {
    const matchesSearch = !q || `${displayNameOf(p)} ${p.email} ${p.job_title ?? ""}`.toLowerCase().includes(q);
    const matchesDept = department === "all" || p.department === department;
    const matchesStatus = status === "all" || getAccountStatus(p) === status;
    const matchesRole = role === "all" || (p.role || "employee") === role;
    return matchesSearch && matchesDept && matchesStatus && matchesRole;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const hasFilters = q || department !== "all" || status !== "all" || role !== "all";

  const updateFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  const applyPatch = (id: string) => (patch: ProfilePatch) =>
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...(patch.role ? { role: patch.role } : {}),
              ...(patch.status ? { account_status: patch.status, employment_status: patch.status } : {}),
            }
          : p
      )
    );

  const closeInvite = () => {
    setInviteOpen(false);
    setInviteEmail("");
    setInviteName("");
    setInviteError(null);
  };

  const sendInvite = (event: React.FormEvent) => {
    event.preventDefault();
    setInviteError(null);
    startInvite(async () => {
      const result = await inviteEmployeeAction(inviteEmail, inviteName || undefined);
      if (result.success) {
        closeInvite();
        show({ type: "success", text: result.message || "Invitation sent." });
        router.refresh();
      } else {
        setInviteError(result.error || "The invitation couldn't be sent.");
      }
    });
  };

  const selectFilter = (label: string, value: string, onChange: (value: string) => void, options: { value: string; label: string }[]) => (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} w-full cursor-pointer pl-3 pr-8 sm:w-auto`}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-vmts-primary">People</h2>
          <p className="text-sm text-vmts-text-muted">
            Employees are added automatically the first time they sign in with Microsoft 365. You can also invite someone ahead of time.
          </p>
        </div>
        <button type="button" onClick={() => setInviteOpen(true)} className={buttonClass("primary", "md", "w-full shrink-0 sm:w-auto")}>
          <UserPlusIcon size={18} aria-hidden />
          Invite employee
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="user-search" className="sr-only">
            Search people
          </label>
          <MagnifyingGlassIcon size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-vmts-text-muted" />
          <input
            id="user-search"
            type="search"
            value={search}
            onChange={(e) => updateFilter(setSearch)(e.target.value)}
            placeholder="Search by name, email or job title"
            className={`${fieldClass} w-full pl-10 pr-3`}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:flex sm:flex-wrap">
          {selectFilter("Department", department, updateFilter(setDepartment), [
            { value: "all", label: "All departments" },
            ...departments.map((d) => ({ value: d, label: d })),
          ])}
          {selectFilter("Status", status, updateFilter(setStatus), [
            { value: "all", label: "Any status" },
            ...STATUSES.map((s) => ({ value: s, label: s })),
          ])}
          {selectFilter("Role", role, updateFilter(setRole), [
            { value: "all", label: "Any role" },
            { value: "employee", label: "Employees" },
            { value: "admin", label: "Admins" },
          ])}
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDepartment("all");
                setStatus("all");
                setRole("all");
                setPage(1);
              }}
              className={buttonClass("ghost")}
            >
              <XIcon size={14} aria-hidden />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* @container: the layout follows the width of this box, not the screen, so it fits beside the sidebar too */}
      <div className="@container rounded-2xl border border-vmts-border bg-white shadow-card">
        {visible.length > 0 ? (
          <>
            {/* Table when there is room */}
            <table className="hidden w-full text-left text-sm @4xl:table">
              <thead>
                <tr className="border-b border-vmts-border text-xs uppercase tracking-wide text-vmts-primary">
                  <th scope="col" className="rounded-tl-2xl bg-vmts-background/60 px-5 py-3 font-semibold">Name</th>
                  <th scope="col" className="bg-vmts-background/60 px-4 py-3 font-semibold">Department</th>
                  <th scope="col" className="bg-vmts-background/60 px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="bg-vmts-background/60 px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="bg-vmts-background/60 px-4 py-3 font-semibold">Last sign-in</th>
                  <th scope="col" className="rounded-tr-2xl bg-vmts-background/60 px-5 py-3 text-right font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vmts-border">
                {visible.map((p) => {
                  const name = displayNameOf(p);
                  const accountStatus = getAccountStatus(p);
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-vmts-background/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={name} size="sm" tone={accountStatus === "Active" ? "soft" : "muted"} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/users/${p.id}`}
                              className="block truncate rounded font-medium text-vmts-text hover:text-vmts-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
                            >
                              {name}
                              {p.id === currentProfileId && <span className="ml-1.5 text-xs font-normal text-vmts-text-muted">(you)</span>}
                            </Link>
                            <p className="truncate text-xs text-vmts-text-muted">{p.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-vmts-text">{p.department || <span className="text-vmts-text-muted">—</span>}</p>
                        {p.job_title && <p className="text-xs text-vmts-text-muted">{p.job_title}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={p.role} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={accountStatus} />
                      </td>
                      <td className="px-4 py-3 text-vmts-text-muted">
                        <time dateTime={p.last_active_at ?? undefined} title={formatDateTime(p.last_active_at)}>
                          {formatRelative(p.last_active_at, now)}
                        </time>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <UserActions
                          variant="menu"
                          profile={p}
                          name={name}
                          isSelf={p.id === currentProfileId}
                          onChange={applyPatch(p.id)}
                          onMessage={show}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Cards when it is narrow (phones, tablets) */}
            <ul className="divide-y divide-vmts-border @4xl:hidden">
              {visible.map((p) => {
                const name = displayNameOf(p);
                const accountStatus = getAccountStatus(p);
                return (
                  <li key={p.id} className="flex items-start gap-3 p-4 @xl:px-5">
                    <Avatar name={name} size="md" tone={accountStatus === "Active" ? "soft" : "muted"} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/users/${p.id}`} className="block truncate font-medium text-vmts-text hover:text-vmts-accent">
                        {name}
                      </Link>
                      <p className="truncate text-xs text-vmts-text-muted">{p.email}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={accountStatus} />
                        <RoleBadge role={p.role} />
                        {p.department && <span className="text-xs text-vmts-text-muted">{p.department}</span>}
                      </div>
                    </div>
                    <UserActions
                      variant="menu"
                      profile={p}
                      name={name}
                      isSelf={p.id === currentProfileId}
                      onChange={applyPatch(p.id)}
                      onMessage={show}
                    />
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-vmts-border px-5 py-3 text-sm text-vmts-text-muted sm:flex-row">
              <p>
                Showing <span className="font-medium text-vmts-text">{start + 1}</span>–
                <span className="font-medium text-vmts-text">{start + visible.length}</span> of{" "}
                <span className="font-medium text-vmts-text">{filtered.length}</span>
              </p>
              {pageCount > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                    className={buttonClass("secondary", "sm", "w-8 px-0! pointer-coarse:w-10")}
                  >
                    <CaretLeftIcon size={14} aria-hidden />
                  </button>
                  <span className="px-2 tabular-nums">
                    Page {currentPage} of {pageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(currentPage + 1)}
                    disabled={currentPage === pageCount}
                    aria-label="Next page"
                    className={buttonClass("secondary", "sm", "w-8 px-0! pointer-coarse:w-10")}
                  >
                    <CaretRightIcon size={14} aria-hidden />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
              <UsersThreeIcon size={24} aria-hidden />
            </span>
            <p className="mt-4 font-medium text-vmts-text">{profiles.length === 0 ? "No one here yet" : "No one matches those filters"}</p>
            <p className="mt-1 max-w-sm text-sm text-vmts-text-muted">
              {profiles.length === 0
                ? "People show up here after they sign in with Microsoft 365, or when you invite them."
                : "Try a different search or clear the filters."}
            </p>
          </div>
        )}
      </div>

      <Dialog
        open={inviteOpen}
        onClose={closeInvite}
        title="Invite an employee"
        description="They'll get an email with a link to sign in with their Microsoft 365 account."
        footer={
          <>
            <button type="button" onClick={closeInvite} className={buttonClass("secondary")}>
              Cancel
            </button>
            <button type="submit" form="invite-form" disabled={isInviting || !inviteEmail.trim()} className={buttonClass("primary")}>
              {isInviting ? "Sending…" : "Send invite"}
            </button>
          </>
        }
      >
        <form id="invite-form" onSubmit={sendInvite} className="space-y-4">
          <div>
            <label htmlFor="invite-email" className="text-sm font-medium text-vmts-primary">
              Work email
            </label>
            <input
              id="invite-email"
              type="email"
              required
              autoFocus
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="name@vmts.com"
              aria-invalid={Boolean(inviteError)}
              aria-describedby={inviteError ? "invite-error" : undefined}
              className={`${fieldClass} mt-1.5 w-full px-3`}
            />
          </div>
          <div>
            <label htmlFor="invite-name" className="text-sm font-medium text-vmts-primary">
              Full name <span className="font-normal text-vmts-text-muted">(optional)</span>
            </label>
            <input
              id="invite-name"
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Filled in from Microsoft 365 when they sign in"
              className={`${fieldClass} mt-1.5 w-full px-3`}
            />
          </div>
          {inviteError && (
            <p id="invite-error" role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {inviteError}
            </p>
          )}
        </form>
      </Dialog>

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
