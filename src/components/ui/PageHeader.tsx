// White band under the top bar with the page title, optional actions on the right,
// and optional tabs along the bottom edge. Page content sits below it on the gray canvas.

export const pageContainer = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

export default function PageHeader({
  title,
  eyebrow,
  description,
  leading,
  actions,
  tabs,
}: {
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
}) {
  return (
    <div className="border-b border-vmts-border bg-white">
      <div className={`${pageContainer} ${tabs ? "pt-7" : "py-7"}`}>
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {leading}
            <div className="min-w-0">
              {eyebrow && <p className="text-sm text-vmts-text-muted">{eyebrow}</p>}
              <h1 className="text-2xl font-bold tracking-tight text-vmts-primary sm:text-[28px] sm:leading-9">{title}</h1>
              {description && <div className="mt-1.5 text-sm text-vmts-text-muted">{description}</div>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
        </div>
        {tabs && <div className="mt-6">{tabs}</div>}
      </div>
    </div>
  );
}
