import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  BuildingsIcon,
  CalendarBlankIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from "@phosphor-icons/react/dist/ssr";
import Avatar from "@/components/ui/Avatar";
import { RoleBadge, StatusBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { pageContainer } from "@/components/ui/PageHeader";
import { getCurrentUser } from "@/lib/current-user";
import { formatDate, formatDateTime, getAccountStatus } from "@/lib/format";
import { getUserDetailAction } from "../actions";
import UserDetailActions from "./UserDetailActions";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [profile, { profile: me }] = await Promise.all([getUserDetailAction(id), getCurrentUser()]);
  if (!profile) notFound();

  const name = profile.full_name || [profile.first_name, profile.last_name].filter(Boolean).join(" ") || profile.email;
  const status = getAccountStatus(profile);

  const facts = [
    { icon: EnvelopeSimpleIcon, label: "Email", value: profile.email },
    { icon: PhoneIcon, label: "Phone", value: profile.phone },
    { icon: BuildingsIcon, label: "Department", value: profile.department },
    { icon: BriefcaseIcon, label: "Job title", value: profile.job_title },
    { icon: MapPinIcon, label: "Location", value: profile.location },
    { icon: UserIcon, label: "Manager", value: profile.manager },
    { icon: ClockIcon, label: "Last sign-in", value: profile.last_active_at ? formatDateTime(profile.last_active_at) : "Never signed in" },
    { icon: CalendarBlankIcon, label: "Added to the Toolbox", value: formatDate(profile.created_at) },
  ];

  return (
    <main className={`${pageContainer} space-y-6 py-8`}>
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-vmts-text-muted transition-colors hover:text-vmts-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
      >
        <ArrowLeftIcon size={16} aria-hidden />
        All users
      </Link>

      <Card className="p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={name} size="lg" tone={status === "Active" ? "brand" : "muted"} />
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold tracking-tight text-vmts-primary">
                {name}
                {profile.id === me?.id && <span className="ml-2 text-sm font-normal text-vmts-text-muted">(you)</span>}
              </h2>
              <p className="truncate text-sm text-vmts-text-muted">
                {[profile.job_title, profile.department].filter(Boolean).join(" · ") || profile.email}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatusBadge status={status} />
                <RoleBadge role={profile.role} />
              </div>
            </div>
          </div>
          <UserDetailActions profile={profile} name={name} isSelf={profile.id === me?.id} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Details" description="Synced from Microsoft 365 each time they sign in" />
        <dl className="grid sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(({ icon: FactIcon, label, value }) => (
            <div key={label} className="flex items-start gap-3 border-b border-vmts-border px-5 py-4 lg:[&:nth-last-child(-n+4)]:border-b-0">
              <FactIcon size={18} aria-hidden className="mt-0.5 shrink-0 text-vmts-accent" />
              <div className="min-w-0">
                <dt className="text-xs text-vmts-text-muted">{label}</dt>
                <dd className={`mt-0.5 break-words text-sm ${value ? "font-medium text-vmts-text" : "italic text-vmts-text-muted"}`}>
                  {value || "Not set"}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </Card>
    </main>
  );
}
