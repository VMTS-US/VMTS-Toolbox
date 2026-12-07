"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { CourseVersion, UserCourseProgress, ScormProgressUpdate } from "@/lib/lms-types";

interface VideoPlayerContainerProps {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  launchUrl: string;
  currentVersion?: CourseVersion | null;
  initialProgress?: UserCourseProgress | null;
}

export default function VideoPlayerContainer({
  courseId,
  courseTitle,
  courseSlug,
  launchUrl,
  currentVersion,
  initialProgress,
}: VideoPlayerContainerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [hasResumed, setHasResumed] = useState(false);

  const [progressState, setProgressState] = useState<ScormProgressUpdate>({
    status: (initialProgress?.status as "In Progress" | "Completed" | "Failed") || "In Progress",
    score: initialProgress?.score ?? null,
    scorm_location: initialProgress?.scorm_location ?? null,
    suspend_data: initialProgress?.suspend_data ?? null,
    cmi_data: initialProgress?.cmi_data ?? null,
  });

  const [isSavingProgress, setIsSavingProgress] = useState(false);

  // Helper to send progress to DB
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
        console.error("Error saving video course progress:", err);
      } finally {
        setIsSavingProgress(false);
      }
    },
    [courseId, currentVersion?.id]
  );

  // Initial position restoration
  useEffect(() => {
    if (videoRef.current && initialProgress?.scorm_location && !hasResumed) {
      const savedTime = parseFloat(initialProgress.scorm_location);
      if (!isNaN(savedTime) && savedTime > 0) {
        videoRef.current.currentTime = savedTime;
        setHasResumed(true);
      }
    }
  }, [initialProgress?.scorm_location, hasResumed]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
  };

  // Handle Time Update & Auto completion
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const curr = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 0;
    setCurrentTime(curr);
    setDuration(dur);

    // Save timestamp every ~5 seconds into scorm_location
    if (Math.floor(curr) % 5 === 0 && Math.floor(curr) > 0) {
      const locationStr = curr.toFixed(1);
      if (progressState.scorm_location !== locationStr) {
        saveProgressToDb({
          ...progressState,
          scorm_location: locationStr,
        });
      }
    }

    // Auto complete at 90% watched
    if (dur > 0 && curr / dur >= 0.9 && progressState.status !== "Completed") {
      saveProgressToDb({
        ...progressState,
        status: "Completed",
        score: 100,
        scorm_location: curr.toFixed(1),
      });
    }
  };

  // Handle Video Ended
  const handleVideoEnded = () => {
    setIsPlaying(false);
    saveProgressToDb({
      ...progressState,
      status: "Completed",
      score: 100,
      scorm_location: duration > 0 ? duration.toFixed(1) : "0",
    });
  };

  // Manual Mark Complete
  const markAsComplete = () => {
    saveProgressToDb({
      ...progressState,
      status: "Completed",
      score: 100,
      scorm_location: currentTime > 0 ? currentTime.toFixed(1) : "0",
    });
  };

  // Seek
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Speed Change
  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  // Volume
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    setIsMuted(vol === 0);
    if (videoRef.current) {
      videoRef.current.volume = vol;
      videoRef.current.muted = vol === 0;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    videoRef.current.muted = nextMuted;
  };

  // Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen().catch(console.error);
    }
  };

  // Format Time (MM:SS or HH:MM:SS)
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return "00:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
    }
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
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
              <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest bg-primary-blue/20 text-primary-blue border border-primary-blue/30 shrink-0">
                Video Course
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-mono truncate">Version {currentVersion?.version_number || "1.0"}</p>
          </div>
        </div>

        {/* Real-time Status Badges & Controls */}
        <div className="flex items-center gap-3">
          {hasResumed && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              ✓ Resumed from {formatTime(currentTime)}
            </span>
          )}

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

      {/* Video Content & Controls Container */}
      <div className="flex-1 w-full h-full bg-black relative flex items-center justify-center group overflow-hidden">
        <video
          ref={videoRef}
          src={launchUrl}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleVideoEnded}
          onClick={togglePlay}
          className="w-full h-full object-contain cursor-pointer"
          playsInline
        />

        {/* Big Center Play Overlay Button when paused */}
        {!isPlaying && (
          <button
            onClick={togglePlay}
            className="absolute inset-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-blue/90 text-white shadow-2xl backdrop-blur-md transition-all hover:scale-110 hover:bg-primary-blue cursor-pointer z-10"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="currentColor" className="ml-1">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </button>
        )}

        {/* Bottom Floating Glass Control Bar */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent transition-opacity duration-300 opacity-90 group-hover:opacity-100 z-10 space-y-2">
          {/* Progress Seekbar */}
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1.5 bg-white/30 hover:h-2 rounded-lg appearance-none cursor-pointer accent-primary-blue transition-all"
            />
          </div>

          {/* Controls Bar Row */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* Play / Pause Toggle */}
              <button
                onClick={togglePlay}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
              </button>

              {/* Mute & Volume Slider */}
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleMute}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="1" y1="1" x2="23" y2="23" />
                      <path d="M9 9v6a3 3 0 0 0 5.12 2.12M15 9.34V4a2 2 0 0 0-3.54-1.3L7.5 6H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h3" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-16 h-1.5 bg-white/30 rounded-lg appearance-none cursor-pointer accent-primary-blue"
                />
              </div>

              {/* Time Display */}
              <span className="text-xs font-mono text-zinc-300">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Playback Speed Selector */}
              <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1">
                {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => handleRateChange(rate)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                      playbackRate === rate
                        ? "bg-primary-blue text-white"
                        : "text-zinc-300 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              {/* Fullscreen Toggle */}
              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
