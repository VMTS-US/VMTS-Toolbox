import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getStorageProvider } from "@/lib/scorm/storage";

function normalizeVersionNumber(versionNumber: string | null | undefined): string {
  if (!versionNumber) {
    return "1.0";
  }

  const match = versionNumber.match(/(\d+)(?:\.(\d+))?/);
  if (!match) {
    return "1.0";
  }

  const major = Number.parseInt(match[1], 10);
  const minor = Number.parseInt(match[2] ?? "0", 10);
  return `${major}.${minor + 1}`;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { courseId, fileName, fileSize, contentType, metadata: clientMetadata } = body;

  if (typeof courseId !== "string" || !courseId) {
    return NextResponse.json({ error: "Course ID is required." }, { status: 400 });
  }

  if (typeof fileName !== "string" || !fileName) {
    return NextResponse.json({ error: "File name is required." }, { status: 400 });
  }

  const isVideoFile =
    /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(fileName) ||
    (contentType || "").startsWith("video/");

  const isPdfFile =
    /\.pdf$/i.test(fileName) ||
    contentType === "application/pdf";

  let metadata = {
    scormVersion: isVideoFile ? "Video (Native)" : isPdfFile ? "PDF Document" : "SCORM",
    launchFile: fileName,
  };

  if (!isVideoFile && !isPdfFile) {
    if (!clientMetadata || !clientMetadata.scormVersion || !clientMetadata.launchFile) {
      return NextResponse.json({ error: "SCORM metadata is required for ZIP packages." }, { status: 400 });
    }
    metadata = {
      scormVersion: clientMetadata.scormVersion,
      launchFile: clientMetadata.launchFile,
    };
  }

  const { data: existingVersions, error: versionsError } = await supabase
    .from("course_versions")
    .select("version_number")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (versionsError) {
    return NextResponse.json({ error: versionsError.message }, { status: 500 });
  }

  const nextVersionNumber = normalizeVersionNumber(existingVersions?.[0]?.version_number ?? null);

  const storageProvider = getStorageProvider();
  
  if (!storageProvider.createUploadSession) {
    return NextResponse.json({ error: "Active storage provider does not support direct uploads." }, { status: 501 });
  }

  const session = await storageProvider.createUploadSession({
    courseId,
    fileName,
    fileSize,
    contentType,
  });

  const storagePath = session.storagePath;
  const uploadUrl = session.uploadUrl;

  const { error: deactivateError } = await supabase
    .from("course_versions")
    .update({ is_current: false })
    .eq("course_id", courseId)
    .eq("is_current", true);

  if (deactivateError) {
    return NextResponse.json({ error: deactivateError.message }, { status: 500 });
  }

  let { data: insertedVersion, error: insertError } = await supabase
    .from("course_versions")
    .insert({
      course_id: courseId,
      version_number: nextVersionNumber,
      scorm_version: metadata.scormVersion,
      scorm_file_path: storagePath,
      launch_file: metadata.launchFile,
      is_current: true,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (insertError && (insertError.message.includes("course_versions_scorm") || insertError.code === "23514")) {
    console.warn("Retrying course_versions insert with fallback scorm_version '1.2' due to check constraint:", insertError.message);
    const fallbackRes = await supabase
      .from("course_versions")
      .insert({
        course_id: courseId,
        version_number: nextVersionNumber,
        scorm_version: "1.2",
        scorm_file_path: storagePath,
        launch_file: metadata.launchFile,
        is_current: true,
        created_by: user.id,
      })
      .select("*")
      .single();

    insertedVersion = fallbackRes.data;
    insertError = fallbackRes.error;
  }

  if (insertError || !insertedVersion) {
    return NextResponse.json({ error: insertError?.message ?? "Unable to create course version." }, { status: 500 });
  }

  await supabase
    .from("courses")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", courseId);

  const createdVersion = {
    ...insertedVersion,
    version: insertedVersion.version ?? insertedVersion.version_number,
  };

  return NextResponse.json({
    version: createdVersion,
    metadata,
    uploadUrl,
  });
}