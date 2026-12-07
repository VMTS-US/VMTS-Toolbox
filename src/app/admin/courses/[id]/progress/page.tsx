import { getCourseById } from "@/lib/supabase-db";
import { getCourseLearnerProgressAction } from "../../actions";
import CourseProgressViewer from "./CourseProgressViewer";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = 0; // Dynamic admin page

export default async function AdminCourseProgressPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  const course = await getCourseById(params.id);

  if (!course) {
    notFound();
  }

  const progressResult = await getCourseLearnerProgressAction(course.id);
  const initialRecords = progressResult.success ? progressResult.data || [] : [];

  return (
    <div className="space-y-8">
      {/* Back Link & Header */}
      <div>
        <Link
          href="/admin/courses"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 hover:text-[#009de0] transition-colors mb-4"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          Back to Course Manager
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0] bg-[#009de0]/10 px-2 py-0.5 rounded">
                Progress Report
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {course.category?.name || "General Training"}
              </span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-[#00385a] uppercase">{course.title}</h1>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mt-1">
              Track active employee completion status, progress, and activity timestamps
            </p>
          </div>
        </div>
      </div>

      {/* Progress Viewer Client Component */}
      <CourseProgressViewer initialRecords={initialRecords} courseTitle={course.title} />
    </div>
  );
}
