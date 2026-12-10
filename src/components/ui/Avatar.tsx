import { getInitials } from "@/lib/format";

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-16 text-xl",
} as const;

/** Initials avatar. "brand" uses the accent-to-navy gradient; "soft" is a light tint for lists. */
export default function Avatar({
  name,
  size = "md",
  tone = "brand",
}: {
  name: string;
  size?: keyof typeof SIZES;
  tone?: "brand" | "soft" | "muted";
}) {
  const toneClass =
    tone === "brand"
      ? "vmts-brand-gradient text-white"
      : tone === "soft"
        ? "bg-vmts-accent/10 text-vmts-primary"
        : "bg-vmts-background text-vmts-text-muted";
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full font-medium tracking-wide ${SIZES[size]} ${toneClass}`}
    >
      {getInitials(name)}
    </span>
  );
}
