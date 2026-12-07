import HeroSection from "@/components/home/HeroSection";
import CourseCard from "@/components/ui/CourseCard";
import CategoryIcon from "@/components/ui/CategoryIcon";
import { getFeaturedCourses, getCategories, getCourses, getUserProgressMap, getUserRequiredCourseIds } from "@/lib/supabase-db";
import { getHeroContent } from "@/lib/hero-cms-server";
import { type UserCourseProgress } from "@/lib/lms-types";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [fetchedFeatured, categories, progressMap, requiredCourseIds, heroContent] = await Promise.all([
    getFeaturedCourses(user?.id),
    getCategories(),
    user ? getUserProgressMap(user.id) : Promise.resolve<Record<string, UserCourseProgress>>({}),
    user ? getUserRequiredCourseIds(user.id) : Promise.resolve(new Set<string>()),
    getHeroContent(),
  ]);

  let featuredCourses = fetchedFeatured;

  if (featuredCourses.length === 0) {
    const allCourses = await getCourses({ publishedOnly: true, userId: user?.id });
    featuredCourses = allCourses.slice(0, 3);
  }

  // Summary counts for logged-in learner
  const progressList = Object.values(progressMap || {});
  const completedCount = progressList.filter((p) => p?.status === "Completed").length;
  const inProgressCount = progressList.filter((p) => p?.status === "In Progress").length;

  return (
    <div className="flex flex-col flex-1 w-full bg-[#fafafa]">
      <HeroSection content={heroContent} />

      {/* ── My Training Activity Summary Bar (Logged-in Learners) ── */}
      {user && (inProgressCount > 0 || completedCount > 0) && (
        <section className="bg-[#00385a] text-white py-4 border-b border-[#009de0]">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold uppercase tracking-wider">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-2 text-zinc-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Completed: <span className="text-white font-black text-sm">{completedCount}</span>
              </span>
              <span className="flex items-center gap-2 text-zinc-300">
                <span className="h-2 w-2 rounded-full bg-[#009de0]" />
                In Progress: <span className="text-white font-black text-sm">{inProgressCount}</span>
              </span>
            </div>

            <Link
              href="/courses"
              className="text-[#009de0] hover:text-white transition-colors inline-flex items-center gap-1 text-[11px]"
            >
              Resume Training &rarr;
            </Link>
          </div>
        </section>
      )}

      {/* ── Featured Courses ── */}
      <section className="py-12 border-b border-zinc-200">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#009de0]/10 text-[#009de0]">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-[#00385a]">Featured Courses</h2>
                <p className="text-xs text-zinc-500 font-medium">Highlighted training for VMTS employees</p>
              </div>
            </div>
            <Link
              href="/courses"
              className="text-xs font-bold uppercase tracking-widest text-[#009de0] hover:text-[#007bb5] inline-flex items-center gap-1 transition-colors"
            >
              View All
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </Link>
          </div>
          
          {featuredCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredCourses.slice(0, 3).map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  progress={progressMap[course.id] || null}
                  required={requiredCourseIds.has(course.id)}
                />
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-white border border-zinc-200 rounded-sm">
              <p className="text-zinc-500 font-medium text-sm">No courses currently published.</p>
            </div>
          )}
        </div>
      </section>

      {/* ── Browse by Category ── */}
      <section className="py-12">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#00385a]/10 text-[#00385a]">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-[#00385a]">Browse by Category</h2>
              <p className="text-xs text-zinc-500 font-medium">Find training by topic area</p>
            </div>
          </div>
          {categories.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="group flex flex-col items-center justify-center gap-2 rounded-sm border-2 border-zinc-200 bg-white p-4 text-center transition-all hover:border-[#009de0] hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#009de0]/10 text-[#009de0] group-hover:bg-[#009de0] group-hover:text-white transition-all">
                    <CategoryIcon name={cat.icon} className="w-[18px] h-[18px]" />
                  </div>
                  <span className="text-xs font-bold text-[#00385a] group-hover:text-[#009de0] transition-colors leading-tight">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-white border border-zinc-200 rounded-sm">
              <p className="text-zinc-500 font-medium text-sm">No training categories available yet.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
