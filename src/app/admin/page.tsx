import Link from "next/link";
import { createAdminClient } from "@/utils/supabase/admin";

export const revalidate = 0; // Dynamic admin dashboard overview

export interface RecentActivityRecord {
  id: string;
  user_id: string;
  course_id: string;
  employeeName: string;
  courseTitle: string;
  status: string;
  score: number | null;
  updated_at: string;
}

export interface AdminDashboardOverview {
  catalog: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    archivedCourses: number;
  };
  activity: {
    distinctLearners: number;
    totalCompletions: number;
    totalInProgress: number;
    completionRate: number | null;
  };
  workforce: {
    totalUsers: number;
    activeAccess: number;
    invitedPending: number;
    disabledAccess: number;
  };
  recentActivity: RecentActivityRecord[];
}

async function getAdminDashboardOverview(): Promise<AdminDashboardOverview> {
  const supabase = createAdminClient();

  const [profilesRes, coursesRes, progressRes] = await Promise.all([
    supabase.from("profiles").select("*"),
    supabase.from("courses").select("*"),
    supabase.from("user_course_progress").select("*").order("updated_at", { ascending: false }),
  ]);

  if (profilesRes.error) {
    console.error("[AdminDashboardOverview] Error fetching profiles:", profilesRes.error);
  }
  if (coursesRes.error) {
    console.error("[AdminDashboardOverview] Error fetching courses:", coursesRes.error);
  }
  if (progressRes.error) {
    console.error("[AdminDashboardOverview] Error fetching progress:", progressRes.error);
  }

  const profilesList = profilesRes.data || [];
  
  const totalUsers = profilesList.length;
  const disabledAccess = profilesList.filter((p) => {
    const accStatus = (p.account_status || "").toLowerCase();
    const empStatus = (p.employment_status || "").toLowerCase();
    return accStatus === "disabled" || accStatus === "archived" || empStatus === "archived";
  }).length;
  const invitedPending = profilesList.filter((p) => {
    const accStatus = (p.account_status || "").toLowerCase();
    return accStatus === "invited";
  }).length;
  const activeAccess = totalUsers - disabledAccess - invitedPending;

  const coursesList = coursesRes.data || [];
  const totalCourses = coursesList.length;
  const publishedCourses = coursesList.filter(
    (c) => (c.status || "").toLowerCase() === "published"
  ).length;
  const draftCourses = coursesList.filter(
    (c) => (c.status || "").toLowerCase() === "draft"
  ).length;
  const archivedCourses = coursesList.filter(
    (c) => (c.status || "").toLowerCase() === "archived"
  ).length;

  const records = progressRes.data || [];
  const distinctLearners = new Set(records.map((r) => r.user_id)).size;
  const totalCompletions = records.filter(
    (r) => (r.status || "").toLowerCase() === "completed"
  ).length;
  const totalInProgress = records.filter(
    (r) => (r.status || "").toLowerCase() === "in progress"
  ).length;

  const totalStarted = records.length;
  const completionRate = totalStarted > 0
    ? Math.round((totalCompletions / totalStarted) * 100)
    : null;

  // Fetch details for top 6 recent progress records
  const recentRaw = records.slice(0, 6);
  const userIds = Array.from(new Set(recentRaw.map((r) => r.user_id)));
  const courseIds = Array.from(new Set(recentRaw.map((r) => r.course_id)));

  const [pRes, cRes] = await Promise.all([
    userIds.length > 0
      ? supabase.from("profiles").select("id, auth_user_id, full_name, first_name, last_name, email").or(`id.in.(${userIds.join(",")}),auth_user_id.in.(${userIds.join(",")})`)
      : Promise.resolve({ data: [] }),
    courseIds.length > 0
      ? supabase.from("courses").select("id, title").in("id", courseIds)
      : Promise.resolve({ data: [] }),
  ]);

  const profileMap = new Map();
  (pRes.data || []).forEach((p) => {
    if (p.id) profileMap.set(p.id, p);
    if (p.auth_user_id) profileMap.set(p.auth_user_id, p);
  });
  const courseMap = new Map((cRes.data || []).map((c) => [c.id, c.title]));

  const recentActivity: RecentActivityRecord[] = recentRaw.map((r) => {
    const p = profileMap.get(r.user_id);
    const empName = p?.full_name || [p?.first_name, p?.last_name].filter(Boolean).join(" ") || p?.email || "Employee";
    const courseTitle = courseMap.get(r.course_id) || "Course";
    return {
      id: r.id,
      user_id: p?.id || r.user_id,
      course_id: r.course_id,
      employeeName: empName,
      courseTitle,
      status: r.status || "In Progress",
      score: r.score !== null && r.score !== undefined ? Number(r.score) : null,
      updated_at: r.updated_at,
    };
  });

  return {
    catalog: { totalCourses, publishedCourses, draftCourses, archivedCourses },
    activity: { distinctLearners, totalCompletions, totalInProgress, completionRate },
    workforce: { totalUsers, activeAccess, invitedPending, disabledAccess },
    recentActivity,
  };
}

export default async function AdminDashboardPage() {
  const overview = await getAdminDashboardOverview();

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const formatDate = (isoStr?: string | null) => {
    if (!isoStr) return "Never";
    const date = new Date(isoStr);
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-[#00385a] uppercase">Admin Dashboard Overview</h1>
        <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mt-1">
          Real-time management of course catalog, SCORM progress, and employee learning
        </p>
      </div>

      {/* 1. Primary Focus: Course Catalog Overview */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00385a]/10 text-[#00385a]">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-black text-[#00385a] uppercase tracking-wider">Course Catalog Overview</h2>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Training repository & publication states</p>
            </div>
          </div>
          <Link href="/admin/courses" className="text-[10px] font-black uppercase tracking-wider text-[#009de0] hover:text-[#007bb5] font-bold">
            Manage Courses &amp; SCORM &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Total Courses</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.catalog.totalCourses}</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Published</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.catalog.publishedCourses}</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">Drafts</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.catalog.draftCourses}</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Archived</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.catalog.archivedCourses}</p>
          </div>
        </div>
      </div>

      {/* 2. Primary Focus: Training Activity & Completions */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#009de0]/10 text-[#009de0]">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-black text-[#00385a] uppercase tracking-wider">Training Activity &amp; Progress</h2>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">SCORM completions, active learners & completion metrics</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">Active Learners</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.activity.distinctLearners}</p>
            <p className="text-[9px] text-zinc-400 font-medium mt-1">Launched at least 1 course</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Total Completions</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.activity.totalCompletions}</p>
            <p className="text-[9px] text-zinc-400 font-medium mt-1">Finished SCORM modules</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">In Progress</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.activity.totalInProgress}</p>
            <p className="text-[9px] text-zinc-400 font-medium mt-1">Active saved bookmarks</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#00385a]">Completion Rate</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">
              {overview.activity.completionRate !== null ? `${overview.activity.completionRate}%` : <span className="text-sm text-zinc-400 font-medium">No data yet</span>}
            </p>
            <p className="text-[9px] text-zinc-400 font-medium mt-1">Of all started courses</p>
          </div>
        </div>
      </div>

      {/* 3. Recent Learner Activity */}
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00385a]/5 text-[#00385a]">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-black text-[#00385a] uppercase tracking-wider">Recent Learner Activity</h3>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Latest employee module launches & progress updates</p>
            </div>
          </div>
        </div>

        {overview.recentActivity.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Employee</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Course</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status &amp; Progress</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {overview.recentActivity.map((act) => (
                  <tr key={act.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="py-3.5 flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-full bg-[#009de0]/10 text-[#009de0] flex items-center justify-center font-black text-[10px] shrink-0 border border-[#009de0]/20">
                        {getInitials(act.employeeName)}
                      </div>
                      <Link
                        href={`/admin/users/${act.user_id}`}
                        className="text-xs font-black text-[#00385a] uppercase tracking-wider hover:text-[#009de0] transition-colors"
                      >
                        {act.employeeName}
                      </Link>
                    </td>
                    <td className="py-3.5 text-xs font-bold text-zinc-700">{act.courseTitle}</td>
                    <td className="py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        act.status === "Completed" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                        act.status === "Failed" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                        "bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20"
                      }`}>
                        {act.status === "In Progress" && act.score !== null && act.score !== undefined
                          ? `In Progress • ${act.score}%`
                          : act.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-xs text-zinc-500 font-medium text-right">
                      {formatDate(act.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center bg-zinc-50 border border-zinc-200 rounded-xl">
            <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">No learner activity recorded yet</p>
            <p className="text-[11px] text-zinc-400 mt-1">As employees start and complete courses, real-time activity updates will appear here.</p>
          </div>
        )}
      </div>

      {/* 4. Workforce & Access Summary */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#009de0]/10 text-[#009de0]">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-black text-[#00385a] uppercase tracking-wider">Workforce &amp; SSO Access</h2>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Microsoft 365 authenticated employees</p>
            </div>
          </div>
          <Link href="/admin/users" className="text-[10px] font-black uppercase tracking-wider text-[#009de0] hover:text-[#007bb5]">
            Manage Trainees &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Total Users</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.workforce.totalUsers}</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Active</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.workforce.activeAccess}</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">Invited</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.workforce.invitedPending}</p>
          </div>
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-rose-600">Disabled</p>
            <p className="text-2xl font-black text-[#00385a] mt-1">{overview.workforce.disabledAccess}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
