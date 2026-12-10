import type { AccountStatus } from "@/lib/format";

const STATUS_STYLES: Record<AccountStatus, { badge: string; dot: string }> = {
  Active: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", dot: "bg-emerald-500" },
  Invited: { badge: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500" },
  Disabled: { badge: "bg-red-50 text-red-700 ring-red-600/15", dot: "bg-red-500" },
};

/** Status always shows a text label, never color alone. */
export function StatusBadge({ status }: { status: AccountStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function RoleBadge({ role }: { role?: string | null }) {
  const isAdmin = role === "admin";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
        isAdmin ? "bg-vmts-primary/5 text-vmts-primary ring-vmts-primary/15" : "bg-vmts-background text-vmts-text-muted ring-vmts-border"
      }`}
    >
      {isAdmin ? "Admin" : "Employee"}
    </span>
  );
}
