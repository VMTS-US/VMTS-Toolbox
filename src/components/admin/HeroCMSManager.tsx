'use client'

import React, { useState, useActionState, useMemo } from "react";
import { type HeroContent, DEFAULT_HERO_CONTENT } from "@/lib/hero-cms";
import { type Category, type Course, slugify } from "@/lib/lms-types";
import { updateHeroContentAction, resetHeroContentAction, type HeroActionState } from "@/app/admin/hero/actions";

interface HeroCMSManagerProps {
  initialContent: HeroContent;
  categories: Category[];
  courses: Course[];
}

const initialFormState: HeroActionState = {};

interface DestinationPickerProps {
  id: string;
  name: string;
  value: string;
  onChange: (val: string) => void;
  categories: Category[];
  courses: Course[];
}

function DestinationPicker({ id, name, value, onChange, categories, courses }: DestinationPickerProps) {
  // Built-in list of known destination targets
  const options = useMemo(() => {
    const list: Array<{ label: string; value: string; group: string }> = [
      { label: "Browse All Courses Catalog", value: "/courses", group: "General Catalog" },
    ];

    categories.forEach((cat) => {
      list.push({
        label: `Category: ${cat.name}`,
        value: `/categories/${cat.slug || cat.id}`,
        group: "Categories",
      });
    });

    courses.forEach((course) => {
      const courseSlug = slugify(course.title);
      list.push({
        label: `Course: ${course.title}`,
        value: `/courses/${courseSlug || course.id}`,
        group: "Individual Courses",
      });
    });

    return list;
  }, [categories, courses]);

  const matchedOption = options.find((opt) => opt.value === value);
  const isCustom = !matchedOption && value !== "";
  const [selectMode, setSelectMode] = useState<string>(isCustom ? "custom" : (value || "/courses"));

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    setSelectMode(selected);
    if (selected !== "custom") {
      onChange(selected);
    }
  };

  return (
    <div className="space-y-2">
      <select
        value={selectMode}
        onChange={handleSelectChange}
        className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-semibold text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10 cursor-pointer"
      >
        <optgroup label="General Pages">
          <option value="/courses">All Courses Catalog (/courses)</option>
        </optgroup>

        {categories.length > 0 && (
          <optgroup label="Browse by Category">
            {categories.map((cat) => (
              <option key={cat.id} value={`/categories/${cat.slug || cat.id}`}>
                Category: {cat.name}
              </option>
            ))}
          </optgroup>
        )}

        {courses.length > 0 && (
          <optgroup label="Published Courses">
            {courses.map((course) => {
              const targetUrl = `/courses/${slugify(course.title) || course.id}`;
              return (
                <option key={course.id} value={targetUrl}>
                  Course: {course.title}
                </option>
              );
            })}
          </optgroup>
        )}

        <optgroup label="Advanced">
          <option value="custom">Custom Link / External URL...</option>
        </optgroup>
      </select>

      {/* Hidden input for form action payload */}
      <input type="hidden" id={id} name={name} value={value} />

      {/* Text input displayed if custom URL is selected or typed */}
      {selectMode === "custom" && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. /courses or https://..."
          className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
        />
      )}
    </div>
  );
}

export default function HeroCMSManager({ initialContent, categories, courses }: HeroCMSManagerProps) {
  const [content, setContent] = useState<HeroContent>(initialContent);
  const [savedContent, setSavedContent] = useState<HeroContent>(initialContent);

  const [updateState, updateAction, updatePending] = useActionState<HeroActionState, FormData>(
    updateHeroContentAction,
    initialFormState
  );
  const [resetState, resetAction, resetPending] = useActionState<HeroActionState, FormData>(
    resetHeroContentAction,
    initialFormState
  );

  const isPending = updatePending || resetPending;
  const activeError = updateState.error || resetState.error;
  const activeSuccess = updateState.success || resetState.success;

  // When form submission or reset succeeds, sync savedContent state so isDirty becomes false
  React.useEffect(() => {
    if (updateState.success && updateState.content) {
      setSavedContent(updateState.content);
    }
  }, [updateState.success, updateState.content]);

  React.useEffect(() => {
    if (resetState.success && resetState.content) {
      setSavedContent(resetState.content);
    }
  }, [resetState.success, resetState.content]);

  const handleInputChange = (field: keyof HeroContent, value: string) => {
    if (field === "show_secondary_cta") {
      setContent((prev) => ({ ...prev, [field]: value === "true" }));
    } else {
      setContent((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleResetToDefault = () => {
    setContent(DEFAULT_HERO_CONTENT);
  };

  const isVibrantBg = content.bg_theme === "vibrant-blue";
  const isNavyBg = !isVibrantBg;

  const isNavyOnNavy = isNavyBg && content.accent_color === "navy";
  const isCyanOnCyan = isVibrantBg && (content.accent_color === "blue" || !content.accent_color);
  const hasSameColorConflict = isNavyOnNavy || isCyanOnCyan;

  const previewBgClass = isVibrantBg
    ? "bg-gradient-to-br from-[#009de0] via-[#007bb5] to-[#005c8a]"
    : "bg-gradient-to-br from-[#00385a] via-[#004d7a] to-[#00385a]";

  const previewBadgeClass =
    hasSameColorConflict || content.accent_color === "white"
      ? "text-white font-black"
      : content.accent_color === "coral"
      ? "text-[#ef615b]"
      : content.accent_color === "navy"
      ? "text-[#00385a]"
      : "text-[#009de0]";

  const previewTitleClass =
    hasSameColorConflict || content.accent_color === "white"
      ? "text-white"
      : content.accent_color === "coral"
      ? "text-[#ef615b]"
      : content.accent_color === "navy"
      ? "text-[#00385a]"
      : "text-[#009de0]";

  const previewBtnClass =
    hasSameColorConflict || content.accent_color === "white"
      ? "bg-white text-[#00385a]"
      : content.accent_color === "coral"
      ? "bg-[#ef615b] text-white"
      : content.accent_color === "navy"
      ? "bg-[#00385a] text-white border border-white/20"
      : "bg-[#009de0] text-white";

  const isDirty = useMemo(() => {
    return JSON.stringify(content) !== JSON.stringify(savedContent);
  }, [content, savedContent]);

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="relative overflow-hidden rounded-2xl bg-deep-navy p-6 text-white shadow-md">
        <div className="pointer-events-none absolute right-0 bottom-0 h-40 w-80 bg-gradient-to-br from-[#009de0]/20 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">CMS Content Management</span>
            <h1 className="mt-1 text-2xl font-black uppercase tracking-wider">Homepage Hero Banner Editor</h1>
            <p className="mt-1 max-w-xl text-xs text-zinc-300">
              Customize the main headline, subtitle, badge, background theme, accent color, and CTA buttons.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetToDefault}
            className="h-10 rounded-lg border border-white/20 bg-white/10 px-4 text-[10px] font-black uppercase tracking-wider text-white transition-all hover:bg-white/20 cursor-pointer shrink-0"
          >
            Reset to Default
          </button>
        </div>
      </div>

      {/* ── Live Visual Preview Card ── */}
      <div className={`rounded-2xl border border-white/20 ${previewBgClass} p-6 text-white shadow-xl overflow-hidden relative transition-colors duration-300`}>
        <div className="flex items-center justify-between border-b border-white/20 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-white/90">Live Visual Preview</span>
          </div>
          <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Homepage Banner Mockup</span>
        </div>

        <div className="py-6 text-center max-w-4xl mx-auto">
          {content.badge_text && (
            <p className={`${previewBadgeClass} text-xs font-bold uppercase tracking-widest mb-3`}>
              {content.badge_text}
            </p>
          )}
          {(content.title_line1 || content.title_line2) && (
            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white mb-4 leading-tight">
              {content.title_line1}
              {content.title_line2 && (
                <>
                  {" "}
                  <span className={`${previewTitleClass} block sm:inline`}>{content.title_line2}</span>
                </>
              )}
            </h2>
          )}
          {content.description && (
            <p className="text-zinc-200 text-sm max-w-2xl mx-auto mb-6 leading-relaxed">
              {content.description}
            </p>
          )}
          {(content.primary_cta_text || content.secondary_cta_text) && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {content.primary_cta_text && (
                <span className={`inline-flex h-9 items-center justify-center rounded-sm ${previewBtnClass} px-6 text-xs font-bold uppercase tracking-widest shadow-sm`}>
                  {content.primary_cta_text}
                </span>
              )}
              {content.secondary_cta_text && content.show_secondary_cta !== false && (
                <span className="inline-flex h-9 items-center justify-center rounded-sm border border-white/30 bg-white/10 px-6 text-xs font-bold uppercase tracking-widest text-white">
                  {content.secondary_cta_text}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Status Messages ── */}
      {activeError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-bold uppercase tracking-wider text-red-700">
          {activeError}
        </div>
      )}

      {activeSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold uppercase tracking-wider text-emerald-700">
          {activeSuccess}
        </div>
      )}

      {/* ── Form Controls ── */}
      <form action={updateAction} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-8">
        {/* Theme & Color Style Selector */}
        <div className="space-y-4 border-b border-zinc-200 pb-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#00385a]">Theme & Color Styling</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Background Gradient Selection */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                Background Theme Gradient
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleInputChange("bg_theme", "dark-navy")}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
                    (content.bg_theme || "dark-navy") === "dark-navy"
                      ? "border-[#009de0] bg-[#00385a] text-white shadow-sm ring-2 ring-[#009de0]/20"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white"
                  }`}
                >
                  <span className="text-xs font-bold">Van Marcke Blue</span>
                  <span className="text-[9px] opacity-80 mt-0.5">Default (#00385a)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleInputChange("bg_theme", "vibrant-blue")}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
                    content.bg_theme === "vibrant-blue"
                      ? "border-[#009de0] bg-[#009de0] text-white shadow-sm ring-2 ring-[#009de0]/20"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white"
                  }`}
                >
                  <span className="text-xs font-bold">Van Marcke Cyan</span>
                  <span className="text-[9px] opacity-80 mt-0.5">Bright (#009de0)</span>
                </button>
              </div>
              <input type="hidden" name="bg_theme" value={content.bg_theme || "dark-navy"} />
            </div>

            {/* Accent Color Selection */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                Accent Theme Color (Buttons & Highlight)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleInputChange("accent_color", "blue")}
                  className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    (content.accent_color || "blue") === "blue"
                      ? "border-[#009de0] bg-[#009de0]/10 text-[#009de0] ring-2 ring-[#009de0]/20"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[#009de0] shrink-0" />
                    <span>VM Cyan</span>
                  </div>
                  <span className="text-[9px] opacity-80 font-normal">Default (#009de0)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleInputChange("accent_color", "navy")}
                  className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    content.accent_color === "navy"
                      ? "border-[#00385a] bg-[#00385a]/10 text-[#00385a] ring-2 ring-[#00385a]/20"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[#00385a] shrink-0" />
                    <span>VM Blue</span>
                  </div>
                  <span className="text-[9px] opacity-80 font-normal">Navy (#00385a)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleInputChange("accent_color", "coral")}
                  className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    content.accent_color === "coral"
                      ? "border-[#ef615b] bg-[#ef615b]/10 text-[#ef615b] ring-2 ring-[#ef615b]/20"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[#ef615b] shrink-0" />
                    <span>VM Orange</span>
                  </div>
                  <span className="text-[9px] opacity-80 font-normal">Orange (#ef615b)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleInputChange("accent_color", "white")}
                  className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    content.accent_color === "white"
                      ? "border-zinc-400 bg-zinc-100 text-zinc-900 ring-2 ring-zinc-400/30"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-white border border-zinc-300 shrink-0" />
                    <span>Pure White</span>
                  </div>
                  <span className="text-[9px] opacity-80 font-normal">White (#ffffff)</span>
                </button>
              </div>
              <input type="hidden" name="accent_color" value={content.accent_color || "blue"} />
              {hasSameColorConflict && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500 mt-0.5 shrink-0">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <p className="text-[10px] font-semibold text-amber-700 leading-relaxed">
                    The accent color matches the background color. To prevent low-contrast text and invisible buttons, accent elements will automatically default to White.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <h3 className="text-xs font-black uppercase tracking-widest text-[#00385a]">Edit Banner Text & Links</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Badge Text */}
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="badge_text" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Top Badge / Category Tagline
            </label>
            <input
              id="badge_text"
              name="badge_text"
              type="text"
              value={content.badge_text}
              onChange={(e) => handleInputChange("badge_text", e.target.value)}
              placeholder="e.g. VMTS Internal Training Portal"
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
            />
          </div>

          {/* Headline Line 1 */}
          <div className="space-y-1.5">
            <label htmlFor="title_line1" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Headline Line 1 <span className="text-red-500">*</span>
            </label>
            <input
              id="title_line1"
              name="title_line1"
              type="text"
              required
              value={content.title_line1}
              onChange={(e) => handleInputChange("title_line1", e.target.value)}
              placeholder="e.g. Grow Your Skills."
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
            />
          </div>

          {/* Headline Line 2 (Highlighted) */}
          <div className="space-y-1.5">
            <label htmlFor="title_line2" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Headline Line 2 (Blue Highlighted)
            </label>
            <input
              id="title_line2"
              name="title_line2"
              type="text"
              value={content.title_line2}
              onChange={(e) => handleInputChange("title_line2", e.target.value)}
              placeholder="e.g. Advance Your Career."
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
            />
          </div>

          {/* Body Description */}
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="description" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Subtitle Description Paragraph
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={content.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Describe the learning center purpose..."
              className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-3 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
            />
          </div>

          {/* Primary CTA Label & Link */}
          <div className="space-y-1.5">
            <label htmlFor="primary_cta_text" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Primary Button Label
            </label>
            <input
              id="primary_cta_text"
              name="primary_cta_text"
              type="text"
              value={content.primary_cta_text}
              onChange={(e) => handleInputChange("primary_cta_text", e.target.value)}
              placeholder="e.g. Browse All Courses"
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="primary_cta_link" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Primary Button Destination
            </label>
            <DestinationPicker
              id="primary_cta_link"
              name="primary_cta_link"
              value={content.primary_cta_link}
              onChange={(val) => handleInputChange("primary_cta_link", val)}
              categories={categories}
              courses={courses}
            />
          </div>

          {/* Secondary CTA Card Box with Integrated Toggle */}
          <div className="space-y-4 md:col-span-2 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 transition-all">
            <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#00385a]">Secondary Action Button</span>
                <p className="text-[11px] text-zinc-500 font-medium">Show or hide an optional second CTA button next to the primary CTA</p>
              </div>

              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${content.show_secondary_cta !== false ? "text-[#009de0]" : "text-zinc-400"}`}>
                  {content.show_secondary_cta !== false ? "Enabled" : "Disabled"}
                </span>
                <button
                  type="button"
                  onClick={() => handleInputChange("show_secondary_cta", content.show_secondary_cta === false ? "true" : "false")}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#009de0]/20 focus:ring-offset-2 ${
                    content.show_secondary_cta !== false ? "bg-[#009de0]" : "bg-zinc-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      content.show_secondary_cta !== false ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              <input type="hidden" name="show_secondary_cta" value={content.show_secondary_cta !== false ? "true" : "false"} />
            </div>

            {content.show_secondary_cta !== false ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label htmlFor="secondary_cta_text" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    Secondary Button Label
                  </label>
                  <input
                    id="secondary_cta_text"
                    name="secondary_cta_text"
                    type="text"
                    value={content.secondary_cta_text}
                    onChange={(e) => handleInputChange("secondary_cta_text", e.target.value)}
                    placeholder="e.g. View Safety Training"
                    className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="secondary_cta_link" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    Secondary Button Destination
                  </label>
                  <DestinationPicker
                    id="secondary_cta_link"
                    name="secondary_cta_link"
                    value={content.secondary_cta_link}
                    onChange={(val) => handleInputChange("secondary_cta_link", val)}
                    categories={categories}
                    courses={courses}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400 italic py-1">
                The secondary button is disabled and will not appear on the homepage hero banner.
              </p>
            )}
          </div>
        </div>

        {/* ── Form Submit Actions ── */}
        <div className="flex items-center justify-between border-t border-zinc-200 pt-6">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="h-10 rounded-lg border border-zinc-200 bg-white px-5 text-[10px] font-black uppercase tracking-wider text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 transition-all cursor-pointer"
          >
            Reset to Original Default
          </button>

          <button
            type="submit"
            disabled={isPending || !isDirty}
            className={`flex h-11 items-center justify-center gap-2 rounded-lg px-8 text-xs font-black uppercase tracking-wider transition-all ${
              isDirty && !isPending
                ? "bg-[#009de0] text-white hover:bg-[#007bb5] hover:shadow-lg cursor-pointer"
                : "bg-zinc-200 text-zinc-400 cursor-not-allowed border border-zinc-300/60"
            }`}
          >
            {isPending ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Publish Hero Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
