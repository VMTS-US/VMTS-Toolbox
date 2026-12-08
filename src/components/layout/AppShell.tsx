import { LifebuoyIcon } from "@phosphor-icons/react/dist/ssr";
import TopBar from "@/components/layout/TopBar";
import { pageContainer } from "@/components/ui/PageHeader";
import { getCurrentUser } from "@/lib/current-user";

const IT_HELPDESK_URL = "http://10.200.100.77:3000/it-helpdesk.html";

/** The frame around every signed-in page: navy top bar, page content, slim footer. */
export default async function AppShell({ children }: { children: React.ReactNode }) {
  // Redirects to /login when signed out (src/proxy.ts does this too).
  const { displayName, email, profile, isAdmin } = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col bg-vmts-background">
      <TopBar displayName={displayName} email={email} jobTitle={profile?.job_title} isAdmin={isAdmin} />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-vmts-border bg-white/60">
        <div
          className={`${pageContainer} flex flex-col items-center justify-between gap-2 py-5 text-xs text-vmts-text-muted sm:flex-row`}
        >
          <p>© {new Date().getFullYear()} Van Marcke Trade Supply · Internal use only</p>
          <a
            href={IT_HELPDESK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded font-medium text-vmts-text-muted transition-colors hover:text-vmts-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
          >
            <LifebuoyIcon size={16} aria-hidden />
            Need help? Contact the IT Helpdesk
          </a>
        </div>
      </footer>
    </div>
  );
}
