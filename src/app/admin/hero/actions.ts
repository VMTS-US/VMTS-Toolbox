'use server'

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { saveHeroContent, DEFAULT_HERO_CONTENT, type HeroContent } from "@/lib/hero-cms-server";

export interface HeroActionState {
  error?: string | null;
  success?: string | null;
  content?: HeroContent;
}

function getField(formData: FormData, key: string, fallback: string = ""): string {
  const val = formData.get(key);
  return typeof val === "string" ? val.trim() : fallback;
}

export async function updateHeroContentAction(
  prevState: HeroActionState,
  formData: FormData
): Promise<HeroActionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to update hero banner." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Admin access required." };
  }

  const updatedContent: HeroContent = {
    badge_text: getField(formData, "badge_text", DEFAULT_HERO_CONTENT.badge_text),
    title_line1: getField(formData, "title_line1", DEFAULT_HERO_CONTENT.title_line1),
    title_line2: getField(formData, "title_line2", DEFAULT_HERO_CONTENT.title_line2),
    description: getField(formData, "description", DEFAULT_HERO_CONTENT.description),
    primary_cta_text: getField(formData, "primary_cta_text", DEFAULT_HERO_CONTENT.primary_cta_text),
    primary_cta_link: getField(formData, "primary_cta_link", DEFAULT_HERO_CONTENT.primary_cta_link),
    secondary_cta_text: getField(formData, "secondary_cta_text", DEFAULT_HERO_CONTENT.secondary_cta_text),
    secondary_cta_link: getField(formData, "secondary_cta_link", DEFAULT_HERO_CONTENT.secondary_cta_link),
    show_secondary_cta: getField(formData, "show_secondary_cta", "true") === "true",
    bg_theme: (getField(formData, "bg_theme", "dark-navy") as "dark-navy" | "vibrant-blue"),
    accent_color: (getField(formData, "accent_color", "blue") as "blue" | "navy" | "coral" | "white"),
  };

  if (!updatedContent.title_line1) {
    return { error: "Headline Line 1 is required." };
  }

  await saveHeroContent(updatedContent);

  revalidatePath("/");
  revalidatePath("/admin/hero");

  return {
    success: "Homepage Hero Content updated successfully!",
    content: updatedContent,
  };
}

export async function resetHeroContentAction(
  prevState: HeroActionState
): Promise<HeroActionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Admin access required." };
  }

  await saveHeroContent(DEFAULT_HERO_CONTENT);

  revalidatePath("/");
  revalidatePath("/admin/hero");

  return {
    success: "Homepage Hero reset to default template!",
    content: DEFAULT_HERO_CONTENT,
  };
}
