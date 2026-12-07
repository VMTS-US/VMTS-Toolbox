import CourseCard from "@/components/ui/CourseCard";
import { getCourses, getCategories, getUserProgressMap, getUserRequiredCourseIds } from "@/lib/supabase-db";
import { type UserCourseProgress, sortCoursesByProgress } from "@/lib/lms-types";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";

export const metadata = {
  title: "All Courses - VMTS Learning Center",
  description: "Browse all available corporate training courses.",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const resolvedSearchParams = await searchParams;
  const requiredOnly = resolvedSearchParams.required === "true" || resolvedSearchParams.required === "1";
  const selectedCategorySlug = typeof resolvedSearchParams.category === "string" ? resolvedSearchParams.category : undefined;

  const [rawCourses, categories, progressMap, requiredCourseIds] = await Promise.all([
    getCourses({ publishedOnly: true, userId: user?.id }),
    getCategories(),
    user ? getUserProgressMap(user.id) : Promise.resolve<Record<string, UserCourseProgress>>({}),
    user ? getUserRequiredCourseIds(user.id) : Promise.resolve(new Set<string>()),
  ]);

  const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));
  const categoryBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  // Count total published courses per category before applying page filters
  const courseCountByCategoryId = rawCourses.reduce((acc, c) => {
    if (c.category_id) {
      acc[c.category_id] = (acc[c.category_id] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const selectedCategoryObj = selectedCategorySlug ? categoryBySlug[selectedCategorySlug] : undefined;

  const sortedCourses = sortCoursesByProgress(rawCourses, progressMap, requiredCourseIds);
  const courses = sortedCourses.filter((course) => {
    if (requiredOnly && !requiredCourseIds.has(course.id)) return false;
    if (selectedCategoryObj && course.category_id !== selectedCategoryObj.id) return false;
    return true;
  });

  return (
    <div className="flex flex-col flex-1 w-full py-12 md:py-20">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[#00385a] mb-4">
            {selectedCategoryObj ? selectedCategoryObj.name : requiredOnly ? "Required Courses" : "All Courses"}
          </h1>
          <p className="text-lg text-zinc-500 max-w-3xl font-medium">
            Explore our comprehensive library of professional training courses designed to elevate your skills and empower your team.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8 pb-4 border-b border-zinc-200">
          <Link
            href="/courses"
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
              !requiredOnly && !selectedCategorySlug
                ? "bg-[#009de0] text-white shadow-sm"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-[#009de0] hover:text-[#009de0]"
            }`}
          >
            All Courses ({rawCourses.length})
          </Link>
          <Link
            href="/courses?required=true"
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
              requiredOnly
                ? "bg-[#009de0] text-white shadow-sm"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-[#009de0] hover:text-[#009de0]"
            }`}
          >
            Required
          </Link>
          {categories.map((cat) => {
            const count = courseCountByCategoryId[cat.id] || 0;
            const isSelected = selectedCategorySlug === cat.slug;
            return (
              <Link
                key={cat.id}
                href={`/courses?category=${cat.slug}`}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
                  isSelected
                    ? "bg-[#009de0] text-white shadow-sm"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:border-[#009de0] hover:text-[#009de0]"
                }`}
              >
                {cat.name} ({count})
              </Link>
            );
          })}
        </div>

        {courses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                categoryLabel={course.category_id ? (categoryById[course.category_id]?.name ?? "Course") : "Course"}
                progress={progressMap[course.id] || null}
                required={requiredCourseIds.has(course.id)}
              />
            ))}
          </div>
        ) : (
          <div className="p-16 text-center bg-zinc-50 border border-zinc-200 rounded-sm">
            <p className="text-zinc-500 font-bold uppercase tracking-wide">No published courses available yet.</p>
            <p className="text-sm text-zinc-400 mt-1">Check back soon — training packages are being prepared.</p>
          </div>
        )}
      </div>
    </div>
  );
}
