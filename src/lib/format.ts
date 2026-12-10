// Small display helpers shared by the dashboard, profile and admin screens.

// Matches the business's time zone (Arizona, no daylight saving).
export const TIME_ZONE = "America/Phoenix";

export function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}

export function formatDateTime(value?: string | null) {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, month: "short", day: "numeric", year: "numeric" }).format(
    new Date(value)
  );
}

/** "Just now", "5 min ago", "3 hours ago", "Yesterday", "4 days ago", then a date. */
export function formatRelative(value: string | null | undefined, now: Date) {
  if (!value) return "Never";
  const seconds = Math.round((now.getTime() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

export type AccountStatus = "Active" | "Invited" | "Disabled";

/** One status for display, from the two status columns on a profile. */
export function getAccountStatus(profile: { employment_status?: string | null; account_status?: string | null }): AccountStatus {
  const statuses = [profile.employment_status, profile.account_status].map((s) => (s || "").toLowerCase());
  if (statuses.includes("disabled") || statuses.includes("archived")) return "Disabled";
  if (statuses.includes("invited")) return "Invited";
  return "Active";
}
