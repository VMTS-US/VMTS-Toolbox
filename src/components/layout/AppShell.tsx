import AppNav from "@/components/layout/AppNav";
import { getCurrentUser } from "@/lib/current-user";
import { countOpenAccessRequests } from "@/server/tools";

/**
 * The frame around every signed-in page: navigation (sidebar on large screens, top bar and drawer on
 * phones and tablets), page content and a slim footer.
 */
export default async function AppShell({ children }: { children: React.ReactNode }) {
  // Redirects to /login when signed out (src/proxy.ts does this too).
  const { displayName, email, profile, isAdmin } = await getCurrentUser();
  // Badge on "Requests" in the menu. Best effort: the tables may not be set up yet.
  const openRequests = isAdmin ? await countOpenAccessRequests().catch(() => 0) : 0;

  return (
    <div className="flex min-h-dvh flex-col lg:pl-[var(--sidebar-w)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-vmts-primary focus:shadow-pop"
      >
        Skip to content
      </a>
      <AppNav displayName={displayName} email={email} jobTitle={profile?.job_title} isAdmin={isAdmin} openRequests={openRequests} />

      <div className="relative isolate flex flex-1 flex-col">
        {/* Navy behind the top edge of the page, so the page's rounded top corner curves into the sidebar and top bar */}
        <div aria-hidden className="vmts-navy vmts-no-print pointer-events-none absolute inset-x-0 top-0 -z-10 h-12" />
        <div id="main" className="flex-1">
          {children}
        </div>
        <footer className="vmts-no-print pb-safe">
          <div className="vmts-container flex flex-col items-center justify-between gap-1 border-t border-vmts-border py-5 text-xs text-vmts-text-muted sm:flex-row">
            <p>© {new Date().getFullYear()} Van Marcke Trade Supply</p>
            <p>Internal use only</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
