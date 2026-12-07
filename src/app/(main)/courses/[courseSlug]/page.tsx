import { getCourseById, getCurrentCourseVersion, getUserCourseProgress, getUserRequiredCourseIds, formatDuration } from "@/lib/supabase-db";
import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export default async function CoursePage(props: { params: Promise<{ courseSlug: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const course = await getCourseById(params.courseSlug, user?.id);
  const normalizedStatus = (course?.status ?? "").toLowerCase();

  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
      .maybeSingle();
    isAdmin = profile?.role === "admin";
  }

  if (!course || (normalizedStatus !== "published" && !isAdmin)) {
    notFound();
  }

  const currentVersion = await getCurrentCourseVersion(course.id);
  const formattedDuration = formatDuration(course.estimated_duration);

  // Fetch learner progress and required course status if logged in
  const [progress, requiredIds] = await Promise.all([
    user ? getUserCourseProgress(user.id, course.id) : Promise.resolve(null),
    user ? getUserRequiredCourseIds(user.id) : Promise.resolve(new Set<string>()),
  ]);

  const isRequired = requiredIds.has(course.id);
  const status = progress?.status || "Not Started";
  const isCompleted = status === "Completed";
  const isInProgress = status === "In Progress";

  const buttonText = isCompleted
    ? "Review Training"
    : isInProgress
      ? "Resume Training"
      : "Start Training";

  return (
    <div className="flex flex-col flex-1 w-full bg-[#fafafa]">

      {/* Course Hero */}
      <section className="bg-deep-navy text-white py-12 md:py-20 border-b-4 border-primary-blue">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          <Link href="/courses" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-white transition-colors mb-8">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Courses
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-center">

            <div className="lg:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                {course.category && (
                  <span className="inline-flex items-center px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-widest bg-primary-blue text-white">
                    {course.category.name}
                  </span>
                )}
                {isRequired && !isCompleted && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-widest bg-[#ef615b] text-white shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    Required Course
                  </span>
                )}
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-widest bg-emerald-500 text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Completed
                  </span>
                )}
                {isInProgress && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-widest bg-[#009de0] text-white border border-[#009de0]/80">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                    </svg>
                    In Progress
                  </span>
                )}
              </div>

              <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-6 leading-tight">{course.title}</h1>

              {course.description && (
                <p className="text-lg text-zinc-300 max-w-2xl mb-8 leading-relaxed">
                  {course.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-8 text-sm border-t border-white/10 pt-6">
                <div>
                  <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-1">Estimated Duration</p>
                  <p className="font-medium text-white">{formattedDuration}</p>
                </div>
                <div>
                  <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-1">Requirement Status</p>
                  <p className="font-bold text-white flex items-center gap-1.5">
                    {isRequired ? (
                      <span className="text-[#ef615b] inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#ef615b]" />
                        Required for your role
                      </span>
                    ) : (
                      <span className="text-zinc-300 inline-flex items-center gap-1 font-normal">
                        <span className="h-2 w-2 rounded-full bg-zinc-400" />
                        Optional
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-1">Your Status</p>
                  <p className={`font-bold uppercase text-xs tracking-wider ${isCompleted ? "text-emerald-400" : isInProgress ? "text-[#009de0]" : "text-zinc-300"}`}>
                    {status}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="rounded-sm overflow-hidden border-2 border-white/10 bg-[#002840] shadow-2xl aspect-video relative flex items-center justify-center">
                {course.thumbnail_url ? (
                  <Image src={course.thumbnail_url} alt={course.title} fill className="object-cover opacity-80" />
                ) : (
                  <div className="absolute inset-0 bg-[#00385a] flex flex-col items-center justify-center p-6 text-center">
                    <Image
                      src="/images/logo-mark.png"
                      alt="Van Marcke Seahorse"
                      width={64}
                      height={64}
                      className="h-16 w-16 object-contain opacity-90 mb-2"
                    />
                    <span className="text-xs font-black uppercase tracking-widest text-[#009de0]">
                      Van Marcke Learning
                    </span>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Learner Progress Details & Launcher Card */}
      <section className="py-12 md:py-20">
        <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-zinc-100 pb-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0] block mb-1">
                  Interactive Training Module
                </span>
                <h2 className="text-2xl font-black tracking-tight text-[#00385a]">
                  Course Module
                </h2>
                <p className="text-xs text-zinc-500 mt-1 max-w-xl leading-relaxed">
                  {isInProgress
                    ? "You have active progress in this module. Click below to pick up right where you left off."
                    : isCompleted
                      ? "You have completed this training module. You can review the course material anytime."
                      : "Launch this interactive training module to begin your lessons and track your progress."}
                </p>
              </div>

              {currentVersion ? (
                <Link
                  href={`/courses/${params.courseSlug}/play`}
                  className={`h-12 px-8 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer whitespace-nowrap ${isCompleted
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : isInProgress
                        ? "bg-[#009de0] hover:bg-[#007bb5] text-white"
                        : "bg-[#00385a] hover:bg-[#002840] text-white"
                    }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  {buttonText}
                </Link>
              ) : (
                <button
                  disabled
                  className="h-12 px-8 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  Content Preparing
                </button>
              )}
            </div>

            {/* Live Progress Summary Box for Learner */}
            {progress && (
              <div className="bg-zinc-50/80 border border-zinc-200/80 rounded-xl p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-4 font-bold text-[#00385a]">
                  <span className="flex items-center gap-2">
                    Current Progress:
                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] uppercase font-black tracking-wider ${isCompleted ? "bg-emerald-100 text-emerald-800" : isInProgress ? "bg-[#009de0]/10 text-[#009de0]" : "bg-zinc-200 text-zinc-700"
                      }`}>
                      {status}
                    </span>
                  </span>
                  {progress.score !== null && progress.score !== undefined && (
                    <span className="text-emerald-700 font-black">Score: {progress.score}%</span>
                  )}
                </div>

                {progress.updated_at && (
                  <p className="text-zinc-400 text-[10px]">
                    Last Attempted: {new Date(progress.updated_at).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {!currentVersion && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800">
                <p className="font-bold uppercase tracking-wide">Notice for Trainees</p>
                <p className="mt-0.5 text-amber-700">The training content for this course is being published by your administrator. It will be ready shortly.</p>
              </div>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}
