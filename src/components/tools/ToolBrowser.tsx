'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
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
import PageHeader, { pageContainer } from "@/components/ui/PageHeader";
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
        className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
          available
            ? "vmts-brand-gradient text-white shadow-[inset_0_1px_0_rgb(255_255_255_/_0.25),0_2px_6px_-1px_rgb(0_56_90_/_0.35)]"
            : "bg-vmts-background text-vmts-text-muted ring-1 ring-inset ring-vmts-border"
        }`}
      >
        <ToolGlyph name={tool.icon} size={24} weight="duotone" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 pr-7">
        <h3 className={`flex items-center gap-1 text-[15px] font-medium ${available ? "text-vmts-text" : "text-vmts-text-muted"}`}>
          <span className="truncate">{tool.name}</span>
          {available && (
            <ArrowUpRightIcon
              size={14}
              aria-hidden
              className="shrink-0 text-vmts-text-muted/50 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-vmts-accent"
            />
          )}
        </h3>
        {tool.description && <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-vmts-text-muted">{tool.description}</p>}
        {(tool.networkOnly || tool.restrictedTo || !available) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {!available && (
              <span className="rounded-md bg-vmts-background px-1.5 py-0.5 text-xs font-medium text-vmts-text-muted ring-1 ring-inset ring-vmts-border">
                Coming soon
              </span>
            )}
            {tool.networkOnly && (
              <span title={NETWORK_HINT} className="inline-flex items-center gap-1 rounded-md bg-vmts-background px-1.5 py-0.5 text-xs text-vmts-text-muted ring-1 ring-inset ring-vmts-border">
                <WifiHighIcon size={12} aria-hidden />
                Network or VPN
              </span>
            )}
            {tool.restrictedTo && (
              <span className="inline-flex items-center gap-1 rounded-md bg-vmts-primary/5 px-1.5 py-0.5 text-xs font-medium text-vmts-primary ring-1 ring-inset ring-vmts-primary/10">
                <LockSimpleIcon size={12} aria-hidden />
                <span className="sr-only">Only for:</span>
                {tool.restrictedTo}
              </span>
            )}
          </div>
        )}
      </div>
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
          className="relative flex h-full gap-4 rounded-xl border border-vmts-border bg-white p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-vmts-accent/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
        >
          {body}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <div className="relative flex h-full gap-4 rounded-xl border border-dashed border-vmts-border bg-white/60 p-4">{body}</div>
      )}
      <button
        type="button"
        onClick={() => onToggleFavorite(tool)}
        aria-pressed={favorite}
        aria-label={favorite ? `Unpin ${tool.name}` : `Pin ${tool.name} to the top`}
        title={favorite ? "Unpin" : "Pin to the top"}
        className={`absolute right-2.5 top-2.5 z-10 flex size-8 cursor-pointer items-center justify-center rounded-lg transition-all hover:bg-vmts-background focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent ${
          favorite
            ? "text-amber-500"
            : "text-vmts-text-muted/60 hover:text-vmts-primary [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        }`}
      >
        <StarIcon size={18} weight={favorite ? "fill" : "regular"} aria-hidden />
      </button>
    </div>
  );
}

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
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.id}>
          <ToolTile tool={tool} favorite={favorites.has(tool.id)} onToggleFavorite={onToggleFavorite} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-3 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-vmts-text-muted">
      {children}
    </h2>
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
    <div className="relative w-full md:w-80 lg:w-96">
      <label htmlFor="tool-search" className="sr-only">
        Search tools
      </label>
      <MagnifyingGlassIcon
        size={18}
        aria-hidden
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-vmts-text-muted"
      />
      <input
        ref={searchRef}
        id="tool-search"
        type="text"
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
        placeholder="Search tools"
        autoComplete="off"
        className="h-11 w-full rounded-xl border border-vmts-border bg-vmts-background/60 pl-10 pr-10 text-base text-vmts-text outline-none transition-colors placeholder:text-vmts-text-muted/80 hover:border-vmts-accent/40 focus-visible:border-vmts-accent focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-vmts-accent/15 md:text-sm"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            searchRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-vmts-text-muted hover:bg-vmts-border/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
        >
          <XIcon size={14} aria-hidden />
        </button>
      ) : (
        <kbd
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-vmts-border bg-white px-1.5 font-sans text-xs text-vmts-text-muted md:block"
        >
          /
        </kbd>
      )}
    </div>
  );

  const chip = (active: boolean) =>
    `inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2 ${
      active
        ? "bg-vmts-primary text-white shadow-card"
        : "bg-white text-vmts-text-muted ring-1 ring-inset ring-vmts-border hover:text-vmts-primary hover:ring-vmts-accent/40"
    }`;
  const countClass = (active: boolean) =>
    `rounded-full px-1.5 text-xs tabular-nums ${active ? "bg-white/15 text-white" : "bg-vmts-background text-vmts-text-muted"}`;

  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={search} />

      <main className={`${pageContainer} space-y-8 py-8`}>
        {gameOpen && <PressureTest onClose={closeGame} />}

        {loadError && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
            {loadError}
          </p>
        )}

        {links.length > 0 && (
          <section aria-labelledby="quick-links">
            <SectionHeading id="quick-links">Quick links</SectionHeading>
            <ul className="flex flex-wrap gap-2">
              {links.map((link) => {
                return (
                  <li key={link.id}>
                    <a
                      href={link.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openTool(link)}
                      title={link.networkOnly ? `${link.description} ${NETWORK_HINT}.` : link.description}
                      className="group inline-flex h-10 items-center gap-2 rounded-full border border-vmts-border bg-white pl-2 pr-3.5 text-sm font-medium text-vmts-text shadow-card transition-colors hover:border-vmts-accent/40 hover:text-vmts-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
                    >
                      <span className="flex size-7 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
                        <ToolGlyph name={link.icon} size={16} weight="duotone" aria-hidden />
                      </span>
                      {link.name}
                      {link.networkOnly && <WifiHighIcon size={14} aria-label="Network or VPN only" className="text-vmts-text-muted" />}
                      <ArrowUpRightIcon size={14} aria-hidden className="text-vmts-text-muted/60 transition-colors group-hover:text-vmts-accent" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {pinned.length > 0 && (
          <section aria-labelledby="pinned">
            <SectionHeading id="pinned">
              <StarIcon size={14} weight="fill" aria-hidden className="text-amber-500" />
              Pinned
            </SectionHeading>
            <ToolGrid tools={pinned} favorites={favorites} onToggleFavorite={toggleFavorite} onOpen={openTool} />
          </section>
        )}

        {recentTools.length > 0 && (
          <section aria-labelledby="recent">
            <SectionHeading id="recent">
              <ClockCounterClockwiseIcon size={14} aria-hidden />
              Recently used
            </SectionHeading>
            <ul className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {recentTools.map((tool) => {
                return (
                  <li key={tool.id} className="shrink-0">
                    <a
                      href={tool.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openTool(tool)}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-vmts-border bg-white px-3 text-sm text-vmts-text transition-colors hover:border-vmts-accent/40 hover:text-vmts-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
                    >
                      <ToolGlyph name={tool.icon} size={18} weight="duotone" aria-hidden className="text-vmts-accent" />
                      {tool.name}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {chips.length > 1 && (
          <div role="group" aria-label="Filter by section" className="flex flex-wrap gap-2">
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
        )}

        {sections.map(({ name, tools: sectionTools }) => (
          <section key={name} aria-labelledby={sectionId(name)}>
            <SectionHeading id={sectionId(name)}>{name}</SectionHeading>
            <ToolGrid tools={sectionTools} favorites={favorites} onToggleFavorite={toggleFavorite} onOpen={openTool} />
          </section>
        ))}

        {sections.length === 0 && !loadError && (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-vmts-border bg-white px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
              <MagnifyingGlassIcon size={24} aria-hidden />
            </span>
            <h2 className="mt-4 text-base font-medium text-vmts-text">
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
                className="mt-4 cursor-pointer rounded text-sm font-medium text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
              >
                Show all tools
              </button>
            )}
          </div>
        )}

        <div className="flex flex-col items-start gap-3 rounded-xl border border-vmts-border bg-white/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-vmts-accent/10 text-vmts-accent">
              <ChatCircleTextIcon size={18} aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium text-vmts-text">Missing a tool you need?</p>
              <p className="text-sm text-vmts-text-muted">Ask for access and a Toolbox admin will follow up.</p>
            </div>
          </div>
          <button type="button" onClick={() => setRequestOpen(true)} className={buttonClass("secondary", "md", "w-full sm:w-auto")}>
            Request access
          </button>
        </div>
      </main>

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
            className="mt-1.5 w-full resize-y rounded-lg border border-vmts-border bg-white px-3.5 py-2.5 text-base text-vmts-text outline-none transition-colors placeholder:text-vmts-text-muted/80 hover:border-vmts-accent/40 focus-visible:border-vmts-accent focus-visible:ring-4 focus-visible:ring-vmts-accent/15 md:text-sm"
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
