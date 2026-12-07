import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getUserCourseProgress, upsertUserCourseProgress } from "@/lib/supabase-db";

/**
 * GET /api/scorm/progress?courseId=...
 *
 * Retrieves the current learner's saved SCORM progress (status, score, bookmark location, suspend_data, cmi_data).
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");

  if (!courseId) {
    return NextResponse.json({ error: "courseId parameter is required." }, { status: 400 });
  }

  const progress = await getUserCourseProgress(user.id, courseId);
  return NextResponse.json({ progress: progress || null });
}

/**
 * POST /api/scorm/progress
 *
 * Updates or creates the learner's SCORM progress, bookmark location, and suspend_data.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { courseId, courseVersionId, status, score, scormLocation, suspendData, cmiData } = body;

    if (!courseId) {
      return NextResponse.json({ error: "courseId is required." }, { status: 400 });
    }

    const savedProgress = await upsertUserCourseProgress({
      userId: user.id,
      courseId,
      courseVersionId,
      status: status || "In Progress",
      score,
      scormLocation,
      suspendData,
      cmiData,
    });

    return NextResponse.json({ success: true, progress: savedProgress });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Failed to save SCORM progress.";
    console.error("[SCORM Progress Route Error]:", error);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
