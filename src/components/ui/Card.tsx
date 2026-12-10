export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <section className={`rounded-2xl border border-vmts-border bg-white shadow-card ${className}`}>{children}</section>;
}

export function CardHeader({
  title,
  description,
  action,
  id,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-vmts-border px-5 py-4">
      <div className="min-w-0">
        <h2 id={id} className="text-base font-semibold text-vmts-primary">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-sm text-vmts-text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
