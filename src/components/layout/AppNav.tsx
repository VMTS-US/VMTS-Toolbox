'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BuildingsIcon,
  ChartPieSliceIcon,
  LifebuoyIcon,
  ListIcon,
  SignOutIcon,
  SquaresFourIcon,
  TrayIcon,
  UserCircleIcon,
  UsersThreeIcon,
  WrenchIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { logout } from "@/app/(login)/actions";
import BrandMotion, { type MotionStart } from "@/components/p-trap/BrandMotion";
import { getInitials } from "@/lib/format";
import { IT_HELPDESK_URL } from "@/lib/links";


interface AppNavProps {
  displayName: string;
  email: string;
  jobTitle?: string | null;
  isAdmin: boolean;
  openRequests: number;
}

type NavItem = { name: string; href: string; icon: Icon; exact?: boolean; badge?: number };

// 5 quick clicks on the logo play the brand motion (components/p-trap) along the brand bar.
const EGG_CLICKS = 5;
const EGG_WINDOW_MS = 2000;
// Where the seahorse sits inside the wordmark image, as a fraction of its width and height.
const LOGO_SEAHORSE = { x: 0.945, y: 0.5 };

/** Returns true when `count` clicks have landed within `windowMs`. */
function registerClick(times: number[], count: number, windowMs: number) {
  const now = Date.now();
  const recent = [...times.filter((time) => now - time < windowMs), now];
  times.splice(0, times.length, ...recent);
  if (recent.length < count) return false;
  times.length = 0;
  return true;
}

const ringOnNavy =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2 focus-visible:ring-offset-vmts-primary";

/** Wordmark + "Toolbox". Clicking it 5 times quickly plays the brand motion inside `barRef`. */
function Brand({ barRef, onNavigate }: { barRef: React.RefObject<HTMLElement | null>; onNavigate?: () => void }) {
  const logoRef = useRef<HTMLImageElement>(null);
  const clicks = useRef<number[]>([]);
  const [dash, setDash] = useState<MotionStart | null>(null);
  const endDash = useCallback(() => setDash(null), []);

  const onClick = () => {
    onNavigate?.();
    if (dash || !registerClick(clicks.current, EGG_CLICKS, EGG_WINDOW_MS)) return;
    const bar = barRef.current?.getBoundingClientRect();
    const logo = logoRef.current?.getBoundingClientRect();
    if (!bar || !logo) return;
    setDash({
      barWidth: bar.width,
      x: logo.left - bar.left + logo.width * LOGO_SEAHORSE.x,
      y: logo.top - bar.top + logo.height * LOGO_SEAHORSE.y,
    });
  };

  return (
    <>
      {/* Brand motion layer: behind the bar's content, can't be clicked, clipped to the bar */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {dash && <BrandMotion start={dash} onDone={endDash} />}
      </div>
      <Link href="/" onClick={onClick} className={`relative flex min-w-0 items-center gap-3 rounded-md ${ringOnNavy}`}>
        <Image
          ref={logoRef}
          src="/brand/vmts-wordmark-white.png"
          alt="Van Marcke"
          width={1252}
          height={388}
          className="h-7 w-auto shrink-0"
          priority
        />
        <span className="h-5 w-px shrink-0 bg-white/25" aria-hidden />
        <span className="truncate text-[15px] font-medium tracking-tight text-white">Toolbox</span>
      </Link>
    </>
  );
}

/** The list of links shared by the sidebar and the mobile menu. */
function NavLinks({ groups, onNavigate }: { groups: { label: string; items: NavItem[] }[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isActive = ({ href, exact }: NavItem) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav aria-label="Main" className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-3 pb-5 pt-3">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">{group.label}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item);
              const ItemIcon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`vmts-touch group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${ringOnNavy} ${
                      active ? "bg-white/[0.12] text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {active && <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-vmts-accent" />}
                    <ItemIcon size={20} weight={active ? "fill" : "regular"} aria-hidden className={active ? "text-vmts-accent" : ""} />
                    <span className="flex-1 truncate">{item.name}</span>
                    {item.badge ? (
                      <span className="rounded-full bg-vmts-accent px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
                        {item.badge}
                        <span className="sr-only"> waiting</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div>
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">Help</p>
        <a
          href={IT_HELPDESK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`vmts-touch flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white ${ringOnNavy}`}
        >
          <LifebuoyIcon size={20} aria-hidden />
          IT Helpdesk
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </nav>
  );
}

/** Signed-in person at the bottom of the sidebar, with sign out. */
function UserCard({ displayName, email, jobTitle }: Pick<AppNavProps, "displayName" | "email" | "jobTitle">) {
  return (
    <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-vmts-accent text-xs font-semibold text-white ring-2 ring-white/15">
          {getInitials(displayName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{displayName}</p>
          <p className="truncate text-xs text-white/55" title={email}>
            {jobTitle || email}
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            aria-label="Sign out"
            title="Sign out"
            className={`flex size-9 cursor-pointer items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white ${ringOnNavy}`}
          >
            <SignOutIcon size={18} aria-hidden />
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Navigation for every signed-in page.
 * - Large screens (lg, 1024px+): a fixed navy sidebar.
 * - Phones and tablets: a slim navy bar at the top with a menu button that opens the same links in a drawer.
 */
export default function AppNav({ displayName, email, jobTitle, isAdmin, openRequests }: AppNavProps) {
  const sidebarBrandRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: "Workspace",
      items: [
        { name: "Dashboard", href: "/", icon: SquaresFourIcon, exact: true },
        { name: "My profile", href: "/profile", icon: UserCircleIcon },
      ],
    },
    ...(isAdmin
      ? [
          {
            label: "Admin",
            items: [
              { name: "Overview", href: "/admin", icon: ChartPieSliceIcon, exact: true },
              { name: "Tools", href: "/admin/tools", icon: WrenchIcon },
              { name: "Departments", href: "/admin/departments", icon: BuildingsIcon },
              { name: "Requests", href: "/admin/requests", icon: TrayIcon, badge: openRequests },
              { name: "Users", href: "/admin/users", icon: UsersThreeIcon },
            ],
          },
        ]
      : []),
  ];

  // Open and close the drawer with the native <dialog> (focus trap, Escape and focus return for free).
  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (drawerOpen && !drawer.open) drawer.showModal();
    if (!drawerOpen && drawer.open) drawer.close();
  }, [drawerOpen]);

  // Links in the drawer close it when tapped. Also close it if the screen grows to the sidebar size.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 64rem)");
    const onChange = () => wide.matches && closeDrawer();
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, [closeDrawer]);

  return (
    <>
      {/* ---- Sidebar (large screens) ---- */}
      <aside className="vmts-navy vmts-no-print fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-w)] flex-col pl-safe text-white lg:flex">
        <div ref={sidebarBrandRef} className="relative flex h-16 shrink-0 items-center px-5">
          <Brand barRef={sidebarBrandRef} />
        </div>
        <NavLinks groups={groups} />
        <UserCard displayName={displayName} email={email} jobTitle={jobTitle} />
      </aside>

      {/* ---- Top bar (phones and tablets) ---- */}
      <header
        ref={mobileBarRef}
        className="vmts-navy vmts-no-print sticky top-0 z-40 pt-safe text-white lg:hidden"
      >
        <div className="relative flex h-14 items-center gap-2 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:h-16">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/10 ${ringOnNavy}`}
          >
            <ListIcon size={24} aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <Brand barRef={mobileBarRef} />
          </div>
          <Link
            href="/profile"
            aria-label={`My profile (${displayName})`}
            className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-vmts-accent text-xs font-semibold text-white ring-2 ring-white/15 ${ringOnNavy}`}
          >
            {getInitials(displayName)}
          </Link>
        </div>
      </header>

      {/* ---- Drawer (phones and tablets) ---- */}
      <dialog
        ref={drawerRef}
        onClose={closeDrawer}
        onCancel={(event) => {
          event.preventDefault();
          closeDrawer();
        }}
        onClick={(event) => {
          if (event.target === drawerRef.current) closeDrawer(); // tap on the backdrop
        }}
        aria-label="Menu"
        className="vmts-dialog vmts-drawer vmts-navy m-0 h-dvh max-h-none w-[min(20rem,86vw)] max-w-none border-0 p-0 text-white shadow-pop open:flex open:flex-col lg:hidden"
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 pl-[max(1.25rem,env(safe-area-inset-left))] pr-3 pt-safe">
          <Image src="/brand/vmts-wordmark-white.png" alt="Van Marcke" width={1252} height={388} className="h-7 w-auto" />
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close menu"
            className={`flex size-11 cursor-pointer items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white ${ringOnNavy}`}
          >
            <XIcon size={20} aria-hidden />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col pl-safe">
          <NavLinks groups={groups} onNavigate={closeDrawer} />
          <UserCard displayName={displayName} email={email} jobTitle={jobTitle} />
        </div>
      </dialog>
    </>
  );
}
