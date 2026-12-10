// White band at the top of a page (its rounded top corner curves into the navy frame) with the title, optional actions on the right,
// and optional tabs along the bottom edge. Page content sits below it on the gray canvas.

/** Page width and fluid side padding (see .vmts-container in globals.css). */
export const pageContainer = "vmts-container";

/** Vertical rhythm for page content: tighter on phones, roomier on big screens. */
export const pageBody = "vmts-container py-6 sm:py-8 lg:py-10";

export default function PageHeader({
  title,
  eyebrow,
  description,
  leading,
  actions,
  tabs,
  tabsBelowLgOnly = false,
}: {
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
  /** Hide the tabs on large screens (when the sidebar already lists the same pages). */
  tabsBelowLgOnly?: boolean;
}) {
  return (
    <div className="vmts-sheet border-b border-vmts-border bg-white">
      <div className={`${pageContainer} ${tabs ? `pt-6 sm:pt-8 ${tabsBelowLgOnly ? "lg:pb-8" : ""}` : "py-6 sm:py-8"}`}>
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {leading}
            <div className="min-w-0">
              {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.12em] text-vmts-accent">{eyebrow}</p>}
              <h1 className="vmts-title mt-0.5 font-bold tracking-tight text-vmts-primary">{title}</h1>
              {description && <div className="mt-1.5 text-sm text-vmts-text-muted sm:text-[15px]">{description}</div>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
        </div>
        {tabs && <div className={`mt-6 ${tabsBelowLgOnly ? "lg:hidden" : ""}`}>{tabs}</div>}
      </div>
    </div>
  );
}
