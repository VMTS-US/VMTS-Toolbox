'use client'

import Link from "next/link";
import { type CourseVersion } from "@/lib/lms-types";

interface CourseVersionListProps {
  versions: CourseVersion[];
  courseId?: string;
}

export default function CourseVersionList({ versions, courseId }: CourseVersionListProps) {
  const currentVersion = versions.find((version) => version.is_current) ?? versions[0] ?? null;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Version History</p>
          <h4 className="mt-1 text-sm font-black uppercase tracking-wider text-deep-navy">Package & Media Releases</h4>
        </div>
        <div className="flex items-center gap-2">
          {currentVersion && (
            <span className="inline-flex items-center rounded-full border border-primary-blue/20 bg-primary-blue/10 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-primary-blue">
              Current v{currentVersion.version_number}
            </span>
          )}
          {courseId && currentVersion && (
            <Link
              href={`/courses/${courseId}/play`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg bg-primary-blue px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white transition-all hover:bg-[#007bb5] shadow-xs"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Preview &amp; Test
            </Link>
          )}
        </div>
      </div>

      {versions.length > 0 ? (
        <div className="space-y-3">
          {versions.map((version) => {
            const isVideo =
              (version.scorm_version ?? "").toLowerCase().includes("video") ||
              /\.(mp4|webm|mov|m4v|mkv)$/i.test(version.launch_file ?? "") ||
              /\.(mp4|webm|mov|m4v|mkv)$/i.test(version.scorm_file_path ?? "");

            const isPdf =
              (version.scorm_version ?? "").toLowerCase().includes("pdf") ||
              /\.pdf$/i.test(version.launch_file ?? "") ||
              /\.pdf$/i.test(version.scorm_file_path ?? "");

            const formatLabel = isVideo
              ? "Native Video Course"
              : isPdf
                ? "PDF Document Course"
                : version.scorm_version
                  ? version.scorm_version.startsWith("SCORM")
                    ? version.scorm_version
                    : `SCORM ${version.scorm_version}`
                  : "Course Package";

            return (
              <div
                key={version.id}
                className={`rounded-xl border px-4 py-3 text-xs ${version.is_current ? "border-primary-blue bg-white" : "border-zinc-200 bg-white/70"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-black uppercase tracking-wider text-deep-navy">v{version.version_number}</p>
                      {isVideo && (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-primary-blue/10 text-primary-blue border border-primary-blue/20">
                          Video
                        </span>
                      )}
                      {isPdf && (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-rose-500/10 text-rose-600 border border-rose-500/20">
                          PDF
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-zinc-500">{formatLabel}</p>
                    <p className="mt-1 font-mono text-[10px] text-zinc-400">Launch file: {version.launch_file || "index.html"}</p>
                  </div>
                  {version.is_current && (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-emerald-700 border border-emerald-100">
                      Current
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-5 text-sm text-zinc-500">
          <p className="font-bold uppercase tracking-wider text-zinc-600">No course package uploaded.</p>
          <p className="mt-1 text-xs text-zinc-400">Upload a SCORM ZIP, Video, or PDF file to create the first course version.</p>
        </div>
      )}
    </div>
  );
}