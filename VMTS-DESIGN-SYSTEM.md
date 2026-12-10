# VMTS Web Design System — Build Guide for AI Agents

> **Purpose.** This document defines the visual style for every Van Marcke Trade Supply (VMTS) website. Follow it exactly so that every site looks and feels like part of the same family, **whatever the site does** (event RSVP, internal tool, dashboard, form, landing page, portal).
>
> **The rule:** the *content and features* change from site to site; the *look* never does. If a page needs something this guide doesn't cover, build it from the tokens and patterns below. Do not invent new colors, fonts, radii, or shadows.
>
> **Reference implementation:** the Employee Appreciation Dinner RSVP site (Next.js 16 + Tailwind CSS v4 + shadcn/ui). Class names below are Tailwind v4. If you use a different stack, convert them to the raw CSS values listed in each section.

---

## 1. The look in one paragraph

Deep navy hero bands with a soft sky-blue glow and a faint dot grid, the white Van Marcke wordmark top-left, and big confident bold headlines with a thin, widely letter-spaced uppercase subtitle. Content sits on **white cards with large rounded corners** that **overlap the bottom of the navy hero**, have a **thin navy→blue→navy gradient strip** along the top, and cast a soft navy-tinted shadow. The page background is a light cool gray. Small **uppercase, very widely tracked, bright-blue "eyebrow" labels** sit above headings. The primary action is a **tall, full-width, bright-blue uppercase button** that lifts slightly on hover. Icons are thin Phosphor icons in round, softly tinted badges. Motion is subtle: cards fade up into place. The overall tone is **premium, calm, corporate, and warm**: polished, never flashy.

---

## 2. Stack (use this unless told otherwise)

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS v4 (`@import "tailwindcss"`, `@theme` tokens in `globals.css`) |
| Components | shadcn/ui primitives, **restyled to VMTS tokens** (see §7) |
| Font | **Roboto** via `next/font/google`, weights 300, 400, 500, 700, 900 |
| Icons | **Phosphor Icons** (`@phosphor-icons/react`), `regular` weight by default, `bold` for check marks |
| Animation | `framer-motion` |
| Toasts | `sonner`, `position="top-center"`, `richColors`, light theme, Phosphor icons |
| Class merging | `cn()` = `clsx` + `tailwind-merge` |

Do **not** use Lucide icons, Inter/system fonts, or default shadcn gray/black theming. They break the look.

---

## 3. Color tokens

Only these colors. Everything else is one of them at reduced opacity.

| Token | Hex | Used for |
|---|---|---|
| `vmts-primary` | `#00385a` | Deep navy. Hero/footer backgrounds, headings, labels on light backgrounds, secondary-button text |
| `vmts-accent` | `#009de0` | Bright VMTS blue. Primary buttons, eyebrows, icons, focus rings, selected states, links |
| `vmts-background` | `#f3f4f6` | Page background, subtle inset panels, hover fill on white items |
| `vmts-surface` | `#ffffff` | Cards, modals, inputs |
| `vmts-border` | `#e5e7eb` | All borders and dividers on light backgrounds |
| `vmts-text` | `#111827` | Body text |
| `vmts-text-muted` | `#6b7280` | Secondary text, descriptions, helper text |
| `destructive` | `#dc2626` | Errors only |

**On navy backgrounds**, use white with opacity for the hierarchy: `text-white` (primary), `text-white/80` (subtitle), `text-white/70` (body), `text-white/50` to `/55` (labels, meta), `border-white/10` to `/20` (dividers, outlines), `bg-white/[0.06]` (glass panels).

**Accent tints** for soft fills: `bg-vmts-accent/5` (selected card), `/10` (success icon badge), `/15` (icon badge on navy), `/20` (glow). Borders: `border-vmts-accent/40` to `/60`.

The only gradient that uses an extra hue: the hero subtitle text runs `from-vmts-accent to-sky-300`.

---

## 4. Drop-in `globals.css`

Copy this verbatim into every new project. It maps shadcn's semantic tokens onto the VMTS palette, so shadcn components are on-brand by default.

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

:root {
  --vmts-primary: #00385a;
  --vmts-accent: #009de0;
  --vmts-background: #f3f4f6;
  --vmts-surface: #ffffff;
  --vmts-border: #e5e7eb;
  --vmts-text: #111827;
  --vmts-text-muted: #6b7280;

  --background: var(--vmts-background);
  --foreground: var(--vmts-text);
  --card: var(--vmts-surface);
  --card-foreground: var(--vmts-text);
  --popover: var(--vmts-surface);
  --popover-foreground: var(--vmts-text);
  --primary: var(--vmts-primary);
  --primary-foreground: #ffffff;
  --secondary: var(--vmts-background);
  --secondary-foreground: var(--vmts-primary);
  --muted: var(--vmts-background);
  --muted-foreground: var(--vmts-text-muted);
  --accent: var(--vmts-accent);
  --accent-foreground: #ffffff;
  --destructive: #dc2626;
  --border: var(--vmts-border);
  --input: var(--vmts-border);
  --ring: var(--vmts-accent);
}

@theme {
  --color-vmts-primary: #00385a;
  --color-vmts-accent: #009de0;
  --color-vmts-background: #f3f4f6;
  --color-vmts-surface: #ffffff;
  --color-vmts-border: #e5e7eb;
  --color-vmts-text: #111827;
  --color-vmts-text-muted: #6b7280;
}

@theme inline {
  --font-sans: var(--font-roboto), "Helvetica Neue", Helvetica, Arial, sans-serif;
  --font-heading: var(--font-roboto), "Helvetica Neue", Helvetica, Arial, sans-serif;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  html { @apply font-sans; }
  body { @apply bg-vmts-background text-vmts-text antialiased; }
}

@layer components {
  /* Navy hero with soft accent-blue light */
  .vmts-hero-bg {
    background-color: var(--vmts-primary);
    background-image:
      radial-gradient(ellipse 70% 60% at 50% 0%, color-mix(in srgb, var(--vmts-accent) 30%, transparent), transparent 70%),
      radial-gradient(ellipse 45% 40% at 100% 100%, color-mix(in srgb, var(--vmts-accent) 14%, transparent), transparent 70%),
      linear-gradient(180deg, var(--vmts-primary), color-mix(in srgb, var(--vmts-primary) 80%, black));
  }

  /* Fine dot grid that fades out toward the bottom */
  .vmts-hero-pattern {
    background-image: radial-gradient(color-mix(in srgb, white 10%, transparent) 1px, transparent 1px);
    background-size: 22px 22px;
    mask-image: linear-gradient(to bottom, black, transparent 80%);
  }
}
```

Root layout:

```tsx
import { Roboto } from "next/font/google"
const roboto = Roboto({ weight: ["300", "400", "500", "700", "900"], subsets: ["latin"], variable: "--font-roboto" })

<html lang="en">
  <body className={`${roboto.variable} font-sans`}>
    {children}
    <Toaster position="top-center" richColors />
  </body>
</html>
```

Page `<title>` format: `"<Page or App Name> | Van Marcke"`.

---

## 5. Typography

One family (Roboto). Hierarchy comes from **weight contrast** (bold vs. light) and **letter-spacing**, not from extra fonts.

| Role | Classes | Notes |
|---|---|---|
| Hero title (H1) | `text-[2.5rem] sm:text-6xl lg:text-7xl font-bold leading-[0.95] tracking-tight` | White on navy. Break across lines for drama ("Employee / Appreciation") |
| Hero subtitle | `text-2xl sm:text-3xl lg:text-4xl font-light uppercase leading-none tracking-[0.4em]` + `bg-gradient-to-r from-vmts-accent to-sky-300 bg-clip-text text-transparent` | Thin, wide, gradient. Sits directly under the H1 with `mt-3` |
| Compact hero title | `text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight` + subtitle `text-lg sm:text-xl md:text-2xl font-light uppercase tracking-[0.5em] text-white/80` | For secondary pages |
| Card title (H2) | `text-2xl md:text-3xl font-bold text-vmts-primary` | |
| Section title (H3) | `text-lg md:text-xl font-semibold text-vmts-primary` | |
| Eyebrow | `text-xs font-semibold uppercase tracking-[0.35em] text-vmts-accent` | Above every H1/H2. 1 to 3 words |
| Body | `text-sm md:text-base leading-relaxed text-vmts-text-muted` | Intro copy is muted and limited to `max-w-md` / `max-w-lg` |
| Hero body | `text-[15px] sm:text-base lg:text-lg leading-relaxed text-white/70 max-w-lg` | |
| Form label | `text-sm font-semibold text-vmts-primary` | Navy, not black |
| Data label (dt) | `text-xs font-semibold uppercase tracking-wide text-vmts-text-muted` | |
| Meta / micro label | `text-[10px] / text-[11px] font-semibold uppercase tracking-[0.2em]–[0.25em]` | Pills, countdown units, footer |
| Big numbers | `font-light tabular-nums` | Light weight for numerals (countdowns, stats) |
| Closing line | `text-sm font-light uppercase tracking-[0.35em] text-vmts-primary/70` centered | Optional sign-off under the main card ("We hope to see you there") |

**Letter-spacing scale for uppercase text:** `0.15em` (buttons) → `0.2em` (footer, micro) → `0.25em` (pills, labels on navy) → `0.35em` (eyebrows) → `0.4–0.5em` (hero subtitles). Uppercase text **always** gets tracking.

---

## 6. Layout & page anatomy

Every page uses this skeleton:

```
┌──────────────────────────────────────────────┐
│ NAVY HERO  (.vmts-hero-bg)                   │
│  [wordmark]                    [pill badge]  │
│  EYEBROW ──                                  │
│  Big Bold Title                              │
│  T H I N   S U B T I T L E                   │
│  muted intro copy          [glass panel]     │
│        (extra bottom padding: pb-24/32)      │
│   ┌──────────────────────────────────┐       │
└───│ ▬▬▬▬ gradient strip ▬▬▬▬▬▬▬▬▬▬▬▬ │───────┘
    │  WHITE CARD overlapping hero     │   ← main has -mt-20 md:-mt-24
    │  (content)                       │
    └──────────────────────────────────┘
       light gray page background
┌──────────────────────────────────────────────┐
│ NAVY FOOTER  [seahorse] © line   Questions?  │
└──────────────────────────────────────────────┘
```

```tsx
<div className="flex min-h-screen flex-col bg-vmts-background">
  <Hero />
  <main className="relative z-10 -mt-20 flex-1 px-4 pb-16 md:-mt-24">
    {/* white card(s) */}
  </main>
  <SiteFooter />
</div>
```

- **Containers:** header/footer content `mx-auto max-w-6xl px-4 sm:px-6`. Main cards: `max-w-2xl` (forms), `max-w-lg` (confirmations, simple status), wider (`max-w-4xl` to `max-w-6xl`) for dashboards and tables.
- **The overlap is the signature.** The first card always pulls up into the hero via negative top margin. Give the hero extra bottom padding (`pb-24 md:pb-32`; compact `pb-32 md:pb-36`) so the overlap never covers hero text.
- **Spacing rhythm:** card header `pt-10 pb-8`, card body `py-8 md:py-10`, horizontal `px-5 sm:px-10` (or `px-6 sm:px-10`). Major sections inside a card `space-y-12`, separated by `border-t border-vmts-border pt-10`. Fields `gap-x-6 gap-y-5`.
- **Grids:** single column on mobile, `md:grid-cols-2` for paired fields. The hero splits `lg:grid-cols-[1.25fr_1fr]` (title left, info panel right).
- **Mobile first.** Everything must look intentional at 375px wide. Primary content (form, key action) should be above the fold on desktop.

---

## 7. Components

### 7.1 Hero (navy header)

```tsx
<header className="vmts-hero-bg relative isolate overflow-hidden text-white">
  <div aria-hidden className="vmts-hero-pattern pointer-events-none absolute inset-0 -z-10" />
  <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 -z-10 size-[36rem] rounded-full bg-vmts-accent/20 blur-3xl" />
  {/* Oversized emblem watermark, desktop only */}
  <Image src="/brand/vmts-oval-emblem-white.png" alt="" aria-hidden width={872} height={1562}
    className="pointer-events-none absolute -right-16 top-1/2 -z-10 hidden h-[130%] w-auto -translate-y-1/2 opacity-[0.05] md:block" />

  {/* Top bar */}
  <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
    <Image src="/brand/vmts-wordmark-white.png" alt="Van Marcke" width={1252} height={388} className="h-9 w-auto md:h-11" />
    <span className="hidden rounded-full border border-white/20 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-white/80 sm:inline-block">
      Context Label · Audience
    </span>
  </div>

  {/* Title block + optional glass panel */}
</header>
```

Layers, back to front: navy gradient → dot grid fading down → big blurred blue glow top-left → 5% opacity emblem watermark bleeding off the right edge → content. Keep all four decorative layers on every hero.

Each page should offer a **full** variant (title left, glass info panel right) and a **compact** variant (centered eyebrow + title, for secondary pages such as confirmations, settings, and detail views).

The top-right pill names the site's context or audience (e.g. "Private Event · Team Members", "Internal Tool · Sales", "Branch Portal"). Use `·` as the separator.

### 7.2 Eyebrow with rule lines

```tsx
<p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-vmts-accent sm:text-xs">
  <span aria-hidden className="h-px w-8 bg-vmts-accent/60 sm:w-10" />
  You &amp; a Guest Are Invited
  {/* when centered, add a matching rule on the right and justify-center */}
</p>
```

Inside white cards, use the plain eyebrow without lines: `text-xs font-semibold uppercase tracking-[0.35em] text-vmts-accent`.

### 7.3 Glass info panel (on navy)

```tsx
<div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 shadow-[0_20px_50px_-20px_rgb(0_0_0_/_0.5)] backdrop-blur-md sm:p-6">
  <dl className="space-y-3 sm:space-y-4">
    <div className="flex items-center gap-3 sm:items-start sm:gap-4">
      <span className="flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-full bg-vmts-accent/15 text-vmts-accent">
        <CalendarBlankIcon aria-hidden size={20} />
      </span>
      <div>
        <dt className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50">When</dt>
        <dd className="text-[15px] sm:text-base font-medium text-white">Friday, March 5</dd>
      </div>
    </div>
  </dl>
  {/* optional footer row: mt-4 border-t border-white/10 pt-3 */}
</div>
```

Use it for key facts (date, location, status, totals, owner). Stat rows inside it use `grid grid-cols-N divide-x divide-white/10 text-center`, with numbers in `text-xl sm:text-3xl font-light tabular-nums text-white` and labels in `text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50`.

### 7.4 Main content card (the signature card)

```tsx
<div className="overflow-hidden rounded-2xl border border-vmts-border bg-vmts-surface shadow-[0_24px_60px_-20px_rgb(0_56_90_/_0.35)]">
  <div aria-hidden className="h-1 bg-gradient-to-r from-vmts-primary via-vmts-accent to-vmts-primary" />
  <div className="border-b border-vmts-border px-5 pb-8 pt-10 text-center sm:px-10">
    <p className="text-xs font-semibold uppercase tracking-[0.35em] text-vmts-accent">RSVP</p>
    <h2 className="mt-3 text-2xl font-bold text-vmts-primary md:text-3xl">Reserve Your Seat</h2>
    <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-vmts-text-muted md:text-base">Short, warm intro.</p>
  </div>
  <div className="px-5 py-8 sm:px-10 md:py-10">{/* body */}</div>
</div>
```

Required on every primary card: `rounded-2xl`, the **4px (`h-1`) navy→blue→navy gradient strip** on top, the **navy-tinted shadow** `0 24px 60px -20px rgb(0 56 90 / 0.35)`, and a centered eyebrow + H2 header.

Secondary or nested panels are lighter: `rounded-xl border border-vmts-border bg-vmts-background/60` with no shadow and no strip.

### 7.5 Numbered section heading

```tsx
<div className="flex items-start gap-4">
  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-vmts-accent/40 text-sm font-semibold tabular-nums text-vmts-accent">01</span>
  <div>
    <h3 className="text-lg font-semibold text-vmts-primary md:text-xl">About You</h3>
    <p className="mt-0.5 text-sm text-vmts-text-muted">Optional description.</p>
  </div>
</div>
```

Use two-digit numbers (`01`, `02`) for multi-step forms and wizards. For non-sequential sections, put a Phosphor icon in the same circle instead of a number.

### 7.6 Buttons

**Primary** (one per view, the main action):
```
flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-vmts-accent
text-sm font-semibold uppercase tracking-[0.15em] text-white shadow-md transition-all
hover:-translate-y-0.5 hover:shadow-lg hover:brightness-95
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2
disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-vmts-border disabled:text-vmts-text-muted disabled:shadow-none
```
The hero CTA or form submit uses `h-14 text-base`. Always pair it with a leading Phosphor icon (e.g. `PaperPlaneTiltIcon weight="bold"`).

**Secondary:**
```
flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-vmts-border bg-white
text-sm font-semibold uppercase tracking-[0.15em] text-vmts-primary transition-colors
hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2
```

**Text link / tertiary:** `text-sm font-semibold text-vmts-accent hover:underline`.

**Icon button:** `rounded-full p-2 text-vmts-text-muted hover:bg-vmts-background focus-visible:ring-2 focus-visible:ring-vmts-accent`.

**Loading state:** swap the icon for `<CircleNotchIcon className="animate-spin" />` and change the label to the present participle with an ellipsis character, e.g. "Reserving Your Seat…", "Sending…". Disable the button while loading.

In compact UIs (tables, toolbars, dashboards), buttons may be `h-10 w-auto px-5`, but keep the same colors, radius, uppercase, and tracking.

### 7.7 Inputs

```
h-12 w-full rounded-lg border border-vmts-border bg-white px-4 text-base md:text-sm text-vmts-text transition-colors outline-none
placeholder:text-vmts-text-muted/70
hover:border-vmts-accent/50 focus-visible:border-vmts-accent focus-visible:ring-2 focus-visible:ring-vmts-accent/30
disabled:cursor-not-allowed disabled:bg-vmts-background disabled:text-vmts-text-muted
aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15
```
- Use `text-base` on mobile so iOS doesn't zoom on focus.
- Leading icon: wrap in `relative`, place the icon at `absolute left-4 top-1/2 -translate-y-1/2 text-vmts-text-muted`, and give the input `pl-12`.
- Error text: `text-xs` or `text-sm font-medium/semibold text-destructive`, placed under the field. Use `role="alert"` for group errors.
- Placeholders are realistic examples (`name@vmts.com`, `555-555-5555`, `e.g. Branch Manager`).
- Apply the same treatment to selects, textareas (`min-h-28 py-3`), and date pickers.

### 7.8 Choice card (large radio option)

```tsx
<label className={cn(
  "relative flex cursor-pointer items-center gap-4 rounded-xl border p-5 transition-all",
  "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-vmts-accent has-[:focus-visible]:ring-offset-2",
  checked
    ? "border-vmts-accent bg-vmts-accent/5 shadow-sm ring-1 ring-vmts-accent"
    : "border-vmts-border bg-white hover:border-vmts-accent/50 hover:bg-vmts-background/60"
)}>
  <input type="radio" className="sr-only" … />
  <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full transition-colors",
    checked ? "bg-vmts-accent text-white" : "bg-vmts-background text-vmts-primary")}>
    <Icon aria-hidden size={24} />
  </span>
  <span className="flex-1">
    <span className="block font-semibold text-vmts-primary">Title</span>
    <span className="block text-sm text-vmts-text-muted">Description</span>
  </span>
  <span aria-hidden className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2",
    checked ? "border-vmts-accent bg-vmts-accent text-white" : "border-vmts-border")}>
    {checked && <CheckIcon size={14} weight="bold" />}
  </span>
</label>
```
Prefer choice cards over dropdowns when there are 2 to 4 options. Always back them with a native `sr-only` input.

### 7.9 Segmented toggle (Yes/No, small option sets)

Container `inline-flex rounded-lg border border-vmts-border bg-white p-1`. Each option is `rounded-md px-6 py-2 text-sm font-semibold`: selected `bg-vmts-accent text-white`, unselected `text-vmts-text-muted hover:bg-vmts-background`.

### 7.10 Detail list (key/value facts on white)

```tsx
<dl className="divide-y divide-vmts-border rounded-xl border border-vmts-border bg-vmts-background/60">
  <div className="flex items-start gap-4 px-5 py-4">
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-vmts-border bg-white text-vmts-accent">
      <MapPinIcon aria-hidden size={20} />
    </span>
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-vmts-text-muted">Where</dt>
      <dd className="text-sm font-semibold text-vmts-text">Primary line</dd>
      <dd className="text-sm text-vmts-text-muted">Secondary line</dd>
      <dd className="mt-1"><a className="text-sm font-semibold text-vmts-accent hover:underline">Get directions</a></dd>
    </div>
  </div>
</dl>
```
Unknown or pending values render as `italic font-normal text-vmts-text-muted` (e.g. "TBA").

### 7.11 Link tiles (pick-one actions)

`flex items-center gap-4 rounded-xl border border-vmts-border p-4 transition-colors hover:border-vmts-accent/50 hover:bg-vmts-accent/5`, with a navy icon (`size={26} text-vmts-primary`) and `font-semibold text-vmts-text` label. Stack in `grid gap-3`.

### 7.12 Modal

- Backdrop: `fixed inset-0 bg-vmts-primary/50 backdrop-blur-sm`. It's navy-tinted, never black.
- Panel: `w-full max-w-md overflow-hidden rounded-2xl border border-vmts-border bg-white shadow-2xl`, with the same `h-1` gradient strip on top.
- Header: `flex items-center justify-between border-b border-vmts-border px-6 py-5`. The title is `border-l-4 border-vmts-accent pl-3 text-lg font-semibold text-vmts-primary`, with an icon close button on the right.
- Body: `p-6 space-y-6`.
- Behavior: `role="dialog" aria-modal`, focus the panel on open, close on Escape and backdrop click, restore focus on close.
- Motion: panel `{opacity 0, scale 0.96, y 16}` → `{1, 1, 0}`, backdrop fades.

### 7.13 Success / status state

Center a circle `size-16 rounded-full bg-vmts-accent/10 ring-8 ring-vmts-accent/5` containing `<CheckIcon size={30} weight="bold" className="text-vmts-accent" />`. Follow it with an eyebrow ("RSVP Received"), a bold navy H2 ("Your Seat Is Reserved"), and one muted sentence of thanks. Use the same pattern for empty states, swapping in a relevant icon and a muted tint.

### 7.14 "Or" divider

```tsx
<div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-widest text-vmts-text-muted">
  <span className="h-px flex-1 bg-vmts-border" /> or <span className="h-px flex-1 bg-vmts-border" />
</div>
```

### 7.15 Footer

```tsx
<footer className="bg-vmts-primary text-white/70">
  <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left">
    <div className="flex items-center gap-3">
      <Image src="/brand/vmts-seahorse-white.png" alt="" aria-hidden width={699} height={1548} className="h-8 w-auto" />
      <p className="text-xs font-medium uppercase tracking-[0.2em]">Van Marcke Trade Supply © {year}</p>
    </div>
    <p className="text-sm">Questions? <a className="font-semibold text-white underline-offset-4 hover:underline">contact@vmts.com</a></p>
  </div>
</footer>
```
Every site gets this footer: seahorse mark, copyright line, and a contact link on the right.

### 7.16 Trust micro-copy

Put small reassurance under primary actions: `flex items-center justify-center gap-1.5 text-xs text-vmts-text-muted` with a `size={14}` icon (`LockSimpleIcon` "Secure registration", `ShieldCheckIcon`, etc.).

### 7.17 Toasts

Use `sonner` with `richColors`, `top-center`, and Phosphor icons (`CheckCircleIcon`, `InfoIcon`, `WarningIcon`, `XCircleIcon`, spinning `CircleNotchIcon`). Success copy is warm ("You're all set! We can't wait to celebrate with you."). Error copy is apologetic and actionable, and ends with a short reference code for support: "We couldn't save your RSVP right now. Please try again in a moment. (Ref: NETWORK)".

---

## 8. Extending to other kinds of sites

These patterns aren't in the reference site yet. Build them from the same tokens so they match.

- **Dashboards / admin tools:** keep the navy hero, but shorter (`pb-24`, a compact title, and stat tiles in a glass panel or as a row). Content goes in overlapping white cards in a responsive grid (`grid gap-6 md:grid-cols-2 lg:grid-cols-3`). Each card gets the gradient strip and the navy shadow, with a left-aligned eyebrow + H3 header instead of a centered one.
- **Stat tile:** white card, `p-6`, eyebrow label, value `text-3xl md:text-4xl font-light tabular-nums text-vmts-primary`, delta or sub-label `text-sm text-vmts-text-muted`. Use accent blue for positive emphasis and `destructive` only for real problems.
- **Tables:** wrap in a white `rounded-2xl` card. Header row `bg-vmts-background text-xs font-semibold uppercase tracking-wide text-vmts-text-muted`, rows `divide-y divide-vmts-border text-sm`, row hover `hover:bg-vmts-accent/5`, primary column `font-semibold text-vmts-text`. Status badges are pills: `rounded-full px-2.5 py-0.5 text-xs font-semibold` with tinted fills (`bg-vmts-accent/10 text-vmts-accent`, `bg-vmts-background text-vmts-text-muted`, `bg-destructive/10 text-destructive`).
- **Navigation (multi-page apps):** put it in the hero top bar to the right of the wordmark. Links are `text-sm font-medium text-white/70 hover:text-white`; the active link is `text-white` with a `h-0.5 bg-vmts-accent` underline. On mobile, use a `ListIcon` button that opens a navy sheet.
- **Charts:** series colors are `#00385a`, `#009de0`, then light tints of them (`#7cc8ec`, `#9fb3c2`). Gridlines are `#e5e7eb` and axis text is `#6b7280`, with no other hues.
- **Long-form content pages:** compact hero, then one wide white card (`max-w-3xl`). Body copy is `text-base leading-relaxed text-vmts-text`, H2s are navy bold, and section breaks use `border-t border-vmts-border pt-10`.
- **Login / gated pages:** compact hero, with a single `max-w-md` card holding the form.

---

## 9. Icons

- Use Phosphor only. Name imports with the `Icon` suffix (`CalendarBlankIcon`, `MapPinIcon`), and import from `@phosphor-icons/react/dist/ssr` in server components.
- Sizes: `14` for micro-copy, `18–20` for buttons, inputs, and list rows, `24` for choice cards, `26–30` for tiles and success marks.
- Use the `regular` weight; `bold` only for check marks and the primary-CTA icon.
- Icons almost always sit in a **container**: a round tinted badge (`rounded-full bg-vmts-accent/10–15 text-vmts-accent`) or a white rounded square (`rounded-lg border border-vmts-border bg-white`).
- Decorative icons get `aria-hidden`.

---

## 10. Motion

Keep it subtle and purposeful.
- **Primary card entrance:** `initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }}`.
- **Conditional reveal** (fields that appear): animate `height: 0 → "auto"` with opacity, `duration: 0.25`, `overflow-hidden`.
- **Hover:** primary buttons lift `-translate-y-0.5` and gain shadow; cards and tiles change only border and background tint.
- **Spinners:** `animate-spin` on `CircleNotchIcon`.
- Don't use bouncing, parallax, auto-playing carousels, or confetti.

---

## 11. Brand assets

Copy these from the reference repo's `public/brand/` into every new project at the same paths:

| File | Use |
|---|---|
| `vmts-wordmark-white.png` (1252×388) | Hero top-left logo, `h-9 md:h-11`, alt "Van Marcke" |
| `vmts-oval-emblem-white.png` (872×1562) | Hero watermark, 5% opacity, desktop only |
| `vmts-seahorse-white.png` (699×1548) | Footer mark, `h-8` |

All logos are white and belong only on navy. Never recolor, stretch, or place them on light backgrounds. If a dark-on-light logo is needed, ask for the asset; don't fake it with CSS filters.

---

## 12. Voice & copy tone

- **Warm, appreciative, confident, and brief.** Write like a premium host, not a software product: "Reserve Your Seat", "Thank you for everything you do", "We hope to see you there".
- Headings use Title Case. Eyebrows, buttons, pills, and labels use UPPERCASE via CSS (write them normally in source and let `uppercase` transform them).
- Button labels are action + object ("Reserve My Seat", "Add to Calendar", "Share with Colleagues"), not "Submit" or "OK".
- One short sentence of intro under a heading, max.
- Errors say what happened, what to do, and include a ref code.
- Use the real ellipsis character `…` and `·` as a separator. Use `&apos;` / `&amp;` in JSX.

---

## 13. Accessibility (non-negotiable)

- Every interactive element has a visible focus ring: `focus-visible:ring-2 focus-visible:ring-vmts-accent` (plus `ring-offset-2` on solid buttons).
- Custom controls (choice cards, toggles) wrap a native `sr-only` `<input>` and show focus via `has-[:focus-visible]:`.
- Use `<fieldset>` + `<legend className="sr-only">` for radio groups, `<dl>/<dt>/<dd>` for facts, `role="timer"` for countdowns, and `role="alert"` for errors.
- Decorative layers (patterns, glows, watermarks, gradient strips) get `aria-hidden` and `alt=""`.
- Keep text on navy at `white/50` or brighter. Muted gray text (`#6b7280`) goes only on white or `#f3f4f6`.

---

## 14. HTML emails (inline styles only)

Transactional emails use the same identity with email-safe inline CSS:
- Font `Arial, Helvetica, sans-serif`, `max-width: 600px`, centered, body color `#111827`.
- Header block: `background #00385a`, `padding 28px 24px`, centered, `border-bottom: 4px solid #009de0`. Eyebrow `#009de0`, 12px, `letter-spacing: 4px`, uppercase. Title white, 26px.
- Body: white, `padding 28px 24px`. Fact table: `background #f3f4f6`, `border-radius 8px`, labels `#6b7280` 12px uppercase.
- CTA: `background #009de0`, white bold text, `padding 14px 28px`, `border-radius 8px`, centered. Add a plain-text fallback link below it in `#009de0`.

---

## 15. Do / Don't checklist

**Do**
- [ ] Use the navy hero with dot grid, glow, and watermark, plus the wordmark and context pill
- [ ] Overlap the first white card onto the hero with a negative margin
- [ ] Give primary cards `rounded-2xl`, the `h-1` gradient strip, and the navy-tinted shadow
- [ ] Put an eyebrow (blue, uppercase, `tracking-[0.35em]`) above headings
- [ ] Use bold navy headings and light, widely tracked uppercase subtitles
- [ ] Make the one main action an accent-blue, uppercase, `h-12`/`h-14` primary button with an icon
- [ ] Use `h-12` inputs with a blue focus ring
- [ ] Use Phosphor icons in tinted circular badges
- [ ] End the page with the navy footer (seahorse, ©, contact link)
- [ ] Check that it works at 375px and that keyboard focus is visible everywhere

**Don't**
- ✗ Introduce new colors, gradients, fonts, or a dark mode
- ✗ Use pure black for text, shadows, or overlays (use navy or `#111827`)
- ✗ Use sharp corners (min `rounded-lg`; cards and modals `rounded-2xl`)
- ✗ Use default shadcn gray buttons or Lucide icons
- ✗ Have more than one primary (blue) button per view
- ✗ Use heavy or gimmicky animation
- ✗ Put logos on light backgrounds or recolor them
- ✗ Use generic copy ("Submit", "Error occurred")
