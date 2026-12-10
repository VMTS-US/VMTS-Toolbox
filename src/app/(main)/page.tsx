import { BriefcaseIcon, BuildingsIcon, MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import ToolBrowser from "@/components/tools/ToolBrowser";
import { getCurrentUser } from "@/lib/current-user";
import { TIME_ZONE } from "@/lib/format";
import { getDashboard, ToolsSetupError, type Dashboard } from "@/server/tools";

function getGreeting(now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function Home() {
  const { profile, firstName, isAdmin } = await getCurrentUser();
  let dashboard: Dashboard = { tools: [], favoriteIds: [], recentIds: [] };
  let loadError: string | undefined;
  if (profile) {
    try {
      dashboard = await getDashboard(profile, { isAdmin });
    } catch (error) {
      loadError =
        error instanceof ToolsSetupError && isAdmin
          ? error.message
          : "Your tools couldn't be loaded right now. Refresh the page, or contact the IT Helpdesk if it keeps happening.";
    }
  }
  const now = new Date();

  const details = [
    { icon: BuildingsIcon, label: "Department", value: profile?.department },
    { icon: BriefcaseIcon, label: "Job title", value: profile?.job_title },
    { icon: MapPinIcon, label: "Location", value: profile?.location },
  ].filter((detail) => detail.value);

  return (
    <ToolBrowser
      tools={dashboard.tools}
      favoriteIds={dashboard.favoriteIds}
      recentIds={dashboard.recentIds}
      loadError={loadError}
      eyebrow={new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long", month: "long", day: "numeric" }).format(now)}
      title={`${getGreeting(now)}, ${firstName}`}
      description={
        details.length > 0 ? (
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {details.map(({ icon: DetailIcon, label, value }) => (
              <li key={label} className="flex items-center gap-1.5">
                <DetailIcon size={16} aria-hidden />
                <span className="sr-only">{label}: </span>
                {value}
              </li>
            ))}
          </ul>
        ) : (
          "Here are the tools you need today."
        )
      }
    />
  );
}
