'use client'

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  DotsThreeIcon,
  EyeIcon,
  PaperPlaneTiltIcon,
  ProhibitIcon,
  ShieldCheckIcon,
  ShieldSlashIcon,
} from "@phosphor-icons/react";
import Dialog from "@/components/ui/Dialog";
import { buttonClass } from "@/components/ui/button";
import type { ToastMessage } from "@/components/ui/Toast";
import { getAccountStatus, type AccountStatus } from "@/lib/format";
import { resendInviteAction, toggleAccountStatusAction, updateUserRoleAction, type ProfileRecord } from "./actions";

export type ProfilePatch = { role?: string; status?: AccountStatus };

interface UserActionsProps {
  profile: ProfileRecord;
  name: string;
  isSelf: boolean;
  onChange: (patch: ProfilePatch) => void;
  onMessage: (message: ToastMessage) => void;
  /** "menu": a ⋯ button for table rows. "buttons": visible buttons for the detail page. */
  variant: "menu" | "buttons";
}

export default function UserActions({ profile, name, isSelf, onChange, onMessage, variant }: UserActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const status = getAccountStatus(profile);
  const isAdmin = profile.role === "admin";

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const run = (action: () => Promise<{ success: boolean; message?: string; error?: string }>, patch?: ProfilePatch) => {
    setMenuOpen(false);
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        if (patch) onChange(patch);
        onMessage({ type: "success", text: result.message || "Saved." });
      } else {
        onMessage({ type: "error", text: result.error || "Something went wrong. Please try again." });
      }
    });
  };

  const setRole = (role: "admin" | "employee") => run(() => updateUserRoleAction(profile.id, role), { role });
  const setStatus = (next: "Active" | "Disabled") =>
    run(() => toggleAccountStatusAction(profile.id, next), { status: next });
  const resendInvite = () => run(() => resendInviteAction(profile.id));

  const actions = [
    status === "Invited" && { key: "resend", label: "Resend invite", icon: PaperPlaneTiltIcon, onSelect: resendInvite },
    !isSelf &&
      (isAdmin
        ? { key: "role", label: "Remove admin access", icon: ShieldSlashIcon, onSelect: () => setRole("employee") }
        : { key: "role", label: "Make admin", icon: ShieldCheckIcon, onSelect: () => setRole("admin") }),
    !isSelf &&
      (status === "Disabled"
        ? { key: "status", label: "Enable account", icon: CheckCircleIcon, onSelect: () => setStatus("Active") }
        : { key: "status", label: "Disable account", icon: ProhibitIcon, onSelect: () => setConfirmDisable(true), danger: true }),
  ].filter(Boolean) as { key: string; label: string; icon: typeof EyeIcon; onSelect: () => void; danger?: boolean }[];

  const confirmDialog = (
    <Dialog
      open={confirmDisable}
      onClose={() => setConfirmDisable(false)}
      title={`Disable ${name}?`}
      description="They'll be signed out right away and won't be able to sign in to the Toolbox until you enable them again. Their Microsoft 365 account isn't affected."
      footer={
        <>
          <button type="button" onClick={() => setConfirmDisable(false)} className={buttonClass("secondary")}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmDisable(false);
              setStatus("Disabled");
            }}
            className={buttonClass("dangerSolid")}
          >
            <ProhibitIcon size={16} aria-hidden />
            Disable account
          </button>
        </>
      }
    />
  );

  if (variant === "buttons") {
    return (
      <div className="flex flex-wrap gap-2">
        {actions.map(({ key, label, icon: ActionIcon, onSelect, danger }) => (
          <button
            key={key}
            type="button"
            onClick={onSelect}
            disabled={isPending}
            className={buttonClass(danger ? "danger" : "secondary")}
          >
            <ActionIcon size={16} aria-hidden />
            {label}
          </button>
        ))}
        {isSelf && <p className="self-center text-sm text-vmts-text-muted">This is you, so role and status changes are locked.</p>}
        {confirmDialog}
      </div>
    );
  }

  return (
    <div ref={menuRef} className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        disabled={isPending}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`Actions for ${name}`}
        className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-vmts-text-muted transition-colors hover:bg-vmts-background hover:text-vmts-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? (
          <ArrowCounterClockwiseIcon size={16} aria-hidden className="animate-spin" />
        ) : (
          <DotsThreeIcon size={20} weight="bold" aria-hidden />
        )}
      </button>
      {menuOpen && (
        <div role="menu" aria-label={`Actions for ${name}`} className="absolute right-0 top-full z-30 mt-1 w-52 rounded-xl border border-vmts-border bg-white p-1.5 text-left shadow-pop">
          <Link
            href={`/admin/users/${profile.id}`}
            role="menuitem"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-vmts-text hover:bg-vmts-background focus-visible:bg-vmts-background focus-visible:outline-none"
          >
            <EyeIcon size={16} aria-hidden className="text-vmts-text-muted" />
            View details
          </Link>
          {actions.length > 0 && <div className="my-1 h-px bg-vmts-border" />}
          {actions.map(({ key, label, icon: ActionIcon, onSelect, danger }) => (
            <button
              key={key}
              type="button"
              role="menuitem"
              onClick={onSelect}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-vmts-background focus-visible:bg-vmts-background focus-visible:outline-none ${
                danger ? "text-red-700" : "text-vmts-text"
              }`}
            >
              <ActionIcon size={16} aria-hidden className={danger ? "text-red-600" : "text-vmts-text-muted"} />
              {label}
            </button>
          ))}
        </div>
      )}
      {confirmDialog}
    </div>
  );
}
