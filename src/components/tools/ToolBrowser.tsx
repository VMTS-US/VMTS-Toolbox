'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  ArrowUpRightIcon,
  ChatCircleTextIcon,
  ClockCounterClockwiseIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  StarIcon,
  WarningCircleIcon,
  WifiHighIcon,
  XIcon,
} from "@phosphor-icons/react";
import Dialog from "@/components/ui/Dialog";
import { pageContainer } from "@/components/ui/PageHeader";
import { Toast, useToast } from "@/components/ui/Toast";
import { buttonClass } from "@/components/ui/button";
import { compareSections, type DashboardTool } from "@/lib/tools";
import { recordToolOpenAction, requestAccessAction, setFavoriteAction } from "@/app/(main)/actions";
import { ToolGlyph } from "./tool-icons";

// components/p-trap: a search that matches this SHA-256 (after normalize) opens PressureTest.
// Only the hash is stored, so the phrase itself never appears in the code or the browser bundle.
// Capitals, commas and extra spaces don't matter. PressureTest only downloads when it's opened.
const TRAP_HASH = "22a7483185eb57c815bdda4faf4ffe62140221e6fdc3c421ccd9ed9c91055644";
const PressureTest = dynamic(() => import("@/components/p-trap/PressureTest"), { ssr: false });
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim();

async function matchesTrap(text: string): Promise<boolean> {
  const value = normalize(text);
  // crypto.subtle needs https or localhost; anywhere else the feature just stays off.
  if (!value || !globalThis.crypto?.subtle) return false;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return hex === TRAP_HASH;
}

const NETWORK_HINT = "Only opens on the company network or VPN";

const sectionId = (name: string) => `section-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

function ToolTile({
  tool,
  favorite,
  onToggleFavorite,
  onOpen,
}: {
  tool: DashboardTool;
  favorite: boolean;
  onToggleFavorite: (tool: DashboardTool) => void;
  onOpen: (tool: DashboardTool) => void;
}) {
  const available = Boolean(tool.url);

  const body = (
    <>
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition-all duration-200 sm:size-12 ${
          available
            ? "bg-vmts-accent/10 text-vmts-primary group-hover:bg-transparent group-hover:text-white group-hover:shadow-[0_6px_14px_-4px_rgb(0_56_90_/_0.45)] group-hover:[background-image:linear-gradient(135deg,var(--vmts-accent),var(--vmts-primary))]"
            : "bg-vmts-background text-vmts-text-muted ring-1 ring-inset ring-vmts-border"
        }`}
      >
        <ToolGlyph name={tool.icon} size={24} weight="duotone" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col pr-8">
        <h3 className={`text-[15px] font-semibold leading-snug ${available ? "text-vmts-text group-hover:text-vmts-primary" : "text-vmts-text-muted"}`}>
          {tool.name}
        </h3>
        {tool.description && <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-vmts-text-muted">{tool.description}</p>}
        {(tool.networkOnly || tool.restrictedTo || !available) && (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
            {!available && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/15">
                Coming soon
              </span>
            )}
            {tool.networkOnly && (
              <span title={NETWORK_HINT} className="inline-flex items-center gap-1 rounded-full bg-vmts-background px-2 py-0.5 text-xs text-vmts-text-muted">
                <WifiHighIcon size={12} aria-hidden />
                Network or VPN
              </span>
            )}
            {tool.restrictedTo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-vmts-primary/[0.06] px-2 py-0.5 text-xs font-medium text-vmts-primary">
                <LockSimpleIcon size={12} aria-hidden />
                <span className="sr-only">Only for:</span>
                {tool.restrictedTo}
              </span>
            )}
          </div>
        )}
      </div>
      {available && (
        <ArrowUpRightIcon
          size={16}
          aria-hidden
          className="absolute bottom-4 right-4 text-vmts-text-muted/40 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-vmts-accent"
        />
      )}
    </>
  );

  return (
    <div className="group relative h-full">
      {available ? (
        <a
          href={tool.url!}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpen(tool)}
          className="relative flex h-full gap-4 rounded-2xl border border-vmts-border bg-white p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-vmts-accent/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2 active:translate-y-0 sm:p-5"
        >
          {body}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <div className="relative flex h-full gap-4 rounded-2xl border border-dashed border-vmts-border bg-white/60 p-4 sm:p-5">{body}</div>
      )}
      <button
        type="button"
        onClick={() => onToggleFavorite(tool)}
        aria-pressed={favorite}
        aria-label={favorite ? `Unpin ${tool.name}` : `Pin ${tool.name} to the top`}
        title={favorite ? "Unpin" : "Pin to the top"}
        className={`absolute right-2 top-2 z-10 flex size-10 cursor-pointer items-center justify-center rounded-xl transition-all hover:bg-vmts-background focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent sm:right-3 sm:top-3 sm:size-9 pointer-coarse:size-11 ${
          favorite
            ? "text-amber-500"
            : "text-vmts-text-muted/50 hover:text-vmts-primary [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        }`}
      >
        <StarIcon size={18} weight={favorite ? "fill" : "regular"} aria-hidden />
      </button>
    </div>
  );
}

/** Fluid grid: as many columns as fit (one on phones, up to five on very wide screens). */
function ToolGrid({
  tools,
  favorites,
  onToggleFavorite,
  onOpen,
}: {
  tools: DashboardTool[];
  favorites: Set<string>;
  onToggleFavorite: (tool: DashboardTool) => void;
  onOpen: (tool: DashboardTool) => void;
}) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3 sm:gap-4">
      {tools.map((tool) => (
        <li key={tool.id}>
          <ToolTile tool={tool} favorite={favorites.has(tool.id)} onToggleFavorite={onToggleFavorite} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}

function SectionHeading({ id, children, count }: { id: string; children: React.ReactNode; count?: number }) {
  return (
    <div className="mb-3 flex items-center gap-3 sm:mb-4">
      <h2 id={id} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.08em] text-vmts-primary">
        {children}
      </h2>
      {count !== undefined && (
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-vmts-text-muted ring-1 ring-inset ring-vmts-border">{count}</span>
      )}
      <span aria-hidden className="h-px flex-1 bg-vmts-border" />
    </div>
  );
}

export default function ToolBrowser({
  tools,
  favoriteIds,
  recentIds,
  loadError,
  eyebrow,
  title,
  description,
}: {
  tools: DashboardTool[];
  favoriteIds: string[];
  recentIds: string[];
  loadError?: string;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<string>("all");
  const [favorites, setFavorites] = useState(() => new Set(favoriteIds));
  const [recent, setRecent] = useState(recentIds);
  const [gameOpen, setGameOpen] = useState(false);
  const closeGame = useCallback(() => setGameOpen(false), []);
  const { toast, show, dismiss } = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();

  const [requestOpen, setRequestOpen] = useState(false);
  const [requestText, setRequestText] = useState("");
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isRequesting, startRequest] = useTransition();

  // Press "/" anywhere (outside a text field) to jump to search.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (event.key === "/" && !typing && !document.querySelector('dialog[open], [role="dialog"]')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleFavorite = useCallback(
    (tool: DashboardTool) => {
      const next = !favorites.has(tool.id);
      const apply = (on: boolean) =>
        setFavorites((current) => {
          const copy = new Set(current);
          if (on) copy.add(tool.id);
          else copy.delete(tool.id);
          return copy;
        });
      apply(next);
      void setFavoriteAction(tool.id, next).then((result) => {
        if (!result.ok) {
          apply(!next);
          show({ type: "error", text: result.error });
        }
      });
    },
    [favorites, show]
  );

  const openTool = useCallback((tool: DashboardTool) => {
    setRecent((current) => [tool.id, ...current.filter((id) => id !== tool.id)].slice(0, 6));
    void recordToolOpenAction(tool.id); // best effort; the tool opens either way
  }, []);

  const submitRequest = (event: React.FormEvent) => {
    event.preventDefault();
    setRequestError(null);
    startRequest(async () => {
      const result = await requestAccessAction(requestText);
      if (!result.ok) {
        setRequestError(result.fieldErrors?.message ?? result.error);
        return;
      }
      setRequestOpen(false);
      setRequestText("");
      show({ type: "success", text: "Request sent. An admin will follow up with you." });
    });
  };

  const matchesQuery = (tool: DashboardTool) => !q || `${tool.name} ${tool.description} ${tool.section}`.toLowerCase().includes(q);
  const byId = new Map(tools.map((tool) => [tool.id, tool]));
  const links = tools.filter((tool) => tool.kind === "link" && tool.url && matchesQuery(tool));
  const allTiles = tools.filter((tool) => tool.kind === "tool");
  const tiles = allTiles.filter(matchesQuery);

  const browsing = !q && section === "all";
  const pinned = browsing ? allTiles.filter((tool) => favorites.has(tool.id)) : [];
  const recentTools = browsing
    ? recent.map((id) => byId.get(id)).filter((tool): tool is DashboardTool => Boolean(tool?.url))
    : [];

  const sectionNames = [...new Set(allTiles.map((tool) => tool.section))].sort(compareSections);
  const chips = sectionNames.map((name) => ({ name, count: tiles.filter((tool) => tool.section === name).length }));
  const sections = sectionNames
    .filter((name) => section === "all" || section === name)
    .map((name) => ({ name, tools: tiles.filter((tool) => tool.section === name) }))
    .filter((s) => s.tools.length > 0);

  const search = (
    <div className="relative w-full">
      <label htmlFor="tool-search" className="sr-only">
        Search tools
      </label>
      <MagnifyingGlassIcon
        size={20}
        aria-hidden
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-vmts-text-muted"
      />
      <input
        ref={searchRef}
        id="tool-search"
        type="search"
        enterKeyHint="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setQuery("");
          if (event.key === "Enter") {
            const typed = query;
            void matchesTrap(typed).then((match) => {
              if (!match) return;
              setQuery((current) => (current === typed ? "" : current));
              setGameOpen(true);
            });
          }
        }}
        placeholder="Search tools and links"
        autoComplete="off"
        className="h-12 w-full appearance-none rounded-xl border-0 bg-white pl-12 pr-12 text-base text-vmts-text shadow-[0_8px_24px_-8px_rgb(0_20_35_/_0.45)] outline-none ring-1 ring-white/20 transition-shadow placeholder:text-vmts-text-muted/80 focus-visible:ring-4 focus-visible:ring-vmts-accent/50 sm:h-14 [&::-webkit-search-cancel-button]:hidden"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            searchRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-vmts-text-muted hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
        >
          <XIcon size={16} aria-hidden />
        </button>
      ) : (
        <kbd
          aria-hidden
          className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-md border border-vmts-border bg-vmts-background px-2 py-0.5 font-sans text-xs text-vmts-text-muted [@media(hover:hover)_and_(pointer:fine)]:block"
        >
          /
        </kbd>
      )}
    </div>
  );

  const chip = (active: boolean) =>
    `inline-flex h-9 shrink-0 cursor-pointer snap-start items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2 pointer-coarse:h-10 ${
      active
        ? "bg-vmts-primary text-white shadow-[0_4px_12px_-4px_rgb(0_56_90_/_0.5)]"
        : "bg-white text-vmts-text-muted ring-1 ring-inset ring-vmts-border hover:text-vmts-primary hover:ring-vmts-accent/40"
    }`;
  const countClass = (active: boolean) =>
    `rounded-full px-1.5 text-xs tabular-nums ${active ? "bg-white/15 text-white" : "bg-vmts-background text-vmts-text-muted"}`;

  return (
    <>
      {/* ---- Hero: greeting, search and quick links ---- */}
      <header className="vmts-navy vmts-hero-fill relative isolate overflow-hidden text-white">
        <div aria-hidden className="vmts-hero-dots pointer-events-none absolute inset-0 -z-10" />
        <Image
          src="/brand/vmts-seahorse-white.png"
          alt=""
          width={699}
          height={1548}
          className="pointer-events-none absolute -bottom-16 right-[4%] -z-10 hidden h-[22rem] w-auto opacity-[0.07] md:block"
        />
        <div className={`${pageContainer} pb-14 pt-6 sm:pb-16 sm:pt-8 lg:pb-[4.5rem] lg:pt-12`}>
          <div className="max-w-3xl">
            {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-200/90">{eyebrow}</p>}
            <h1 className="vmts-title mt-1.5 font-bold tracking-tight">{title}</h1>
            {description && <div className="mt-2 text-sm text-white/75 sm:text-[15px]">{description}</div>}
            <div className="mt-6 sm:mt-7">{search}</div>
          </div>

          {links.length > 0 && (
            <section aria-labelledby="quick-links" className="mt-6 sm:mt-7">
              <h2 id="quick-links" className="sr-only">
                Quick links
              </h2>
              {/* Scrolls sideways on narrow screens, wraps on wider ones */}
              <ul className="scrollbar-none vmts-bleed relative flex snap-x gap-2 overflow-x-auto pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                {links.map((link) => (
                  <li key={link.id} className="shrink-0 snap-start">
                    <a
                      href={link.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openTool(link)}
                      title={link.networkOnly ? `${link.description} ${NETWORK_HINT}.` : link.description}
                      className="group inline-flex h-10 items-center gap-2 rounded-full bg-white/10 pl-1.5 pr-4 text-sm font-medium text-white ring-1 ring-inset ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white pointer-coarse:h-11"
                    >
                      <span className="flex size-7 items-center justify-center rounded-full bg-white/15 text-white">
                        <ToolGlyph name={link.icon} size={16} weight="duotone" aria-hidden />
                      </span>
                      {link.name}
                      {link.networkOnly && <WifiHighIcon size={14} aria-label="Network or VPN only" className="text-white/60" />}
                      <ArrowUpRightIcon size={14} aria-hidden className="text-white/50 transition-colors group-hover:text-white" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </header>

      {/* Gray sheet that rises over the bottom of the header, with a rounded corner into the navy */}
      <div className="vmts-sheet relative -mt-7 bg-vmts-background">
        <main className={`${pageContainer} space-y-8 pb-6 pt-7 sm:space-y-10 sm:pb-8 sm:pt-8 lg:pb-10 lg:pt-10`}>
          {gameOpen && <PressureTest onClose={closeGame} />}

          {loadError && (
            <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
              {loadError}
            </p>
          )}

          {recentTools.length > 0 && (
            <section aria-labelledby="recent" className="animate-fade-up">
              <SectionHeading id="recent">
                <ClockCounterClockwiseIcon size={16} aria-hidden className="text-vmts-accent" />
                Recently used
              </SectionHeading>
              <ul className="scrollbar-none vmts-bleed relative flex snap-x gap-2 overflow-x-auto pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                {recentTools.map((tool) => (
                  <li key={tool.id} className="shrink-0 snap-start">
                    <a
                      href={tool.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openTool(tool)}
                      className="inline-flex h-11 items-center gap-2.5 rounded-xl border border-vmts-border bg-white pl-2 pr-4 text-sm font-medium text-vmts-text shadow-card transition-all hover:-translate-y-0.5 hover:border-vmts-accent/40 hover:text-vmts-primary hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
                    >
                      <span className="flex size-7 items-center justify-center rounded-lg bg-vmts-accent/10 text-vmts-primary">
                        <ToolGlyph name={tool.icon} size={16} weight="duotone" aria-hidden />
                      </span>
                      {tool.name}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {pinned.length > 0 && (
            <section aria-labelledby="pinned" className="animate-fade-up">
              <SectionHeading id="pinned" count={pinned.length}>
                <StarIcon size={16} weight="fill" aria-hidden className="text-amber-500" />
                Pinned
              </SectionHeading>
              <ToolGrid tools={pinned} favorites={favorites} onToggleFavorite={toggleFavorite} onOpen={openTool} />
            </section>
          )}

          {chips.length > 1 && (
            // Sticks under the top bar while scrolling, so filters are always one tap away.
            <div className="sticky top-[var(--mobile-bar-h)] z-30 -mx-[var(--gutter)] bg-vmts-background/85 py-3 backdrop-blur-md lg:top-0">
              <div role="group" aria-label="Filter by section" className="scrollbar-none relative flex snap-x scroll-px-[var(--gutter)] gap-2 overflow-x-auto px-[var(--gutter)] md:flex-wrap md:overflow-visible">
                <button type="button" aria-pressed={section === "all"} onClick={() => setSection("all")} className={chip(section === "all")}>
                  All tools
                  <span className={countClass(section === "all")}>{tiles.length}</span>
                </button>
                {chips.map(({ name, count }) => (
                  <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)} className={chip(section === name)}>
                    {name}
                    <span className={countClass(section === name)}>{count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {sections.map(({ name, tools: sectionTools }) => (
            <section key={name} aria-labelledby={sectionId(name)} className="animate-fade-up">
              <SectionHeading id={sectionId(name)} count={sectionTools.length}>
                {name}
              </SectionHeading>
              <ToolGrid tools={sectionTools} favorites={favorites} onToggleFavorite={toggleFavorite} onOpen={openTool} />
            </section>
          ))}

          {sections.length === 0 && !loadError && (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-vmts-border bg-white px-6 py-14 text-center sm:py-16">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-vmts-accent/10 text-vmts-accent">
                <MagnifyingGlassIcon size={26} aria-hidden />
              </span>
              <h2 className="mt-4 text-base font-semibold text-vmts-text">
                {allTiles.length === 0 ? "No tools set up for you yet" : q ? `No tools match “${query.trim()}”` : "No tools in this section"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-vmts-text-muted">
                {allTiles.length === 0
                  ? "Tools for your department will show up here once they’re added."
                  : "Check the spelling, try a different word, or look in all tools."}
              </p>
              {(q || section !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSection("all");
                  }}
                  className={buttonClass("secondary", "md", "mt-5")}
                >
                  Show all tools
                </button>
              )}
            </div>
          )}

          <div className="relative overflow-hidden rounded-2xl border border-vmts-border bg-white p-5 shadow-card sm:p-6">
            <span aria-hidden className="absolute inset-y-0 left-0 w-1 vmts-brand-gradient" />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-vmts-accent/10 text-vmts-accent">
                  <ChatCircleTextIcon size={22} weight="duotone" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold text-vmts-primary">Missing a tool you need?</p>
                  <p className="mt-0.5 text-sm text-vmts-text-muted">Ask for access and a Toolbox admin will follow up.</p>
                </div>
              </div>
              <button type="button" onClick={() => setRequestOpen(true)} className={buttonClass("primary", "md", "w-full sm:w-auto")}>
                Request access
              </button>
            </div>
          </div>
        </main>
      </div>

      <Dialog
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request access"
        description="Tell us which tool you need and what you use it for. A Toolbox admin will follow up."
        footer={
          <>
            <button type="button" onClick={() => setRequestOpen(false)} className={buttonClass("secondary")}>
              Cancel
            </button>
            <button type="submit" form="request-access-form" disabled={isRequesting} className={buttonClass("primary")}>
              {isRequesting ? "Sending…" : "Send request"}
            </button>
          </>
        }
      >
        <form id="request-access-form" onSubmit={submitRequest} noValidate>
          <label htmlFor="request-message" className="text-sm font-medium text-vmts-primary">
            What do you need?
          </label>
          <textarea
            id="request-message"
            value={requestText}
            onChange={(event) => setRequestText(event.target.value)}
            rows={4}
            maxLength={1000}
            placeholder="e.g. I need the Pricing Matrix to quote customers at the counter."
            aria-invalid={requestError ? true : undefined}
            aria-describedby={requestError ? "request-message-error" : undefined}
            className="mt-1.5 w-full resize-y rounded-xl border border-vmts-border bg-white px-3.5 py-2.5 text-base text-vmts-text outline-none transition-colors placeholder:text-vmts-text-muted/80 hover:border-vmts-accent/40 focus-visible:border-vmts-accent focus-visible:ring-4 focus-visible:ring-vmts-accent/15 md:text-sm"
          />
          {requestError && (
            <p id="request-message-error" className="mt-1.5 text-sm text-red-700">
              {requestError}
            </p>
          )}
        </form>
      </Dialog>

      <Toast toast={toast} onDismiss={dismiss} />
    </>
  );
}
