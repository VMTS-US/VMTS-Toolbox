export type HeroBgTheme = "dark-navy" | "vibrant-blue";
export type HeroAccentColor = "blue" | "navy" | "coral" | "white";

export interface HeroContent {
  badge_text: string;
  title_line1: string;
  title_line2: string;
  description: string;
  primary_cta_text: string;
  primary_cta_link: string;
  secondary_cta_text: string;
  secondary_cta_link: string;
  show_secondary_cta?: boolean;
  bg_theme?: HeroBgTheme;
  accent_color?: HeroAccentColor;
}

export const DEFAULT_HERO_CONTENT: HeroContent = {
  badge_text: "VMTS Internal Training Portal",
  title_line1: "Grow Your Skills.",
  title_line2: "Advance Your Career.",
  description: "Access VMTS training courses, compliance requirements, and learning resources — all in one place, built for our team.",
  primary_cta_text: "Browse All Courses",
  primary_cta_link: "/courses",
  secondary_cta_text: "View Safety Training",
  secondary_cta_link: "/courses",
  show_secondary_cta: true,
  bg_theme: "dark-navy",
  accent_color: "blue",
};
