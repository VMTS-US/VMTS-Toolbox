import { getHeroContent } from "@/lib/hero-cms-server";
import { getCategories, getCourses } from "@/lib/supabase-db";
import HeroCMSManager from "@/components/admin/HeroCMSManager";

export const revalidate = 0;

export default async function AdminHeroCMSPage() {
  const [heroContent, categories, courses] = await Promise.all([
    getHeroContent(),
    getCategories(),
    getCourses({ publishedOnly: true }),
  ]);

  return (
    <div className="space-y-8">
      <HeroCMSManager
        initialContent={heroContent}
        categories={categories}
        courses={courses}
      />
    </div>
  );
}
