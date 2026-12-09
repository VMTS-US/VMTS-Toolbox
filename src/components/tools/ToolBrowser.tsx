'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpRightIcon,
  BookOpenTextIcon,
  HeadsetIcon,
  HouseLineIcon,
  IdentificationBadgeIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  StorefrontIcon,
  WrenchIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import PageHeader, { pageContainer } from "@/components/ui/PageHeader";
import { TOOL_CATEGORIES, type ToolCategory, type ToolIconKey, type VisibleTool } from "@/lib/tools";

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

const ICONS: Record<ToolIconKey, Icon> = {
  house: HouseLineIcon,
  "id-badge": IdentificationBadgeIcon,
  book: BookOpenTextIcon,
  headset: HeadsetIcon,
  search: MagnifyingGlassIcon,
  storefront: StorefrontIcon,
};

function ToolTile({ tool }: { tool: VisibleTool }) {
  const ToolIcon = ICONS[tool.icon] ?? WrenchIcon;
  const available = Boolean(tool.href);

  const body = (
    <>
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
          available
            ? "vmts-brand-gradient text-white shadow-[inset_0_1px_0_rgb(255_255_255_/_0.25),0_2px_6px_-1px_rgb(0_56_90_/_0.35)]"
            : "bg-vmts-background text-vmts-text-muted ring-1 ring-inset ring-vmts-border"
        }`}
      >
        <ToolIcon size={24} weight="duotone" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 pr-5">
        <h3 className={`truncate text-[15px] font-medium ${available ? "text-vmts-text" : "text-vmts-text-muted"}`}>
          {tool.name}
        </h3>
        <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-vmts-text-muted">{tool.description}</p>
        {(tool.note || tool.restrictedTo || !available) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {!available && (
              <span className="rounded-md bg-vmts-background px-1.5 py-0.5 text-xs font-medium text-vmts-text-muted ring-1 ring-inset ring-vmts-border">
                Coming soon
              </span>
            )}
            {tool.note && (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/15">
                {tool.note}
              </span>
            )}
            {tool.restrictedTo && (
              <span className="inline-flex items-center gap-1 rounded-md bg-vmts-primary/5 px-1.5 py-0.5 text-xs font-medium text-vmts-primary ring-1 ring-inset ring-vmts-primary/10">
                <LockSimpleIcon size={12} aria-hidden />
                {tool.restrictedTo}
              </span>
            )}
          </div>
        )}
      </div>
      {available && tool.external && (
        <ArrowUpRightIcon
          size={16}
          aria-label="Opens in a new tab"
          className="absolute right-4 top-4 text-vmts-text-muted/50 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-vmts-accent"
        />
      )}
    </>
  );

  if (!available) {
    return (
      <div className="relative flex h-full gap-4 rounded-xl border border-dashed border-vmts-border bg-white/60 p-4">{body}</div>
    );
  }

  return (
    <a
      href={tool.href}
      {...(tool.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="group relative flex h-full gap-4 rounded-xl border border-vmts-border bg-white p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-vmts-accent/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
    >
      {body}
    </a>
  );
}

export default function ToolBrowser({
  tools,
  eyebrow,
  title,
  description,
}: {
  tools: VisibleTool[];
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ToolCategory | "all">("all");
  const [gameOpen, setGameOpen] = useState(false);
  const closeGame = useCallback(() => setGameOpen(false), []);
  const searchRef = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();

  // Press "/" anywhere (outside a text field) to jump to search.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (event.key === "/" && !typing && !document.querySelector('[role="dialog"]')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const matches = q
    ? tools.filter((tool) => `${tool.name} ${tool.description} ${tool.category}`.toLowerCase().includes(q))
    : tools;
  const categories = TOOL_CATEGORIES.map((name) => ({
    name,
    count: matches.filter((tool) => tool.category === name).length,
  })).filter((c) => tools.some((tool) => tool.category === c.name));
  const sections = TOOL_CATEGORIES.filter((name) => category === "all" || category === name)
    .map((name) => ({ name, tools: matches.filter((tool) => tool.category === name) }))
    .filter((section) => section.tools.length > 0);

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

        {categories.length > 1 && (
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")} className={chip(category === "all")}>
              All tools
              <span className={countClass(category === "all")}>{matches.length}</span>
            </button>
            {categories.map(({ name, count }) => (
              <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)} className={chip(category === name)}>
                {name}
                <span className={countClass(category === name)}>{count}</span>
              </button>
            ))}
          </div>
        )}

        {sections.length > 0 ? (
          sections.map(({ name, tools: sectionTools }) => {
            const headingId = `section-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`;
            return (
              <section key={name} aria-labelledby={headingId}>
                <h2 id={headingId} className="mb-3 text-xs font-medium uppercase tracking-wider text-vmts-text-muted">
                  {name}
                </h2>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {sectionTools.map((tool) => (
                    <li key={tool.id}>
                      <ToolTile tool={tool} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-vmts-border bg-white px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
              <MagnifyingGlassIcon size={24} aria-hidden />
            </span>
            <h2 className="mt-4 text-base font-medium text-vmts-text">
              {tools.length === 0 ? "No tools set up for you yet" : q ? `No tools match “${query.trim()}”` : "No tools in this category"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-vmts-text-muted">
              {tools.length === 0
                ? "Tools for your department will show up here once they’re added."
                : "Check the spelling, try a different word, or look in all tools."}
            </p>
            {(q || category !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
                className="mt-4 cursor-pointer rounded text-sm font-medium text-vmts-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
              >
                Show all tools
              </button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
