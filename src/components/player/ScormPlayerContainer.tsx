"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { CourseVersion, UserCourseProgress, ScormProgressUpdate } from "@/lib/lms-types";
import { initScormApiBridge } from "@/lib/scorm/api-bridge";

interface ScormPlayerContainerProps {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  launchUrl: string;
  currentVersion?: CourseVersion | null;
  initialProgress?: UserCourseProgress | null;
}

export default function ScormPlayerContainer({
  courseId,
  courseTitle,
  courseSlug,
  launchUrl,
  currentVersion,
  initialProgress,
}: ScormPlayerContainerProps) {
  const [progressState, setProgressState] = useState<ScormProgressUpdate>({
    status: (initialProgress?.status as "In Progress" | "Completed" | "Failed") || "In Progress",
    score: initialProgress?.score ?? null,
    scorm_location: initialProgress?.scorm_location ?? null,
    suspend_data: initialProgress?.suspend_data ?? null,
    cmi_data: initialProgress?.cmi_data ?? null,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || initializedRef.current) {
      return;
    }

    initScormApiBridge({
      courseId,
      courseVersionId: currentVersion?.id,
      initialStatus: (initialProgress?.status as "In Progress" | "Completed" | "Failed") || "In Progress",
      initialScore: initialProgress?.score,
      initialLocation: initialProgress?.scorm_location,
      initialSuspendData: initialProgress?.suspend_data,
      initialCmiData: initialProgress?.cmi_data,
      onStatusChange: (update) => {
        setProgressState(update);
      },
    });

    initializedRef.current = true;
  }, [courseId, currentVersion?.id, initialProgress?.cmi_data, initialProgress?.score, initialProgress?.scorm_location, initialProgress?.status, initialProgress?.suspend_data]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error("Error enabling fullscreen:", err);
      });
    } else {
      document.exitFullscreen().catch((err) => {
        console.error("Error exiting fullscreen:", err);
      });
    }
  };

  return (
    <div ref={containerRef} className="flex flex-col h-screen w-full bg-deep-navy text-white overflow-hidden">
      {/* Player Header Bar */}
      <header className="h-14 bg-[#002840] border-b border-white/10 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href={`/courses/${courseSlug}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider text-white transition-all shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6"/>
            </svg>
            Exit Player
          </Link>
          <div className="truncate">
            <h1 className="font-black text-sm uppercase tracking-wide truncate text-white">{courseTitle}</h1>
            <p className="text-[10px] text-zinc-400 font-mono truncate">Version {currentVersion?.version_number || "1.0"}</p>
          </div>
        </div>

        {/* Real-time Status Badges & Controls */}
        <div className="flex items-center gap-3">
          {progressState.scorm_location && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-mono bg-white/5 border border-white/10 text-zinc-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              Bookmark: {progressState.scorm_location}
            </span>
          )}

          {progressState.score !== null && progressState.score !== undefined && (
            <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-primary-blue/20 text-primary-blue border border-primary-blue/30">
              Progress: {progressState.score}%
            </span>
          )}

          <span
            className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
              progressState.status === "Completed"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : progressState.status === "Failed"
                ? "bg-red-500/20 text-red-400 border border-red-500/30"
                : "bg-[#ef615b]/20 text-[#ef615b] border border-[#ef615b]/30"
            }`}
          >
            {progressState.status}
          </span>

          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
            </svg>
          </button>
        </div>
      </header>

      {/* SCORM Package Iframe Container (Always White) */}
      <div className="flex-1 w-full h-full bg-white relative">
        <iframe
          src={launchUrl}
          title={courseTitle}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; accelerometer; gyroscope"
        />
      </div>
    </div>
  );
}
