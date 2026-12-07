import { createClient } from "@/utils/supabase/server";
import { getUserProfile, getUserProgressMap, getCourses } from "@/lib/supabase-db";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const resolvedSearchParams = await searchParams;
  const message = resolvedSearchParams.message as string | undefined;
  const error = resolvedSearchParams.error as string | undefined;

  const [profile, progressMap, allCourses] = await Promise.all([
    getUserProfile(user.id),
    getUserProgressMap(user.id),
    getCourses({ publishedOnly: false, userId: user.id }),
  ]);

  const courseMap = new Map(allCourses.map((c) => [c.id, c]));

  const progressList = Object.values(progressMap).map((p) => ({
    ...p,
    course: courseMap.get(p.course_id) || null,
  }));

  const totalStarted = progressList.length;
  const totalCompleted = progressList.filter((p) => p.status === "Completed").length;
  const totalInProgress = progressList.filter((p) => p.status === "In Progress").length;

  const displayName =
    profile?.full_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user.user_metadata?.full_name ||
    user.email ||
    "Team Member";

  const initials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const formatDate = (isoStr?: string | null) => {
    if (!isoStr) return "Recent";
    const date = new Date(isoStr);
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "In Progress":
        return "bg-[#009de0]/10 text-[#009de0] border-[#009de0]/20";
      default:
        return "bg-zinc-100 text-zinc-600 border-zinc-200";
    }
  };

  return (
    <div className="flex-1 bg-gradient-to-b from-[#f4f7f9] to-[#fafafa] py-10">
      <div className="container mx-auto max-w-4xl px-4 sm:px-6 space-y-6">
        
        {/* Profile Header Card */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#009de0] via-[#00385a] to-[#009de0]" />
          
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-[#009de0] to-[#00385a] text-white flex items-center justify-center font-black text-2xl tracking-wider shadow-md shrink-0 border-2 border-white">
            {initials}
          </div>
          
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
              <h1 className="text-2xl font-black text-[#00385a] tracking-tight">
                {displayName}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20">
                {profile?.role === "admin" ? "LMS Admin" : "Employee"}
              </span>
            </div>

            <p className="text-xs font-bold text-zinc-700">
              {profile?.job_title || "Team Member"}{profile?.department ? ` • ${profile.department}` : ""}
            </p>

            <div className="flex items-center justify-center sm:justify-start gap-3 flex-wrap text-[11px] text-zinc-400 font-medium">
              <span>{profile?.email || user.email}</span>
              {profile?.location && <span>• {profile.location}</span>}
              {profile?.phone && <span>• {profile.phone}</span>}
            </div>
          </div>

          <Link
            href="/courses"
            className="h-9 px-4 bg-[#009de0] hover:bg-[#007bb5] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center shadow-sm shrink-0"
          >
            Course Catalog
          </Link>
        </div>

        {/* Feedback Banners */}
        {message && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-4 text-xs font-bold text-emerald-800">
            ✨ {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200/80 p-4 text-xs font-bold text-rose-800">
            ⚠️ {error}
          </div>
        )}

        {/* Learning Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white border border-zinc-200/80 p-4 rounded-2xl shadow-sm text-center">
            <span className="text-xl mb-1 block">📚</span>
            <p className="text-2xl font-black text-[#00385a]">{totalStarted}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">Enrolled Courses</p>
          </div>

          <div className="bg-white border border-zinc-200/80 p-4 rounded-2xl shadow-sm text-center">
            <span className="text-xl mb-1 block">🚀</span>
            <p className="text-2xl font-black text-[#009de0]">{totalInProgress}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">In Progress</p>
          </div>

          <div className="bg-white border border-zinc-200/80 p-4 rounded-2xl shadow-sm text-center">
            <span className="text-xl mb-1 block">🎉</span>
            <p className="text-2xl font-black text-emerald-600">{totalCompleted}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">Completed</p>
          </div>
        </div>

        {/* My Course Activity Section — Full Width */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-[#00385a]">
                My Course Progress
              </h2>
              <p className="text-[10px] text-zinc-400 font-medium mt-0.5">
                Track your ongoing learning and course completion status
              </p>
            </div>
          </div>

            {progressList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-100">
                      <th className="py-2.5 text-[10px] font-black uppercase tracking-widest text-zinc-400">Course</th>
                      <th className="py-2.5 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status</th>
                      <th className="py-2.5 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {progressList.map((item) => {
                      const courseTitle = item.course?.title || "Training Module";
                      const courseSlug = item.course?.id || item.course_id;
                      return (
                        <tr key={item.course_id} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="py-3.5 pr-3">
                            <p className="text-xs font-bold text-[#00385a] line-clamp-1">{courseTitle}</p>
                            <p className="text-[10px] text-zinc-400 font-medium">Last active {formatDate(item.updated_at)}</p>
                          </td>
                          <td className="py-3.5 pr-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${getStatusStyle(item.status)}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            <Link
                              href={`/courses/${courseSlug}`}
                              className="h-7 px-3 bg-[#009de0]/10 hover:bg-[#009de0] text-[#009de0] hover:text-white text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all inline-flex items-center justify-center shrink-0"
                            >
                              {item.status === "Completed" ? "Review" : "Continue"}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-10 text-center bg-zinc-50/50 rounded-xl border border-zinc-200/60">
                <span className="text-2xl block mb-1">🎓</span>
                <p className="text-xs font-bold text-zinc-600 uppercase tracking-wide">No Enrolled Courses Yet</p>
                <p className="text-[10px] text-zinc-400 mt-1 max-w-sm mx-auto">
                  Browse our learning catalog to get started on your training modules.
                </p>
                <Link
                  href="/courses"
                  className="mt-4 inline-flex h-8 px-4 bg-[#009de0] hover:bg-[#007bb5] text-white text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all items-center justify-center"
                >
                  Explore Courses &rarr;
                </Link>
              </div>
            )}
          </div>

      </div>
    </div>
  );
}

