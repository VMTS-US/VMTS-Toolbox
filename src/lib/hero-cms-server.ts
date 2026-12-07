import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import fs from "fs";
import path from "path";
import { type HeroContent, DEFAULT_HERO_CONTENT } from "./hero-cms";

export { type HeroContent, DEFAULT_HERO_CONTENT } from "./hero-cms";

const LOCAL_STORAGE_PATH = path.join(process.cwd(), "src", "data", "hero_content.json");

function getLocalFallbackHeroContent(): HeroContent {
  try {
    if (fs.existsSync(LOCAL_STORAGE_PATH)) {
      const data = fs.readFileSync(LOCAL_STORAGE_PATH, "utf-8");
      return { ...DEFAULT_HERO_CONTENT, ...JSON.parse(data) };
    }
  } catch (err) {
    console.warn("[hero-cms-server] Failed to read local hero content fallback file:", err);
  }
  return DEFAULT_HERO_CONTENT;
}

function saveLocalFallbackHeroContent(content: HeroContent): void {
  try {
    const dir = path.dirname(LOCAL_STORAGE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_STORAGE_PATH, JSON.stringify(content, null, 2), "utf-8");
  } catch (err) {
    console.warn("[hero-cms-server] Failed to write local hero content fallback file:", err);
  }
}

export async function getHeroContent(): Promise<HeroContent> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "hero_content")
      .maybeSingle();

    if (!error && data?.value) {
      return { ...DEFAULT_HERO_CONTENT, ...(data.value as Partial<HeroContent>) };
    }
  } catch (err) {
    console.warn("[hero-cms-server] Supabase fetch error, using fallback:", err);
  }

  return getLocalFallbackHeroContent();
}

export async function saveHeroContent(content: HeroContent): Promise<boolean> {
  // Always update local JSON fallback file
  saveLocalFallbackHeroContent(content);

  try {
    const adminClient = createAdminClient();
    const { error } = await adminClient.from("site_settings").upsert(
      {
        key: "hero_content",
        value: content,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) {
      console.warn("[hero-cms-server] Supabase site_settings upsert error (using local fallback):", error.message);
    }
  } catch (err) {
    console.warn("[hero-cms-server] Supabase admin client error:", err);
  }

  return true;
}
