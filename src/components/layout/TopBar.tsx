'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CaretDownIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SquaresFourIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import { logout } from "@/app/(login)/actions";
import BrandMotion, { type MotionStart } from "@/components/p-trap/BrandMotion";
import { getInitials } from "@/lib/format";

interface TopBarProps {
  displayName: string;
  email: string;
  jobTitle?: string | null;
  isAdmin: boolean;
}

// 5 quick clicks on the logo or "Toolbox" play the brand motion (components/p-trap) along this bar.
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

export default function TopBar({ displayName, email, jobTitle, isAdmin }: TopBarProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const logoClicks = useRef<number[]>([]);
  const [dash, setDash] = useState<MotionStart | null>(null);
  const endDash = useCallback(() => setDash(null), []);

  const onLogoClick = () => {
    if (dash || !registerClick(logoClicks.current, EGG_CLICKS, EGG_WINDOW_MS)) return;
    const bar = headerRef.current?.getBoundingClientRect();
    const logo = logoRef.current?.getBoundingClientRect();
    if (!bar || !logo) return;
    setDash({
      barWidth: bar.width,
      x: logo.left - bar.left + logo.width * LOGO_SEAHORSE.x,
      y: logo.top - bar.top + logo.height * LOGO_SEAHORSE.y,
    });
  };

  const tabs = [
    { name: "Dashboard", href: "/", icon: SquaresFourIcon },
    ...(isAdmin ? [{ name: "Admin", href: "/admin", icon: ShieldCheckIcon }] : []),
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // Account menu: close on outside click or Escape (Escape returns focus to the button).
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

  const menuItemClass =
    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-vmts-text transition-colors hover:bg-vmts-background focus-visible:bg-vmts-background focus-visible:outline-none";

  return (
    <header ref={headerRef} className="sticky top-0 z-40 bg-vmts-primary text-white">
      {/* Brand motion layer: behind the bar's content, can't be clicked, clipped to the bar */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {dash && <BrandMotion start={dash} onDone={endDash} />}
      </div>

      <div className="relative mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6 lg:px-8">
        <Link href="/" onClick={onLogoClick} className={`flex shrink-0 items-center gap-3 rounded-md ${ringOnNavy}`}>
          <Image
            ref={logoRef}
            src="/brand/vmts-wordmark-white.png"
            alt="Van Marcke"
            width={1252}
            height={388}
            className="h-8 w-auto"
            priority
          />
          <span className="h-6 w-px bg-white/20" aria-hidden />
          <span className="text-[15px] font-medium tracking-tight text-white">Toolbox</span>
        </Link>

        <nav aria-label="Main" className="hidden h-full md:block">
          <ul className="flex h-full items-stretch gap-1">
            {tabs.map(({ name, href, icon: TabIcon }) => {
              const active = isActive(href);
              return (
                <li key={href} className="relative flex">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`my-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${ringOnNavy} ${
                      active ? "text-white" : "text-white/65 hover:bg-white/[0.07] hover:text-white"
                    }`}
                  >
                    <TabIcon size={18} aria-hidden weight={active ? "fill" : "regular"} />
                    {name}
                  </Link>
                  {active && <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-vmts-accent" />}
                </li>
              );
            })}
          </ul>
        </nav>

        <div ref={menuRef} className="relative ml-auto">
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`Account menu for ${displayName}`}
            className={`flex cursor-pointer items-center gap-3 rounded-full p-1 transition-colors hover:bg-white/[0.07] sm:rounded-lg sm:pr-3 ${ringOnNavy}`}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-vmts-accent text-xs font-medium text-white ring-2 ring-white/15">
              {getInitials(displayName)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight">{displayName}</span>
              {jobTitle && <span className="block text-xs leading-tight text-white/60">{jobTitle}</span>}
            </span>
            <CaretDownIcon
              size={14}
              aria-hidden
              className={`hidden text-white/60 transition-transform sm:block ${menuOpen ? "rotate-180" : ""}`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Account"
              className="absolute right-0 mt-2 w-64 origin-top-right rounded-xl border border-vmts-border bg-white p-1.5 text-vmts-text shadow-pop"
            >
              <div className="px-3 py-2.5">
                <p className="truncate text-sm font-medium">{displayName}</p>
                <p className="truncate text-xs text-vmts-text-muted">{email}</p>
              </div>
              <div className="my-1 h-px bg-vmts-border" />
              {/* Tabs are hidden on small screens, so they live in the menu there */}
              {tabs.map(({ name, href, icon: TabIcon }) => (
                <Link key={href} href={href} role="menuitem" onClick={() => setMenuOpen(false)} className={`${menuItemClass} md:hidden`}>
                  <TabIcon size={18} aria-hidden className="text-vmts-text-muted" />
                  {name}
                </Link>
              ))}
              <Link href="/profile" role="menuitem" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                <UserCircleIcon size={18} aria-hidden className="text-vmts-text-muted" />
                My profile
              </Link>
              <div className="my-1 h-px bg-vmts-border" />
              <form action={logout}>
                <button type="submit" role="menuitem" className={menuItemClass}>
                  <SignOutIcon size={18} aria-hidden className="text-vmts-text-muted" />
                  Sign out
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
