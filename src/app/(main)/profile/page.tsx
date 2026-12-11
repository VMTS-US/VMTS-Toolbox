import Link from "next/link";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  BuildingsIcon,
  EnvelopeSimpleIcon,
  InfoIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react/dist/ssr";
import Avatar from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import PageHeader, { pageBody } from "@/components/ui/PageHeader";
import { getCurrentUser } from "@/lib/current-user";
import { groupsForDepartment } from "@/lib/departments";
import { getToolsForPerson } from "@/lib/tools";
import { listGroupsForMatching } from "@/server/departments";
import { listTools } from "@/server/tools";

export const metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const { profile, displayName, email, isAdmin } = await getCurrentUser();
  const groups = await listGroupsForMatching();
  const toolCount = await listTools()
    .then((tools) => getToolsForPerson(tools, profile, { isAdmin, groups }).filter((tool) => tool.kind === "tool" && tool.url).length)
    .catch(() => null);
  const myGroups = groupsForDepartment(groups, profile?.department).map((g) => g.name);

  const facts = [
    { icon: EnvelopeSimpleIcon, label: "Email", value: email },
    { icon: PhoneIcon, label: "Phone", value: profile?.phone },
    {
      icon: BuildingsIcon,
      label: "Department",
      // Show the Toolbox group too, e.g. "TEC Mesa (Stores)", since that decides which tools they see.
      value: profile?.department && myGroups.length > 0 ? `${profile.department} (${myGroups.join(", ")})` : profile?.department,
    },
    { icon: BriefcaseIcon, label: "Job title", value: profile?.job_title },
    { icon: MapPinIcon, label: "Location", value: profile?.location },
    { icon: ShieldCheckIcon, label: "Toolbox access", value: isAdmin ? "Administrator" : "Employee" },
  ];

  return (
    <>
      <PageHeader
        leading={<Avatar name={displayName} size="xl" />}
        title={displayName}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {[profile?.job_title, profile?.department].filter(Boolean).join(" · ") || "VMTS team member"}
            <RoleBadge role={isAdmin ? "admin" : "employee"} />
          </span>
        }
      />

      <main className={`${pageBody} grid gap-6 xl:grid-cols-3`}>
        <Card className="xl:col-span-2 xl:self-start">
          <CardHeader title="Your details" description="From your Microsoft 365 account" />
          <dl className="grid md:grid-cols-2">
            {facts.map(({ icon: FactIcon, label, value }) => (
              <div key={label} className="flex items-start gap-3 border-b border-vmts-border px-5 py-4 last:border-b-0 md:odd:border-r md:[&:nth-last-child(2)]:border-b-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-vmts-accent/10 text-vmts-accent">
                  <FactIcon size={18} aria-hidden />
                </span>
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

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1 xl:content-start">
          <Card className="p-5">
            <span className="flex size-10 items-center justify-center rounded-xl vmts-brand-gradient text-white">
              <SquaresFourIcon size={20} weight="duotone" aria-hidden />
            </span>
            <p className="mt-4 text-3xl font-bold tabular-nums tracking-tight text-vmts-primary">{toolCount ?? "–"}</p>
            <p className="text-sm text-vmts-text-muted">{toolCount === 1 ? "tool available to you" : "tools available to you"}</p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded text-sm font-medium text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
            >
              Go to your dashboard
              <ArrowRightIcon size={14} aria-hidden />
            </Link>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-vmts-primary">
              <InfoIcon size={18} aria-hidden className="text-vmts-accent" />
              <h2 className="text-[15px] font-bold">Something wrong?</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-vmts-text-muted">
              These details update each time you sign in. Your department and job title decide which tools you see. If
              something is wrong, ask HR or IT to update your Microsoft 365 account.
            </p>
          </Card>
        </div>
      </main>
    </>
  );
}
