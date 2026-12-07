import { createClient } from "@/utils/supabase/server";
import {
  type Category,
  type Course,
  type CourseVersion,
  type UserCourseProgress,
  type Profile,
  type CourseRequirementRule,
  type CourseVisibilityRule,
  slugify,
  formatDuration,
} from "@/lib/lms-types";

export type { Category, Course, CourseVersion, UserCourseProgress, Profile, CourseRequirementRule, CourseVisibilityRule };
export { slugify, formatDuration };
export { getScormLaunchUrl } from "@/lib/scorm/storage";

export async function getUserProfile(userId: string): Promise<Profile | null> {
  if (!userId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .or(`auth_user_id.eq.${userId},id.eq.${userId}`)
    .maybeSingle();

  if (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }

  return data as Profile | null;
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching categories from Supabase:", error);
    return [];
  }

  return (data || []).map((cat) => ({
    ...cat,
    slug: slugify(cat.name || cat.id),
  }));
}

export async function getCategoryByIdOrSlug(idOrSlug: string): Promise<Category | null> {
  const categories = await getCategories();
  return (
    categories.find(
      (c) => c.id === idOrSlug || c.slug === idOrSlug || c.name.toLowerCase() === idOrSlug.toLowerCase()
    ) || null
  );
}

export async function getCourses(options?: {
  publishedOnly?: boolean;
  featuredOnly?: boolean;
  categoryId?: string;
  userId?: string;
}): Promise<Course[]> {
  const supabase = await createClient();
  let query = supabase.from("courses").select("*, categories(*)");

  if (options?.publishedOnly !== false) {
    query = query.in("status", ["Published", "published"]);
  }

  if (options?.featuredOnly) {
    query = query.eq("featured", true);
  }

  if (options?.categoryId) {
    query = query.eq("category_id", options.categoryId);
  }

  query = query.order("created_at", { ascending: false });

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching courses from Supabase:", error);
    return [];
  }

  let filteredData = data || [];

  if (options?.userId) {
    const visibility = await getUserVisibleCourseIds(options.userId);
    if (visibility.restricted) {
      filteredData = filteredData.filter(course => {
        // If course has visibility rules, check if user is allowed
        if (visibility.coursesWithRules.has(course.id)) {
          return visibility.visibleIds.has(course.id);
        }
        // If no rules, it's visible to everyone
        return true;
      });
    }
  }

  return filteredData.map((item) => {
    const { categories: catData, ...courseData } = item;
    const category = catData
      ? {
          ...catData,
          slug: slugify(catData.name || catData.id),
        }
      : null;

    return {
      ...courseData,
      category,
    };
  });
}

export async function getFeaturedCourses(userId?: string): Promise<Course[]> {
  return getCourses({ publishedOnly: true, featuredOnly: true, userId });
}

export async function getCoursesByCategoryId(categoryId: string, userId?: string): Promise<Course[]> {
  return getCourses({ publishedOnly: true, categoryId, userId });
}

export async function getCourseById(idOrSlug: string, userId?: string): Promise<Course | null> {
  const supabase = await createClient();
  
  // Try direct UUID query first
  const { data, error } = await supabase
    .from("courses")
    .select("*, categories(*)")
    .eq("id", idOrSlug)
    .maybeSingle();

  let foundCourse = null;

  if (!error && data) {
    const { categories: catData, ...courseData } = data;
    const category = catData
      ? {
          ...catData,
          slug: slugify(catData.name || catData.id),
        }
      : null;

    foundCourse = {
      ...courseData,
      category,
    };
  }

  // Fallback: match by title slug
  if (!foundCourse) {
    const allCourses = await getCourses({ publishedOnly: false, userId });
    foundCourse = allCourses.find((c) => c.id === idOrSlug || slugify(c.title) === idOrSlug) || null;
  }

  // If found a course via ID query, we still need to verify if the user is allowed to see it.
  if (foundCourse && userId) {
    const visibility = await getUserVisibleCourseIds(userId);
    if (visibility.restricted && visibility.coursesWithRules.has(foundCourse.id)) {
      if (!visibility.visibleIds.has(foundCourse.id)) {
        return null;
      }
    }
  }

  return foundCourse;
}

export async function getCurrentCourseVersion(courseId: string): Promise<CourseVersion | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_versions")
    .select("*")
    .eq("course_id", courseId)
    .eq("is_current", true)
    .maybeSingle();

  if (error || !data) return null;
  return {
    ...data,
    version: data.version ?? data.version_number,
  };
}

export async function getCourseVersions(): Promise<CourseVersion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_versions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching course versions from Supabase:", error);
    return [];
  }

  return (data || []).map((version) => ({
    ...version,
    version: version.version ?? version.version_number,
  }));
}

export async function getCourseVersionsByCourseId(courseId: string): Promise<CourseVersion[]> {
  const versions = await getCourseVersions();
  return versions.filter((version) => version.course_id === courseId);
}

export async function getUserCourseProgress(
  userId: string,
  courseId: string
) {
  if (!userId || !courseId) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_course_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    console.error("Error fetching user course progress:", error);
    return null;
  }

  return data;
}

export async function getUserProgressMap(userId: string): Promise<Record<string, UserCourseProgress>> {
  if (!userId) return {};

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_course_progress")
    .select("*")
    .eq("user_id", userId);

  if (error) {
    console.error("Error fetching user progress map:", error);
    return {};
  }

  const map: Record<string, UserCourseProgress> = {};
  for (const item of (data || []) as UserCourseProgress[]) {
    map[item.course_id] = item;
  }
  return map;
}

function normalizeRequirementValue(value?: string | null): string {
  return (value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export async function getUserRequiredCourseIds(userId: string): Promise<Set<string>> {
  if (!userId) return new Set();

  const supabase = await createClient();
  const profile = await getUserProfile(userId);
  if (!profile) return new Set();

  const { data, error } = await supabase
    .from("course_requirement_rules")
    .select("id, course_id, target_type, target_value, active")
    .eq("active", true);

  if (error) {
    // The feature remains optional until its additive migration is applied.
    if (error.code !== "42P01" && error.code !== "PGRST205") {
      console.error("Error fetching course requirement rules:", error);
    }
    return new Set();
  }

  const department = normalizeRequirementValue(profile.department);
  const jobTitle = normalizeRequirementValue(profile.job_title);
  const requiredCourseIds = new Set<string>();

  for (const rule of (data || []) as CourseRequirementRule[]) {
    const target = normalizeRequirementValue(rule.target_value);
    const matches =
      rule.target_type === "everyone" ||
      (rule.target_type === "department" && target === department) ||
      (rule.target_type === "job_title" && target === jobTitle);

    if (matches) requiredCourseIds.add(rule.course_id);
  }

  return requiredCourseIds;
}

export async function getUserVisibleCourseIds(userId: string): Promise<{ restricted: boolean; visibleIds: Set<string>; coursesWithRules: Set<string> }> {
  const emptyResult = { restricted: false, visibleIds: new Set<string>(), coursesWithRules: new Set<string>() };
  if (!userId) return emptyResult;

  const profile = await getUserProfile(userId);
  if (!profile) return emptyResult;

  if (profile.role === "admin") {
    return emptyResult;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_visibility_rules")
    .select("course_id, target_type, target_value")
    .eq("active", true);

  if (error) {
    if (error.code !== "42P01" && error.code !== "PGRST205") {
      console.error("Error fetching course visibility rules:", error);
    }
    return emptyResult;
  }

  if (!data || data.length === 0) {
    return emptyResult;
  }

  const department = normalizeRequirementValue(profile.department);
  const jobTitle = normalizeRequirementValue(profile.job_title);
  const email = normalizeRequirementValue(profile.email);

  const coursesWithRules = new Set<string>();
  const userAllowedCourses = new Set<string>();

  for (const rule of data) {
    coursesWithRules.add(rule.course_id);
    const target = normalizeRequirementValue(rule.target_value);
    
    const matches = 
      (rule.target_type === "department" && target === department) ||
      (rule.target_type === "job_title" && target === jobTitle) ||
      (rule.target_type === "user" && target === email);

    if (matches) {
      userAllowedCourses.add(rule.course_id);
    }
  }

  if (coursesWithRules.size === 0) {
    return emptyResult;
  }

  return { restricted: true, visibleIds: userAllowedCourses, coursesWithRules };
}

export async function upsertUserCourseProgress(params: {
  userId: string;
  courseId: string;
  courseVersionId?: string | null;
  status: string;
  score?: number | null;
  scormLocation?: string | null;
  suspendData?: string | null;
  cmiData?: Record<string, string> | null;
}) {
  const supabase = await createClient();

  const payload: Record<string, unknown> = {
    user_id: params.userId,
    course_id: params.courseId,
    status: params.status,
    updated_at: new Date().toISOString(),
  };

  if (params.courseVersionId !== undefined) {
    payload.course_version_id = params.courseVersionId;
  }

  if (params.score !== undefined) {
    payload.score = params.score;
  }

  if (params.scormLocation !== undefined) {
    payload.scorm_location = params.scormLocation;
  }

  if (params.suspendData !== undefined) {
    payload.suspend_data = params.suspendData;
  }

  if (params.cmiData !== undefined) {
    payload.cmi_data = params.cmiData;
  }

  // 1. Check if a record already exists for this user_id and course_id
  const { data: existing, error: selectError } = await supabase
    .from("user_course_progress")
    .select("id")
    .eq("user_id", params.userId)
    .eq("course_id", params.courseId)
    .maybeSingle();

  if (selectError) {
    console.error("Error checking existing progress:", selectError);
    throw selectError;
  }

  let data = null;
  let error = null;

  if (existing) {
    // 2. Perform UPDATE using primary key ID
    const res = await supabase
      .from("user_course_progress")
      .update(payload)
      .eq("id", existing.id)
      .select("*")
      .single();

    data = res.data;
    error = res.error;

    if (error && (error.code === "PGRST204" || error.message.includes("schema cache") || error.message.includes("column"))) {
      console.warn("[upsertUserCourseProgress] Missing SCORM columns in schema cache. Falling back to basic progress UPDATE.");
      const fallbackPayload = {
        user_id: payload.user_id,
        course_id: payload.course_id,
        status: payload.status,
        score: payload.score,
        course_version_id: payload.course_version_id,
        updated_at: payload.updated_at,
      };
      const fallbackRes = await supabase
        .from("user_course_progress")
        .update(fallbackPayload)
        .eq("id", existing.id)
        .select("*")
        .single();
      
      data = fallbackRes.data;
      error = fallbackRes.error;
    }
  } else {
    // 3. Perform INSERT
    const res = await supabase
      .from("user_course_progress")
      .insert(payload)
      .select("*")
      .single();

    data = res.data;
    error = res.error;

    if (error && (error.code === "PGRST204" || error.message.includes("schema cache") || error.message.includes("column"))) {
      console.warn("[upsertUserCourseProgress] Missing SCORM columns in schema cache. Falling back to basic progress INSERT.");
      const fallbackPayload = {
        user_id: payload.user_id,
        course_id: payload.course_id,
        status: payload.status,
        score: payload.score,
        course_version_id: payload.course_version_id,
        updated_at: payload.updated_at,
      };
      const fallbackRes = await supabase
        .from("user_course_progress")
        .insert(fallbackPayload)
        .select("*")
        .single();
      
      data = fallbackRes.data;
      error = fallbackRes.error;
    }
  }

  if (error) {
    console.error("Error upserting user course progress:", error);
    throw error;
  }

  return data;
}
