// Button styles shared by <button> and <Link> so every action looks the same.

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dangerSolid";
type Size = "sm" | "md";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-vmts-accent text-white shadow-card hover:brightness-95",
  secondary: "border border-vmts-border bg-white text-vmts-primary shadow-card hover:border-vmts-accent/40 hover:bg-vmts-background",
  ghost: "text-vmts-text-muted hover:bg-vmts-background hover:text-vmts-primary",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  dangerSolid: "bg-red-600 text-white shadow-card hover:bg-red-700",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}
