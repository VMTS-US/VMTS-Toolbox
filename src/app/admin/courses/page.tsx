import { getCourses, getCategories, getCourseVersions } from "@/lib/supabase-db";
import CourseManager from "./CourseManager";

export const revalidate = 0; // Don't cache admin pages

export default async function AdminCoursesPage() {
  const [courses, categories, versions] = await Promise.all([
    getCourses({ publishedOnly: false }),
    getCategories(),
    getCourseVersions(),
  ]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-deep-navy uppercase">Course Manager</h1>
        <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mt-1">Configure featured courses, adjust order, and categorize catalog titles</p>
      </div>

      {/* Interactive Manager Client */}
      <CourseManager initialCourses={courses} categories={categories} initialVersions={versions} />
    </div>
  );
}

