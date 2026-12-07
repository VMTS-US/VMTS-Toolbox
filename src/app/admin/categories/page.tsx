import CategoryManager from "@/components/admin/CategoryManager";
import { getCategories, getCourses } from "@/lib/supabase-db";

export const revalidate = 0;

export default async function AdminCategoriesPage() {
  const [categories, courses] = await Promise.all([
    getCategories(),
    getCourses({ publishedOnly: false }),
  ]);

  const courseCountByCategoryId = courses.reduce<Record<string, number>>((counts, course) => {
    if (course.category_id) {
      counts[course.category_id] = (counts[course.category_id] ?? 0) + 1;
    }

    return counts;
  }, {});

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-deep-navy uppercase">Category Manager</h1>
        <p className="mt-1 text-xs font-bold uppercase tracking-wider text-zinc-500">Create and maintain the course categories used across the LMS</p>
      </div>

      <CategoryManager initialCategories={categories} courseCountByCategoryId={courseCountByCategoryId} />
    </div>
  );
}