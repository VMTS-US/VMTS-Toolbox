import { getCourseById, getCurrentCourseVersion, getUserCourseProgress, getScormLaunchUrl } from "@/lib/supabase-db";
import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import ScormPlayerContainer from "@/components/player/ScormPlayerContainer";
import VideoPlayerContainer from "@/components/player/VideoPlayerContainer";
import PdfPlayerContainer from "@/components/player/PdfPlayerContainer";

export default async function CoursePlayPage(props: { params: Promise<{ courseSlug: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/courses/${params.courseSlug}/play`);
  }

  const course = await getCourseById(params.courseSlug);
  const normalizedStatus = (course?.status ?? "").toLowerCase();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();
  const isAdmin = profile?.role === "admin";

  if (!course || (normalizedStatus !== "published" && !isAdmin)) {
    notFound();
  }

  const currentVersion = await getCurrentCourseVersion(course.id);
  if (!currentVersion) {
    notFound();
  }

  const initialProgress = await getUserCourseProgress(user.id, course.id);
  const launchUrl = getScormLaunchUrl(currentVersion);

  const isVideoCourse =
    (currentVersion.scorm_version ?? "").toLowerCase().includes("video") ||
    /\.(mp4|webm|mov|m4v|mkv)$/i.test(currentVersion.launch_file ?? "") ||
    /\.(mp4|webm|mov|m4v|mkv)$/i.test(currentVersion.scorm_file_path ?? "");

  const isPdfCourse =
    (currentVersion.scorm_version ?? "").toLowerCase().includes("pdf") ||
    /\.pdf$/i.test(currentVersion.launch_file ?? "") ||
    /\.pdf$/i.test(currentVersion.scorm_file_path ?? "");

  if (isVideoCourse) {
    return (
      <VideoPlayerContainer
        courseId={course.id}
        courseTitle={course.title}
        courseSlug={params.courseSlug}
        launchUrl={launchUrl}
        currentVersion={currentVersion}
        initialProgress={initialProgress}
      />
    );
  }

  if (isPdfCourse) {
    return (
      <PdfPlayerContainer
        courseId={course.id}
        courseTitle={course.title}
        courseSlug={params.courseSlug}
        launchUrl={launchUrl}
        currentVersion={currentVersion}
        initialProgress={initialProgress}
      />
    );
  }

  return (
    <ScormPlayerContainer
      courseId={course.id}
      courseTitle={course.title}
      courseSlug={params.courseSlug}
      launchUrl={launchUrl}
      currentVersion={currentVersion}
      initialProgress={initialProgress}
    />
  );
}
