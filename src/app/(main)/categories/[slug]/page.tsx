import { getCategoryByIdOrSlug, getCoursesByCategoryId, getUserProgressMap, getUserRequiredCourseIds } from "@/lib/supabase-db";
import { type UserCourseProgress, sortCoursesByProgress } from "@/lib/lms-types";
import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import CourseCard from "@/components/ui/CourseCard";
import CategoryIcon from "@/components/ui/CategoryIcon";
import Link from "next/link";

export default async function CategoryPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const category = await getCategoryByIdOrSlug(params.slug);

  if (!category) {
    notFound();
  }

  const [rawCategoryCourses, progressMap, requiredCourseIds] = await Promise.all([
    getCoursesByCategoryId(category.id, user?.id),
    user ? getUserProgressMap(user.id) : Promise.resolve<Record<string, UserCourseProgress>>({}),
    user ? getUserRequiredCourseIds(user.id) : Promise.resolve(new Set<string>()),
  ]);

  const categoryCourses = sortCoursesByProgress(rawCategoryCourses, progressMap);

  return (
    <div className="flex flex-col flex-1 w-full py-12 md:py-20">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Back Link */}
        <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-widest text-zinc-500 hover:text-[#009de0] transition-colors mb-8">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          Back to All Courses
        </Link>

        {/* Category Header */}
        <div className="flex items-start gap-4 mb-12">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-[#009de0]/10 text-[#009de0]">
            <CategoryIcon name={category.icon} className="w-8 h-8 text-[#009de0]" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[#00385a] mb-3">{category.name}</h1>
            {category.description ? (
              <p className="text-lg text-zinc-600 max-w-3xl font-medium">{category.description}</p>
            ) : (
              <p className="text-lg text-zinc-600 max-w-3xl font-medium">Explore training courses within the {category.name} category.</p>
            )}
          </div>
        </div>

        {/* Course List */}
        <div className="mb-8 border-b border-zinc-200 pb-4">
          <h2 className="text-xl font-bold text-[#00385a]">{categoryCourses.length} Course{categoryCourses.length !== 1 ? "s" : ""} Available</h2>
        </div>

        {categoryCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {categoryCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                categoryLabel={category.name}
                progress={progressMap[course.id] || null}
                required={requiredCourseIds.has(course.id)}
              />
            ))}
          </div>
        ) : (
          <div className="p-12 text-center bg-zinc-50 border border-zinc-200 rounded-sm">
            <p className="text-zinc-500 font-bold uppercase tracking-wide">No published courses available in this category yet.</p>
          </div>
        )}

      </div>
    </div>
  );
}
