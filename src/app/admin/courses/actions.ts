'use server'

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";

interface CourseActionState {
  error?: string | null;
  courseId?: string | null;
  success?: boolean;
}

type CourseDbStatus = "draft" | "published" | "archived";

function normalizeStatus(value: string | null | undefined): CourseDbStatus {
  const raw = (value ?? "").trim().toLowerCase();
  if (raw === "published") {
    return "published";
  }

  if (raw === "archived") {
    return "archived";
  }

  return "draft";
}

function getField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseDuration(formValue: FormDataEntryValue | null): number | null {
  const rawValue = typeof formValue === "string" ? formValue.trim() : "";
  if (!rawValue) {
    return null;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : null;
}

async function verifyAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Authentication required.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    throw new Error("Admin access required.");
  }

  return { supabase, user };
}

export async function createCourseAction(prevState: CourseActionState, formData: FormData): Promise<CourseActionState> {
  let adminCtx: Awaited<ReturnType<typeof verifyAdmin>>;
  try {
    adminCtx = await verifyAdmin();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Admin access required." };
  }

  const { supabase, user } = adminCtx;

  const title = getField(formData, "title");
  const description = getField(formData, "description");
  const categoryId = getField(formData, "category_id");
  const thumbnailUrl = getField(formData, "thumbnail_url");
  const estimatedDuration = parseDuration(formData.get("estimated_duration"));
  const course_type = "optional";
  const featured = formData.get("featured") === "on" || formData.get("featured") === "true";
  const status: CourseDbStatus = "draft";

  if (!title) {
    return { error: "Course title is required." };
  }

  const { data: inserted, error } = await supabase.from("courses").insert({
    title,
    description: description || null,
    category_id: categoryId && categoryId !== "none" ? categoryId : null,
    thumbnail_url: thumbnailUrl || null,
    estimated_duration: estimatedDuration,
    course_type,
    featured,
    status,
    created_by: user.id,
  }).select("id").single();

  if (error) {
    console.error("Supabase insert course error:", error);
    return { error: error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");
  return { error: null, courseId: inserted.id, success: true };
}

export async function updateCourseAction(prevState: CourseActionState, formData: FormData): Promise<CourseActionState> {
  let adminCtx: Awaited<ReturnType<typeof verifyAdmin>>;
  try {
    adminCtx = await verifyAdmin();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Admin access required." };
  }

  const { supabase } = adminCtx;

  const courseId = formData.get("course_id") as string;
  if (!courseId) {
    return { error: "Course ID is required for update." };
  }

  const title = getField(formData, "title");
  const description = getField(formData, "description");
  const categoryId = getField(formData, "category_id");
  const thumbnailUrl = getField(formData, "thumbnail_url");
  const estimatedDuration = parseDuration(formData.get("estimated_duration"));
  const course_type = "optional";
  const featured = formData.get("featured") === "on" || formData.get("featured") === "true";
  const status = normalizeStatus(formData.get("status") as string | null);

  if (!title) {
    return { error: "Course title is required." };
  }

  const { error } = await supabase
    .from("courses")
    .update({
      title,
      description: description || null,
      category_id: categoryId && categoryId !== "none" ? categoryId : null,
      thumbnail_url: thumbnailUrl || null,
      estimated_duration: estimatedDuration,
      course_type,
      featured,
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", courseId);

  if (error) {
    console.error("Supabase update course error:", error);
    return { error: error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");
  return { error: null, success: true };
}

export async function toggleFeaturedAction(courseId: string, currentFeatured: boolean) {
  let adminCtx: Awaited<ReturnType<typeof verifyAdmin>>;
  try {
    adminCtx = await verifyAdmin();
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Admin access required." };
  }

  const { supabase } = adminCtx;

  const { error } = await supabase
    .from("courses")
    .update({ featured: !currentFeatured, updated_at: new Date().toISOString() })
    .eq("id", courseId);

  if (error) {
    console.error("Error toggling featured course state:", error);
    return { success: false, error: error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");
  return { success: true, featured: !currentFeatured };
}

export async function updateCourseStatusAction(
  courseId: string,
  nextStatusInput: string
) {
  let adminCtx: Awaited<ReturnType<typeof verifyAdmin>>;
  try {
    adminCtx = await verifyAdmin();
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Admin access required." };
  }

  const { supabase } = adminCtx;

  const nextStatus = normalizeStatus(nextStatusInput);

  // Publish guard: require at least one SCORM package (course version)
  if (nextStatus === "published") {
    const adminClient = createAdminClient();
    const { count, error: countErr } = await adminClient
      .from("course_versions")
      .select("id", { count: "exact", head: true })
      .eq("course_id", courseId);

    if (countErr) {
      console.error("Error checking course versions for publish guard:", countErr);
      return { success: false, error: "Unable to verify SCORM package status." };
    }

    if (!count || count === 0) {
      return { success: false, error: "Cannot publish — no SCORM package uploaded. Upload a SCORM package first." };
    }
  }

  const { error } = await supabase
    .from("courses")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", courseId);

  if (error) {
    console.error("Error updating course status:", error);
    return { success: false, error: error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true, status: nextStatus };
}

export async function deleteCourseAction(courseId: string) {
  let adminCtx: Awaited<ReturnType<typeof verifyAdmin>>;
  try {
    adminCtx = await verifyAdmin();
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Admin access required." };
  }

  const { supabase } = adminCtx;

  const { data: course, error: fetchError } = await supabase
    .from("courses")
    .select("status")
    .eq("id", courseId)
    .maybeSingle();

  if (fetchError) {
    console.error("Error fetching course for deletion:", fetchError);
    return { success: false, error: fetchError.message };
  }

  if (!course || normalizeStatus(course.status) !== "archived") {
    return { success: false, error: "Only archived courses can be deleted." };
  }

  const { error } = await supabase
    .from("courses")
    .delete()
    .eq("id", courseId);

  if (error) {
    console.error("Error deleting archived course:", error);
    return { success: false, error: error.message };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}

export interface CourseRequirementRuleRecord {
  id: string;
  course_id: string;
  target_type: "department" | "job_title" | "everyone";
  target_value: string | null;
  active: boolean;
}

async function getAdminProfileId(adminClient: ReturnType<typeof createAdminClient>, authUserId: string) {
  const { data } = await adminClient
    .from("profiles")
    .select("id")
    .or(`auth_user_id.eq.${authUserId},id.eq.${authUserId}`)
    .maybeSingle();
  return data?.id ?? null;
}

export async function getCourseRequirementRulesAction(courseId: string) {
  await verifyAdmin();
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("course_requirement_rules")
    .select("id, course_id, target_type, target_value, active")
    .eq("course_id", courseId)
    .order("active", { ascending: false })
    .order("target_type", { ascending: true });

  if (error) return { success: false, error: error.message, data: [] as CourseRequirementRuleRecord[] };
  return { success: true, data: (data || []) as CourseRequirementRuleRecord[] };
}

export async function getRequirementTargetOptionsAction() {
  await verifyAdmin();
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("profiles")
    .select("department, job_title")
    .eq("employment_status", "Active");

  if (error) return { success: false, error: error.message, departments: [], jobTitles: [] };

  const uniqueValues = (values: (string | null)[]) => Array.from(
    new Map(
      values
        .filter((value): value is string => Boolean(value?.trim()))
        .map((value) => [value.trim().toLowerCase(), value.trim()])
    ).values()
  ).sort((a, b) => a.localeCompare(b));

  return {
    success: true,
    departments: uniqueValues((data || []).map((profile) => profile.department)),
    jobTitles: uniqueValues((data || []).map((profile) => profile.job_title)),
  };
}

export async function createCourseRequirementRuleAction(
  courseId: string,
  targetType: CourseRequirementRuleRecord["target_type"],
  targetValue?: string | null
) {
  const { user } = await verifyAdmin();
  if (!["department", "job_title", "everyone"].includes(targetType)) {
    return { success: false, error: "Invalid requirement target." };
  }

  const normalizedValue = targetType === "everyone" ? null : targetValue?.trim() || null;
  if (targetType !== "everyone" && !normalizedValue) {
    return { success: false, error: "Choose a department or job title." };
  }

  const adminClient = createAdminClient();
  const profileId = await getAdminProfileId(adminClient, user.id);
  const { error } = await adminClient.from("course_requirement_rules").insert({
    course_id: courseId,
    target_type: targetType,
    target_value: normalizedValue,
    created_by: profileId,
  });

  if (error) {
    const message = error.code === "23505" ? "That active requirement already exists." : error.message;
    return { success: false, error: message };
  }

  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}

export async function setCourseRequirementRuleActiveAction(ruleId: string, active: boolean) {
  await verifyAdmin();
  const { error } = await createAdminClient()
    .from("course_requirement_rules")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", ruleId);

  if (error) return { success: false, error: error.message };
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}

export async function deleteCourseRequirementRuleAction(ruleId: string) {
  await verifyAdmin();
  const { error } = await createAdminClient()
    .from("course_requirement_rules")
    .delete()
    .eq("id", ruleId);

  if (error) return { success: false, error: error.message };
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}

export interface LearnerProgressRecord {
  id: string;
  userId: string;
  employeeName: string;
  employeeEmail: string;
  department: string | null;
  jobTitle: string | null;
  status: string;
  score: number | null;
  scormLocation: string | null;
  startedAt: string;
  updatedAt: string;
}

export async function getCourseLearnerProgressAction(courseId: string): Promise<{
  success: boolean;
  error?: string;
  data?: LearnerProgressRecord[];
}> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { success: false, error: "Admin access required." };
  }

  // Use admin client to bypass RLS and query all learner progress records across users
  const adminClient = createAdminClient();

  const { data: progressRecords, error: progressErr } = await adminClient
    .from("user_course_progress")
    .select("*")
    .eq("course_id", courseId)
    .order("updated_at", { ascending: false });

  if (progressErr) {
    console.error("Error fetching learner progress:", progressErr);
    return { success: false, error: progressErr.message };
  }

  if (!progressRecords || progressRecords.length === 0) {
    return { success: true, data: [] };
  }

  const userIds = Array.from(new Set(progressRecords.map((r) => r.user_id).filter(Boolean)));
  const { data: profilesData } = userIds.length > 0
    ? await adminClient
        .from("profiles")
        .select("id, auth_user_id, full_name, first_name, last_name, email, department, job_title")
        .or(`id.in.(${userIds.join(",")}),auth_user_id.in.(${userIds.join(",")})`)
    : { data: [] };

  const profileMap = new Map();
  (profilesData || []).forEach((p) => {
    if (p.id) profileMap.set(p.id, p);
    if (p.auth_user_id) profileMap.set(p.auth_user_id, p);
  });

  const formatted: LearnerProgressRecord[] = progressRecords.map((r) => {
    const p = r.user_id ? profileMap.get(r.user_id) : undefined;
    const name = p?.full_name || [p?.first_name, p?.last_name].filter(Boolean).join(" ") || "Employee";
    return {
      id: String(r.id),
      userId: p?.id || String(r.user_id),
      employeeName: name,
      employeeEmail: p?.email || "No email",
      department: p?.department || null,
      jobTitle: p?.job_title || null,
      status: String(r.status || "In Progress"),
      score: r.score !== undefined && r.score !== null ? Number(r.score) : null,
      scormLocation: r.scorm_location || null,
      startedAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });

  return { success: true, data: formatted };
}

export interface CourseVisibilityRuleRecord {
  id: string;
  course_id: string;
  target_type: "department" | "job_title" | "user";
  target_value: string;
  active: boolean;
}

export async function getCourseVisibilityRulesAction(courseId: string) {
  const { data, error } = await createAdminClient()
    .from("course_visibility_rules")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "42P01") return { success: true, data: [] }; // Table not created yet
    return { success: false, error: error.message };
  }
  return { success: true, data: data as CourseVisibilityRuleRecord[] };
}

export async function createCourseVisibilityRuleAction(
  courseId: string,
  targetType: "department" | "job_title" | "user",
  targetValue: string
) {
  await verifyAdmin();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await createAdminClient()
    .from("course_visibility_rules")
    .insert({
      course_id: courseId,
      target_type: targetType,
      target_value: targetValue.trim(),
      active: true,
      created_by: user?.id,
    });

  if (error) return { success: false, error: error.message };
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}

export async function setCourseVisibilityRuleActiveAction(ruleId: string, active: boolean) {
  await verifyAdmin();
  const { error } = await createAdminClient()
    .from("course_visibility_rules")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", ruleId);

  if (error) return { success: false, error: error.message };
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}

export async function deleteCourseVisibilityRuleAction(ruleId: string) {
  await verifyAdmin();
  const { error } = await createAdminClient()
    .from("course_visibility_rules")
    .delete()
    .eq("id", ruleId);

  if (error) return { success: false, error: error.message };
  revalidatePath("/courses");
  revalidatePath("/categories", "layout");
  revalidatePath("/");
  return { success: true };
}
