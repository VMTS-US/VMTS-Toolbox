export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  auth_user_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  email: string;
  role: string;
  department?: string | null;
  job_title?: string | null;
  manager?: string | null;
  location?: string | null;
  phone?: string | null;
  employment_status?: string;
  account_status?: string;
  is_active?: boolean;
  last_synced_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Course {
  id: string;
  category_id?: string | null;
  title: string;
  description?: string | null;
  thumbnail_url?: string | null;
  estimated_duration?: number | null; // in minutes
  featured: boolean;
  status: "draft" | "published" | "archived" | string;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
  category?: Category | null;
}

export interface CourseVersion {
  id: string;
  course_id: string;
  version_number: string;
  scorm_version?: string | null;
  scorm_file_path?: string | null;
  r2_file_path?: string | null;
  launch_file?: string | null;
  launch_url?: string | null;
  is_current: boolean;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
  version?: string;
}

export interface UserCourseProgress {
  id?: string;
  user_id: string;
  course_id: string;
  course_version_id?: string | null;
  status: "In Progress" | "Completed" | "Failed" | string;
  score?: number | null;
  scorm_location?: string | null;
  suspend_data?: string | null;
  cmi_data?: Record<string, string> | null;
  created_at?: string;
  updated_at?: string;
}

export interface CourseRequirementRule {
  id: string;
  course_id: string;
  target_type: "department" | "job_title" | "everyone";
  target_value?: string | null;
  active: boolean;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CourseVisibilityRule {
  id: string;
  course_id: string;
  target_type: "department" | "job_title" | "user";
  target_value: string;
  active: boolean;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ScormProgressUpdate {
  status: "In Progress" | "Completed" | "Failed";
  score?: number | null;
  scorm_location?: string | null;
  suspend_data?: string | null;
  cmi_data?: Record<string, string> | null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDuration(minutes?: number | null): string {
  if (!minutes) return "Self-paced";
  if (minutes < 60) return `${minutes} Min`;
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  if (remainingMins === 0) return `${hours} Hr${hours > 1 ? "s" : ""}`;
  return `${hours} Hr ${remainingMins} Min`;
}

/**
 * Sort courses by required status and user progress:
 * 1. Uncompleted Required Courses (Highest Priority - Pinned to Top)
 * 2. In Progress Courses
 * 3. Not Started Optional Courses
 * 4. Completed Courses (Bottom)
 */
export function sortCoursesByProgress<T extends Course>(
  courses: T[],
  progressMap?: Record<string, UserCourseProgress | null | undefined>,
  requiredCourseIds?: Set<string> | null
): T[] {
  return [...courses].sort((a, b) => {
    const isRequiredA = requiredCourseIds?.has(a.id) ?? false;
    const isRequiredB = requiredCourseIds?.has(b.id) ?? false;

    const statusA = progressMap?.[a.id]?.status || "Not Started";
    const statusB = progressMap?.[b.id]?.status || "Not Started";

    const isCompletedA = statusA === "Completed";
    const isCompletedB = statusB === "Completed";

    // 1. Uncompleted Required Courses take top priority (Rank 1)
    const isUncompletedRequiredA = isRequiredA && !isCompletedA;
    const isUncompletedRequiredB = isRequiredB && !isCompletedB;

    if (isUncompletedRequiredA && !isUncompletedRequiredB) return -1;
    if (!isUncompletedRequiredA && isUncompletedRequiredB) return 1;

    // 2. Standard progress rank
    const priority = (status: string) => {
      if (status === "In Progress") return 1;
      if (status === "Completed") return 3;
      return 2; // Not Started
    };

    const diff = priority(statusA) - priority(statusB);
    if (diff !== 0) return diff;

    // 3. Secondary tie-breaker: Required optional courses before non-required
    if (isRequiredA && !isRequiredB) return -1;
    if (!isRequiredA && isRequiredB) return 1;

    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });
}
