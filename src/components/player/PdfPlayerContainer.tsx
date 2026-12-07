"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { CourseVersion, UserCourseProgress, ScormProgressUpdate } from "@/lib/lms-types";

interface PdfPlayerContainerProps {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  launchUrl: string;
  currentVersion?: CourseVersion | null;
  initialProgress?: UserCourseProgress | null;
}

type LoadState = "loading" | "ready" | "error";

export default function PdfPlayerContainer({
  courseId,
  courseTitle,
  courseSlug,
  launchUrl,
  currentVersion,
  initialProgress,
}: PdfPlayerContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [retryKey, setRetryKey] = useState(0);

  const [progressState, setProgressState] = useState<ScormProgressUpdate>({
    status: (initialProgress?.status as "In Progress" | "Completed" | "Failed") || "In Progress",
    score: initialProgress?.score ?? null,
    scorm_location: initialProgress?.scorm_location ?? null,
    suspend_data: initialProgress?.suspend_data ?? null,
    cmi_data: initialProgress?.cmi_data ?? null,
  });

  const [isSavingProgress, setIsSavingProgress] = useState(false);

  const saveProgressToDb = useCallback(
    async (update: ScormProgressUpdate) => {
      try {
        setIsSavingProgress(true);
        const response = await fetch("/api/scorm/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId,
            courseVersionId: currentVersion?.id,
            status: update.status,
            score: update.score,
            scormLocation: update.scorm_location,
            suspendData: update.suspend_data,
            cmiData: update.cmi_data,
          }),
        });
        if (response.ok) {
          setProgressState(update);
        }
      } catch (err) {
        console.error("Error saving PDF course progress:", err);
      } finally {
        setIsSavingProgress(false);
      }
    },
    [courseId, currentVersion?.id]
  );

  // Automatically mark "In Progress" if not started
  useEffect(() => {
    if (!initialProgress || initialProgress.status === "Not Started") {
      saveProgressToDb({ ...progressState, status: "In Progress" });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pre-flight check: verify the PDF is reachable before showing the iframe.
  // Intercepts SharePoint 503s / transient errors so the user never sees raw
  // SharePoint error HTML inside the iframe.
  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");

    const check = async () => {
      try {
        const res = await fetch(launchUrl, { method: "HEAD" });
        if (cancelled) return;
        if (res.ok) {
          setLoadState("ready");
        } else {
          console.warn(`[PdfPlayer] Preflight failed: HTTP ${res.status}`);
          setLoadState("error");
        }
      } catch (err) {
        if (!cancelled) {
          console.warn("[PdfPlayer] Preflight network error:", err);
          setLoadState("error");
        }
      }
    };

    check();
    return () => { cancelled = true; };
  }, [launchUrl, retryKey]);

  const handleRetry = () => setRetryKey((k) => k + 1);

  const markAsComplete = () => {
    saveProgressToDb({ ...progressState, status: "Completed", score: 100 });
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen().catch(console.error);
    }
  };

  return (
    <div ref={containerRef} className="flex flex-col h-screen w-full bg-deep-navy text-white overflow-hidden">
      {/* Header Bar */}
      <header className="h-14 bg-[#002840] border-b border-white/10 px-4 flex items-center justify-between shrink-0 z-20">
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
            <div className="flex items-center gap-2">
              <h1 className="font-black text-sm uppercase tracking-wide truncate text-white">{courseTitle}</h1>
              <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest bg-rose-500/20 text-rose-300 border border-rose-500/30 shrink-0">
                PDF Document
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-mono truncate">Version {currentVersion?.version_number || "1.0"}</p>
          </div>
        </div>

        {/* Status Badges & Controls */}
        <div className="flex items-center gap-3">
          {isSavingProgress && (
            <span className="text-[10px] font-mono text-zinc-400 animate-pulse">Saving...</span>
          )}

          <span
            className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
              progressState.status === "Completed"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
            }`}
          >
            {progressState.status}
          </span>

          {progressState.status !== "Completed" && (
            <button
              onClick={markAsComplete}
              className="inline-flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-bold uppercase tracking-wider text-white transition-all cursor-pointer shadow-xs"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Mark Complete
            </button>
          )}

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

      {/* PDF Viewer Area */}
      <div className="flex-1 w-full h-full bg-zinc-900 relative flex items-center justify-center">

        {/* Loading Spinner */}
        {loadState === "loading" && (
          <div className="flex flex-col items-center gap-4 text-zinc-400">
            <svg
              className="animate-spin"
              xmlns="http://www.w3.org/2000/svg"
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
            <p className="text-sm font-mono tracking-widest uppercase text-zinc-500">Loading document...</p>
          </div>
        )}

        {/* Error State */}
        {loadState === "error" && (
          <div className="flex flex-col items-center gap-5 max-w-sm text-center px-6">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-rose-400">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <div>
              <p className="text-white font-bold text-base mb-1">Document Unavailable</p>
              <p className="text-zinc-400 text-sm leading-relaxed">
                We couldn&apos;t load this document right now. This is usually a temporary issue — please try again in a moment.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleRetry}
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary-blue hover:bg-primary-blue/80 text-white text-sm font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                  <path d="M3 3v5h5"/>
                </svg>
                Try Again
              </button>
              <Link
                href={`/courses/${courseSlug}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-white text-sm font-bold uppercase tracking-wider transition-all"
              >
                Exit
              </Link>
            </div>
          </div>
        )}

        {/* PDF iframe — only mounted once the preflight passes */}
        {loadState === "ready" && (
          <iframe
            key={retryKey}
            src={launchUrl}
            title={courseTitle}
            className="w-full h-full border-0"
          />
        )}
      </div>
    </div>
  );
}
