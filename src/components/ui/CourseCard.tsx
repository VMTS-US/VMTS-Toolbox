import Image from "next/image";
import Link from "next/link";
import { type Course, type UserCourseProgress, formatDuration } from "@/lib/lms-types";
import CategoryIcon from "@/components/ui/CategoryIcon";

interface CourseCardProps {
  course: Course;
  variant?: "default" | "compact";
  categoryLabel?: string;
  progress?: UserCourseProgress | null;
  required?: boolean;
}

export default function CourseCard({
  course,
  variant = "default",
  categoryLabel,
  progress,
  required = false,
}: CourseCardProps) {
  const thumbnailUrl = course.thumbnail_url;
  const displayCategory = categoryLabel || course.category?.name || "Course";
  const formattedDuration = formatDuration(course.estimated_duration);

  const status = progress?.status || "Not Started";
  const isCompleted = status === "Completed";
  const isInProgress = status === "In Progress";

  const actionText = isCompleted
    ? "Review Course"
    : isInProgress
    ? "Resume Course"
    : "Start Course";

  if (variant === "compact") {
    return (
      <Link
        href={`/courses/${course.id}`}
        className="group flex items-center gap-4 rounded-sm border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:shadow-md hover:border-[#009de0]"
      >
        <div className="relative h-16 w-24 rounded-sm overflow-hidden shrink-0 border border-zinc-100 bg-zinc-50 flex items-center justify-center">
          {thumbnailUrl ? (
            <Image
              src={thumbnailUrl}
              alt={course.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="96px"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#00385a] to-[#002840] flex items-center justify-center p-2">
              <Image
                src="/images/logo-mark.png"
                alt="Van Marcke Seahorse"
                width={24}
                height={24}
                className="h-6 w-6 object-contain opacity-90"
              />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              {displayCategory}
            </span>
            {isCompleted && (
              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                Completed
              </span>
            )}
            {isInProgress && (
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#ef615b] bg-[#ef615b]/10 px-1.5 py-0.5 rounded border border-[#ef615b]/20">
                In Progress
              </span>
            )}
            {required && (
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#00385a] bg-[#009de0]/10 px-1.5 py-0.5 rounded border border-[#009de0]/20">
                Required
              </span>
            )}
          </div>
          <h3 className="font-bold text-sm text-[#00385a] truncate group-hover:text-[#009de0] transition-colors flex items-center gap-1.5">
            <CategoryIcon name={course.category?.icon} className="w-3.5 h-3.5 text-[#009de0] shrink-0" />
            <span className="truncate">{course.title}</span>
          </h3>
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-zinc-400 group-hover:text-[#009de0] transition-all group-hover:translate-x-1 shrink-0"
        >
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </Link>
    );
  }

  return (
    <Link
      href={`/courses/${course.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-sm transition-all duration-300 hover:shadow-xl hover:border-[#009de0] hover:-translate-y-1"
    >
      {/* Thumbnail Container */}
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-100 flex items-center justify-center">
        {thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt={course.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="relative w-full h-full bg-[#00385a] flex flex-col items-center justify-center p-4 transition-colors group-hover:bg-[#002d48]">
            <Image
              src="/images/logo-mark.png"
              alt="Van Marcke Seahorse"
              width={48}
              height={48}
              className="h-12 w-12 object-contain opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300"
            />
            <span className="mt-2 text-[10px] font-black uppercase tracking-widest text-[#009de0]/90">
              Van Marcke Learning
            </span>
          </div>
        )}

        {/* Clean Top Badges Overlay (Category Left, Required/Completed Right) */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
          {/* Top-Left: Category Badge */}
          <span className="inline-flex items-center rounded-md px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-[#00385a]/90 text-white backdrop-blur-md shadow-sm shrink-0">
            {displayCategory}
          </span>

          {/* Top-Right: Required or Completed Pill */}
          <div className="flex items-center gap-1.5 shrink-0">
            {required && !isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-[#ef615b] text-white shadow-md">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                Required
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-md">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Completed
              </span>
            )}
          </div>
        </div>

        {/* Integrated Bottom Progress Bar Overlay */}
        {isInProgress && (
          <div className="absolute bottom-0 inset-x-0 h-1.5 bg-black/30 z-10 overflow-hidden">
            <div
              className="h-full bg-[#009de0] transition-all duration-500"
              style={{ width: `${Math.min(Math.max(progress?.score ?? 0, 3), 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Card Content Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Meta Bar */}
        <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 mb-2">
          <span className="flex items-center gap-1.5 text-zinc-500">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            {formattedDuration}
          </span>

          {isInProgress && (
            <span className="text-[11px] font-bold text-[#009de0]">
              {Math.round(progress?.score ?? 0)}% Complete
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-base font-black leading-snug tracking-tight text-[#00385a] group-hover:text-[#009de0] transition-colors line-clamp-2">
          {course.title}
        </h3>

        {/* Description */}
        {course.description && (
          <p className="mt-2 text-xs text-zinc-500 line-clamp-2 leading-relaxed font-normal">
            {course.description}
          </p>
        )}

        {/* Card Footer Action */}
        <div className="mt-auto pt-4 flex items-center justify-between border-t border-zinc-100 text-[#00385a] group-hover:text-[#009de0] transition-colors">
          <span className={`text-xs font-bold uppercase tracking-wider ${isCompleted ? "text-emerald-600" : isInProgress ? "text-[#009de0]" : "text-[#00385a]"}`}>
            {actionText}
          </span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform group-hover:translate-x-1"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </div>
      </div>
    </Link>
  );
}
