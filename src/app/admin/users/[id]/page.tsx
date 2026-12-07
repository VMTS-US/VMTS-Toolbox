import Link from "next/link";
import { notFound } from "next/navigation";
import { getTraineeDetailAction } from "../actions";

function formatDate(value?: string | null) {
  if (!value) return "Never";

  const date = new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Phoenix",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getTraineeDetailAction(id);

  if (!detail) {
    notFound();
  }

  const { profile, summary, courses, requiredCourses } = detail;
  const displayName = profile.full_name || [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Employee";

  const statusClass =
    profile.employment_status === "Disabled" || profile.account_status === "Disabled"
      ? "bg-rose-50 text-rose-700 border border-rose-100"
      : profile.account_status === "Invited"
        ? "bg-amber-50 text-amber-700 border border-amber-100"
        : "bg-emerald-50 text-emerald-700 border border-emerald-100";

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 hover:text-[#009de0] transition-colors mb-4"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to Trainees
        </Link>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0] bg-[#009de0]/10 px-2 py-0.5 rounded">
                Employee Record
              </span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${statusClass}`}>
                {profile.account_status || profile.employment_status || "Active"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-zinc-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-700">
                {profile.role || "employee"}
              </span>
              {profile.department && (
                <span className="rounded-lg bg-zinc-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-700">
                  {profile.department}
                </span>
              )}
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-black tracking-tight text-[#00385a] uppercase">{displayName}</h1>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              <div className="flex items-center gap-1.5 rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 shrink-0">
                  <path d="M4 4h16v16H4z" />
                  <path d="M22 6l-10 7L2 6" />
                </svg>
                <span className="break-all">{profile.email}</span>
              </div>

              {profile.job_title && (
                <div className="flex items-center gap-1.5 rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 shrink-0">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>{profile.job_title}</span>
                </div>
              )}

              {profile.location && (
                <div className="flex items-center gap-1.5 rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 shrink-0">
                    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{profile.location}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 rounded-lg bg-zinc-50 border border-zinc-200 px-2.5 py-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 shrink-0">
                  <path d="M12 22a7 7 0 0 0 7-7c0-5-7-11-7-11S5 10 5 15a7 7 0 0 0 7 7z" />
                  <circle cx="12" cy="15" r="2.5" />
                </svg>
                <span>Last sign-in: {formatDate(profile.last_active_at)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Courses Started</p>
          <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.totalStarted}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">In Progress</p>
          <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.inProgress}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Completed</p>
          <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.completed}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">Completion Rate</p>
          <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.completionRate}%</p>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
        <h2 className="text-sm font-black uppercase tracking-wider text-[#00385a]">Required Course Compliance</h2>
        
        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-[10px] uppercase tracking-widest text-emerald-600 font-black">Completed</p>
            <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.requiredCompleted}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#009de0] font-black">In Progress</p>
            <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.requiredInProgress}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-[10px] uppercase tracking-widest text-rose-600 font-black">Missing</p>
            <p className="mt-2 text-2xl font-black text-[#00385a]">{summary.requiredMissing}</p>
          </div>
        </div>

        {/* Assigned Required Courses List */}
        <div className="pt-2 border-t border-zinc-100">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-3">Assigned Required Courses</p>
          {requiredCourses.length === 0 ? (
            <p className="text-sm text-zinc-500">No required courses are currently assigned to this learner.</p>
          ) : (
            <div className="space-y-2.5">
              {requiredCourses.map((course) => (
                <div key={course.course_id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-zinc-800">{course.course_title}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                      course.status === "Completed"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        : course.status === "In Progress"
                          ? "bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20"
                          : "bg-rose-50 text-rose-700 border border-rose-100"
                    }`}>
                      {course.status === "In Progress" && course.score !== null && course.score !== undefined
                        ? `In Progress • ${course.score}%`
                        : course.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-black uppercase tracking-wider text-[#00385a]">Course Activity</h2>
        {courses.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">This learner has not started any courses yet.</p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Course</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status &amp; Progress</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Required</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Started</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {courses.map((course) => (
                  <tr key={course.course_id} className="hover:bg-zinc-50/30 transition-colors">
                    <td className="py-3 pr-4 text-sm font-bold text-zinc-800">{course.course_title}</td>
                    <td className="py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        course.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : course.status === "In Progress"
                            ? "bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20"
                            : "bg-zinc-100 text-zinc-500 border border-zinc-200"
                      }`}>
                        {course.status === "In Progress" && course.score !== null && course.score !== undefined
                          ? `In Progress • ${course.score}%`
                          : course.status}
                      </span>
                    </td>
                    <td className="py-3 text-xs font-bold text-zinc-700">
                      {course.required ? "Yes" : "No"}
                    </td>
                    <td className="py-3 text-xs text-zinc-500 font-medium">{formatDate(course.started_at)}</td>
                    <td className="py-3 text-xs text-zinc-500 font-medium">{formatDate(course.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
