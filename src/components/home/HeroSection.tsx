import Link from "next/link";
import { type HeroContent, DEFAULT_HERO_CONTENT } from "@/lib/hero-cms";

interface HeroSectionProps {
  content?: HeroContent | null;
}

export default function HeroSection({ content }: HeroSectionProps) {
  const data = content || DEFAULT_HERO_CONTENT;

  const bgThemeClass =
    data.bg_theme === "vibrant-blue"
      ? "bg-gradient-to-br from-[#009de0] via-[#007bb5] to-[#005c8a]"
      : "bg-gradient-to-br from-[#00385a] via-[#004d7a] to-[#00385a]";

  const isVibrantBg = data.bg_theme === "vibrant-blue"; // Van Marcke Cyan bg
  const isNavyBg = !isVibrantBg; // Van Marcke Blue bg

  const isNavyOnNavy = isNavyBg && data.accent_color === "navy";
  const isCyanOnCyan = isVibrantBg && (data.accent_color === "blue" || !data.accent_color);

  const badgeTextClass =
    isNavyOnNavy || isCyanOnCyan || data.accent_color === "white"
      ? "text-white font-black"
      : data.accent_color === "coral"
      ? "text-[#ef615b]"
      : data.accent_color === "navy"
      ? "text-[#00385a]"
      : "text-[#009de0]";

  const titleHighlightClass =
    isNavyOnNavy || isCyanOnCyan || data.accent_color === "white"
      ? "text-white"
      : data.accent_color === "coral"
      ? "text-[#ef615b]"
      : data.accent_color === "navy"
      ? "text-[#00385a]"
      : "text-[#009de0]";

  const primaryBtnClass =
    isNavyOnNavy || isCyanOnCyan || data.accent_color === "white"
      ? "bg-white hover:bg-zinc-100 text-[#00385a] focus:ring-white"
      : data.accent_color === "coral"
      ? "bg-[#ef615b] hover:bg-[#d94f49] text-white focus:ring-[#ef615b]"
      : data.accent_color === "navy"
      ? "bg-[#00385a] hover:bg-[#00243a] text-white focus:ring-[#00385a] border border-white/20"
      : "bg-[#009de0] hover:bg-[#007bb5] text-white focus:ring-[#009de0]";

  return (
    <section className={`relative overflow-hidden ${bgThemeClass} py-14 md:py-20 border-b border-[#009de0]/30 transition-colors duration-300`}>
      {/* Background accents */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute right-0 top-0 h-[400px] w-[600px] -translate-y-1/4 translate-x-1/4 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute left-1/4 bottom-0 h-[300px] w-[300px] translate-y-1/2 rounded-full bg-white/5 blur-2xl" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.2) 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      <div className="container relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {data.badge_text && (
          <p className={`${badgeTextClass} text-xs font-bold uppercase tracking-widest mb-4`}>
            {data.badge_text}
          </p>
        )}
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-white mb-5 leading-tight">
          {data.title_line1}
          {data.title_line2 && (
            <>
              <br />
              <span className={titleHighlightClass}>{data.title_line2}</span>
            </>
          )}
        </h1>
        {data.description && (
          <p className="text-zinc-200 text-lg md:text-xl max-w-2xl mx-auto mb-8">
            {data.description}
          </p>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {data.primary_cta_text && (
            <Link
              href={data.primary_cta_link || "/courses"}
              className={`inline-flex h-11 items-center justify-center rounded-sm px-8 text-xs font-bold uppercase tracking-widest transition-all hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 ${primaryBtnClass}`}
            >
              {data.primary_cta_text}
            </Link>
          )}
          {data.secondary_cta_text && data.show_secondary_cta !== false && (
            <Link
              href={data.secondary_cta_link || "/courses"}
              className="inline-flex h-11 items-center justify-center rounded-sm border border-white/30 bg-white/10 px-8 text-xs font-bold uppercase tracking-widest text-white transition-all hover:bg-white/20 focus:outline-none"
            >
              {data.secondary_cta_text}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
