// Button styles shared by <button> and <Link> so every action looks the same.
// On touch screens (pointer: coarse) small buttons grow to a comfortable 40px+ tap target.

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dangerSolid";
type Size = "sm" | "md";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-vmts-accent text-white shadow-[0_1px_2px_rgb(0_56_90_/_0.15),inset_0_1px_0_rgb(255_255_255_/_0.15)] hover:brightness-95",
  secondary: "border border-vmts-border bg-white text-vmts-primary shadow-card hover:border-vmts-accent/40 hover:bg-vmts-background",
  ghost: "text-vmts-text-muted hover:bg-vmts-background hover:text-vmts-primary",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  dangerSolid: "bg-red-600 text-white shadow-card hover:bg-red-700",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] pointer-coarse:h-10",
  md: "h-10 px-4 text-sm pointer-coarse:h-11",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}
