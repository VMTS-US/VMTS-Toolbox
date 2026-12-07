import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourseById } from "@/lib/supabase-db";
import { getRequirementTargetOptionsAction } from "../../actions";
import VisibilityManager from "./VisibilityManager";

export const revalidate = 0;

export default async function CourseVisibilityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [course, options] = await Promise.all([
    getCourseById(id),
    getRequirementTargetOptionsAction(),
  ]);

  if (!course) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/courses" className="text-xs font-bold uppercase tracking-widest text-zinc-500 hover:text-[#009de0]">&larr; Back to Course Manager</Link>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-[#00385a] uppercase">Course Visibility Restrictions</h1>
        <p className="mt-1 text-sm font-medium text-zinc-500">{course.title}</p>
      </div>
      {options.success ? (
        <VisibilityManager courseId={course.id} departments={options.departments || []} jobTitles={options.jobTitles || []} />
      ) : (
        <p className="rounded-sm border border-red-200 bg-red-50 p-5 text-sm text-red-700">Unable to load visibility choices: {options.error}</p>
      )}
    </div>
  );
}
