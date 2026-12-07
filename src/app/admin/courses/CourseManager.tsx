'use client'

import React, { useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { type Category, type Course, type CourseVersion, formatDuration } from "@/lib/lms-types";
import { createCourseAction, deleteCourseAction, toggleFeaturedAction, updateCourseAction, updateCourseStatusAction } from "./actions";
import CourseVersionList from "@/components/admin/CourseVersionList";
import ScormUploader from "@/components/admin/ScormUploader";
import CategoryIcon from "@/components/ui/CategoryIcon";

interface CourseManagerProps {
  initialCourses: Course[];
  categories: Category[];
  initialVersions: CourseVersion[];
}

interface FormState {
  error?: string | null;
  courseId?: string | null;
  success?: boolean;
}

type LifecycleStatus = "Draft" | "Published" | "Archived";

function normalizeCourseStatus(status: string | null | undefined): LifecycleStatus {
  const raw = (status ?? "").toLowerCase();
  if (raw === "published") return "Published";
  if (raw === "archived") return "Archived";
  return "Draft";
}

const initialFormState: FormState = { error: null };

export default function CourseManager({ initialCourses, categories, initialVersions }: CourseManagerProps) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [versions, setVersions] = useState<CourseVersion[]>(initialVersions);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<"all" | LifecycleStatus>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState<Course | null>(null);

  // Wizard state (create mode only)
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [createdCourseId, setCreatedCourseId] = useState<string | null>(null);
  const [wizardCourseTitle, setWizardCourseTitle] = useState("");
  const [wizardScormUploaded, setWizardScormUploaded] = useState(false);

  const [createError, setCreateError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [createPending, setCreatePending] = useState(false);
  const [updatePending, setUpdatePending] = useState(false);

  const isEditMode = editCourse !== null;

  const triggerToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage((current) => (current === message ? null : current)), 3000);
  }, []);

  const handleCreateSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    setCreateError(null);
    setCreatePending(true);

    const result = await createCourseAction(initialFormState, formData);
    setCreatePending(false);

    if (result.error) {
      setCreateError(result.error);
      return;
    }

    if (result.courseId) {
      setCreatedCourseId(result.courseId);
      setWizardCourseTitle(String(formData.get("title") ?? ""));
      setWizardStep(2);
    }
  };

  const handleUpdateSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    setUpdateError(null);
    setUpdatePending(true);

    const result = await updateCourseAction(initialFormState, formData);
    setUpdatePending(false);

    if (result.error) {
      setUpdateError(result.error);
      return;
    }

    setShowModal(false);
    setEditCourse(null);
    triggerToast("Course updated successfully!");
  };

  const openCreateModal = useCallback(() => {
    setEditCourse(null);
    setWizardStep(1);
    setCreatedCourseId(null);
    setWizardCourseTitle("");
    setWizardScormUploaded(false);
    setShowModal(true);
  }, []);

  const openEditModal = useCallback((course: Course) => {
    setEditCourse(course);
    setWizardStep(1);
    setCreatedCourseId(null);
    setShowModal(true);
  }, []);

  const closeModal = useCallback(() => {
    // If we're on wizard step 2, a draft course was already created
    if (!isEditMode && wizardStep === 2 && createdCourseId) {
      triggerToast(wizardScormUploaded ? "Course created with SCORM package!" : "Course created as Draft.");
    }
    setShowModal(false);
    setEditCourse(null);
    setWizardStep(1);
    setCreatedCourseId(null);
    setWizardCourseTitle("");
    setWizardScormUploaded(false);
  }, [isEditMode, wizardStep, createdCourseId, wizardScormUploaded, triggerToast]);

  const handleToggleFeatured = async (course: Course) => {
    const nextFeatured = !course.featured;
    setCourses((current) => current.map((item) => (item.id === course.id ? { ...item, featured: nextFeatured } : item)));

    const result = await toggleFeaturedAction(course.id, course.featured);
    if (!result.success) {
      setCourses((current) => current.map((item) => (item.id === course.id ? { ...item, featured: course.featured } : item)));
      triggerToast(result.error ?? "Unable to update featured state.");
      return;
    }

    triggerToast(`"${course.title}" is now ${result.featured ? "featured" : "removed from featured list"}`);
  };

  const handleStatusChange = async (course: Course, nextStatus: LifecycleStatus) => {
    // Publish guard: check for SCORM package client-side
    if (nextStatus === "Published") {
      const courseVersionCount = versions.filter((v) => v.course_id === course.id).length;
      if (courseVersionCount === 0) {
        triggerToast("Cannot publish — no SCORM package uploaded. Edit the course to upload one.");
        return;
      }
      if (!window.confirm(`Publish \"${course.title}\"? It will become visible to all employees in the course catalog.`)) {
        return;
      }
    } else if (nextStatus === "Archived") {
      if (!window.confirm(`Archive \"${course.title}\"? It will be hidden from the course catalog.`)) {
        return;
      }
    }

    const previousStatus = course.status;

    setCourses((current) =>
      current.map((item) =>
        item.id === course.id ? { ...item, status: nextStatus } : item
      )
    );

    const result = await updateCourseStatusAction(course.id, nextStatus);
    if (!result.success) {
      setCourses((current) =>
        current.map((item) =>
          item.id === course.id ? { ...item, status: previousStatus } : item
        )
      );
      triggerToast(result.error ?? "Unable to update course status.");
      return;
    }

    triggerToast(`"${course.title}" moved to ${nextStatus}.`);
  };

  const handleDeleteArchivedCourse = async (course: Course) => {
    if (!window.confirm(`Delete archived course \"${course.title}\" permanently?`)) {
      return;
    }

    const previousCourses = courses;
    setCourses((current) => current.filter((item) => item.id !== course.id));

    const result = await deleteCourseAction(course.id);
    if (!result.success) {
      setCourses(previousCourses);
      triggerToast(result.error ?? "Unable to delete archived course.");
      return;
    }

    triggerToast(`Archived course "${course.title}" was deleted.`);
  };

  const versionsForCurrentCourse = useMemo(() => {
    const targetId = isEditMode ? editCourse?.id : createdCourseId;
    if (!targetId) {
      return [] as CourseVersion[];
    }

    return versions
      .filter((version) => version.course_id === targetId)
      .sort((left, right) => {
        if (left.is_current !== right.is_current) {
          return left.is_current ? -1 : 1;
        }

        return (right.created_at ?? "").localeCompare(left.created_at ?? "");
      });
  }, [editCourse, createdCourseId, isEditMode, versions]);

  const handleScormUploaded = useCallback((nextVersion: CourseVersion) => {
    setVersions((currentVersions) => {
      const nextVersions = currentVersions.map((version) =>
        version.course_id === nextVersion.course_id
          ? { ...version, is_current: false }
          : version
      );

      return [nextVersion, ...nextVersions.filter((version) => version.id !== nextVersion.id)];
    });
    setWizardScormUploaded(true);
  }, []);

  const courseVersionCount = useCallback((courseId: string) => {
    return versions.filter((v) => v.course_id === courseId).length;
  }, [versions]);

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || course.category_id === selectedCategory;
    const normalizedStatus = normalizeCourseStatus(course.status);
    const matchesStatus = selectedStatus === "all" || normalizedStatus === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // ─── Render: Step Indicator ───────────────────────────────────
  const renderStepIndicator = () => (
    <div className="flex items-center gap-3 px-8 py-4 border-b border-zinc-100 bg-zinc-50/50">
      <div className={`flex items-center gap-2 ${wizardStep === 1 ? "text-primary-blue" : "text-emerald-600"}`}>
        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${
          wizardStep === 1 ? "bg-primary-blue text-white" : "bg-emerald-500 text-white"
        }`}>
          {wizardStep > 1 ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          ) : "1"}
        </span>
        <span className="text-[10px] font-black uppercase tracking-widest">Course Info</span>
      </div>
      <div className={`h-px flex-1 ${wizardStep > 1 ? "bg-emerald-300" : "bg-zinc-200"}`} />
      <div className={`flex items-center gap-2 ${wizardStep === 2 ? "text-primary-blue" : "text-zinc-400"}`}>
        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${
          wizardStep === 2 ? "bg-primary-blue text-white" : "bg-zinc-200 text-zinc-500"
        }`}>2</span>
        <span className="text-[10px] font-black uppercase tracking-widest">SCORM / Video Media</span>
      </div>
    </div>
  );

  // ─── Render: Wizard Step 1 — Course Info ──────────────────────
  const renderWizardStep1 = () => (
    <>
      {createError && (
        <div className="mx-8 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">{createError}</p>
        </div>
      )}

      <form onSubmit={handleCreateSubmit} className="space-y-6 px-8 py-6">
        <div className="space-y-1.5">
          <label htmlFor="title" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
            Course Title <span className="text-red-500">*</span>
          </label>
          <input
            id="title" name="title" type="text" required
            defaultValue={wizardCourseTitle}
            onChange={(e) => setWizardCourseTitle(e.target.value)}
            placeholder="e.g. Forklift Safety Certification"
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="description" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Description</label>
          <textarea id="description" name="description" rows={3} placeholder="Provide a brief overview of the course content..." className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-3 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10" />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="category_id" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Category</label>
            <select id="category_id" name="category_id" defaultValue="none" className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10">
              <option value="none">No Category</option>
              {categories.map((category) => (<option key={category.id} value={category.id}>{category.name}</option>))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="estimated_duration" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Estimated Duration (minutes)</label>
            <input id="estimated_duration" name="estimated_duration" type="number" min="1" placeholder="e.g. 45" className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="thumbnail_url" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Thumbnail Image URL</label>
          <input id="thumbnail_url" name="thumbnail_url" type="url" placeholder="https://example.com/course-thumbnail.jpg" className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10" />
        </div>

        <div className="flex items-center gap-3">
          <label className="relative inline-flex cursor-pointer items-center">
            <input id="featured" name="featured" type="checkbox" className="peer sr-only" />
            <div className="peer h-5 w-10 rounded-full bg-zinc-200 transition-all after:absolute after:inset-s-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary-blue peer-checked:after:translate-x-full peer-focus:ring-2 peer-focus:ring-primary-blue/20" />
          </label>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-deep-navy">Featured Course</p>
            <p className="text-[10px] font-medium text-zinc-400">Show this course on the home page featured section</p>
          </div>
        </div>

        {/* Status is always Draft on creation — hidden field */}
        <input type="hidden" name="status" value="Draft" />

        <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
          <button type="button" onClick={closeModal} className="h-10 rounded-lg border border-zinc-200 bg-white px-6 text-[10px] font-black uppercase tracking-wider text-zinc-500 transition-all hover:border-zinc-300 hover:text-zinc-800 cursor-pointer">Cancel</button>
          <button type="submit" disabled={createPending} className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-blue px-6 text-[10px] font-black uppercase tracking-wider text-white transition-all hover:bg-[#007bb5] disabled:cursor-not-allowed disabled:bg-zinc-300">
            {createPending ? (
              <>
                <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Creating...
              </>
            ) : (
              <>
                Next: Upload SCORM
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );

  // ─── Render: Wizard Step 2 — SCORM Upload ─────────────────────
  const renderWizardStep2 = () => (
    <div className="space-y-6 px-8 py-6">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          ✓ Course &ldquo;{wizardCourseTitle}&rdquo; created as Draft
        </p>
      </div>

      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Step 2 of 2</p>
        <h3 className="mt-1 text-sm font-black uppercase tracking-wider text-deep-navy">Upload SCORM Package or Video</h3>
        <p className="mt-1 text-xs text-zinc-500 font-medium">
          Upload a SCORM package or video file (.mp4, .webm, .mov) to make this course launchable. You can also do this later from the course editor.
        </p>
      </div>

      {createdCourseId && (
        <ScormUploader
          courseId={createdCourseId}
          hasExistingPackage={false}
          onUploaded={handleScormUploaded}
        />
      )}

      <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
        {!wizardScormUploaded ? (
          <button
            type="button"
            onClick={closeModal}
            className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-6 text-[10px] font-black uppercase tracking-wider text-zinc-500 transition-all hover:border-zinc-300 hover:text-zinc-800"
          >
            Skip &mdash; Upload Later
          </button>
        ) : (
          <button
            type="button"
            onClick={closeModal}
            className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 text-[10px] font-black uppercase tracking-wider text-white transition-all hover:bg-emerald-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            Done
          </button>
        )}
      </div>
    </div>
  );

  // ─── Render: Edit Modal (Inline Form) ─────────────────────────
  const renderEditModal = () => {
    if (!editCourse) return null;

    const editVersionCount = versionsForCurrentCourse.length;
    const hasPackage = editVersionCount > 0;

    return (
      <form onSubmit={handleUpdateSubmit} className="flex flex-col h-full">
        <input type="hidden" name="course_id" value={editCourse.id} />

        {updateError && (
          <div className="mx-8 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-red-700">{updateError}</p>
          </div>
        )}

        {/* 2-Column Main Content Body */}
        <div className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 overflow-y-auto">
          {/* Left Column: General Course Details */}
          <div className="lg:col-span-6 space-y-4">
            <div className="border-b border-zinc-100 pb-2.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">General Settings</span>
              <h3 className="text-sm font-black uppercase tracking-wider text-deep-navy">Course Information</h3>
            </div>

            <div className="space-y-1">
              <label htmlFor="title" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                Course Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                defaultValue={editCourse.title}
                placeholder="e.g. Forklift Safety Certification"
                className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="description" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Description</label>
              <textarea
                id="description"
                name="description"
                rows={2}
                defaultValue={editCourse.description ?? ""}
                placeholder="Provide a brief overview of the course content..."
                className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-2.5 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="category_id" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Category</label>
                <select
                  id="category_id"
                  name="category_id"
                  defaultValue={editCourse.category_id ?? "none"}
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
                >
                  <option value="none">No Category</option>
                  {categories.map((category) => (<option key={category.id} value={category.id}>{category.name}</option>))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="estimated_duration" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Duration (Mins)</label>
                <input
                  id="estimated_duration"
                  name="estimated_duration"
                  type="number"
                  min="1"
                  defaultValue={editCourse.estimated_duration ?? ""}
                  placeholder="e.g. 45"
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="thumbnail_url" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Thumbnail Image URL</label>
              <input
                id="thumbnail_url"
                name="thumbnail_url"
                type="url"
                defaultValue={editCourse.thumbnail_url ?? ""}
                placeholder="https://example.com/course-thumbnail.jpg"
                className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 items-center pt-1">
              <div className="space-y-1">
                <label htmlFor="status" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Publishing Status</label>
                <select
                  id="status"
                  name="status"
                  defaultValue={normalizeCourseStatus(editCourse.status)}
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-medium text-zinc-800 transition-all focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10"
                >
                  <option value="Draft">Draft</option>
                  <option value="Published" disabled={!hasPackage}>
                    {hasPackage ? "Published" : "Published (requires SCORM)"}
                  </option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input id="featured" name="featured" type="checkbox" defaultChecked={editCourse.featured} className="peer sr-only" />
                  <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#009de0]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#009de0]" />
                </label>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-deep-navy">Featured</p>
                  <p className="text-[9px] font-medium text-zinc-400">Show on homepage</p>
                </div>
              </div>
            </div>

            {!hasPackage && (
              <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                ⚠ Upload a SCORM package to enable publishing
              </p>
            )}
          </div>

          {/* Right Column: SCORM Package Uploader & Release History */}
          <div className="lg:col-span-6 space-y-4 bg-zinc-50/70 p-5 rounded-2xl border border-zinc-200/80">
            <div className="border-b border-zinc-200/80 pb-2.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">Course Package</span>
                <h3 className="text-sm font-black uppercase tracking-wider text-deep-navy">SCORM & Release History</h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                hasPackage ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                {hasPackage ? `${editVersionCount} Release${editVersionCount > 1 ? 's' : ''}` : "No Package"}
              </span>
            </div>

            <ScormUploader
              courseId={editCourse.id}
              hasExistingPackage={hasPackage}
              onUploaded={handleScormUploaded}
            />

            <CourseVersionList versions={versionsForCurrentCourse} courseId={editCourse.id} />
          </div>
        </div>

        {/* Sticky Footer Bar: Cancel & Save Buttons */}
        <div className="sticky bottom-0 z-20 border-t border-zinc-200 bg-white/95 backdrop-blur-xs px-8 py-4 flex items-center justify-between shrink-0 shadow-lg">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            Course ID: {editCourse.id.substring(0, 13)}...
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="h-10 rounded-lg border border-zinc-200 bg-white px-6 text-[10px] font-black uppercase tracking-wider text-zinc-500 transition-all hover:border-zinc-300 hover:text-zinc-800 cursor-pointer shadow-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatePending}
              className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#009de0] px-6 text-[10px] font-black uppercase tracking-wider text-white transition-all hover:bg-[#007bb5] shadow-md shadow-[#009de0]/20 disabled:cursor-not-allowed disabled:bg-zinc-300"
            >
              {updatePending ? (
                <>
                  <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-r-lg border-l-4 border-primary-blue bg-deep-navy px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xl">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-blue animate-ping" />
          {toastMessage}
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-deep-navy p-6 text-white">
        <div className="pointer-events-none absolute right-0 bottom-0 h-40 w-80 bg-linear-to-br from-primary-blue/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-primary-blue">Course Administration</span>
            <h3 className="mt-1 text-lg font-black uppercase tracking-wider">Create a New Training Course</h3>
            <p className="mt-1 max-w-xl text-xs text-zinc-300">Add and maintain training courses across draft, published, and archived lifecycle stages.</p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex h-11 cursor-pointer items-center justify-center self-start whitespace-nowrap rounded-lg bg-primary-blue px-6 text-xs font-black uppercase tracking-widest text-white transition-all hover:-translate-y-0.5 hover:bg-[#007bb5] hover:shadow-lg md:self-auto"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Create New Course
          </button>
        </div>
      </div>

      {/* ─── Modal ─────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-[100] w-screen h-screen flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className={`max-h-[92vh] flex flex-col w-full ${isEditMode ? "max-w-5xl" : "max-w-2xl"} rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden`}>
            {/* Sticky Modal Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-8 pb-4 pt-6 bg-white z-10">
              <div>
                <h2 className="text-lg font-black uppercase tracking-wider text-deep-navy">
                  {isEditMode ? "Edit Course" : "Create New Course"}
                </h2>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  {isEditMode
                    ? "Update course details and manage SCORM packages"
                    : wizardStep === 1
                      ? "Step 1 — Fill in the course details"
                      : "Step 2 — Upload a SCORM training package"
                  }
                </p>
              </div>
              <button onClick={closeModal} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 transition-all hover:border-zinc-300 hover:text-zinc-600">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Step indicator (create mode only) */}
            {!isEditMode && renderStepIndicator()}

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto min-h-0">
              {isEditMode
                ? renderEditModal()
                : wizardStep === 1
                  ? renderWizardStep1()
                  : renderWizardStep2()
              }
            </div>
          </div>
        </div>
      )}

      {/* ─── Filters ───────────────────────────────────────────── */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:flex-row md:items-end">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search courses..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
          />
        </div>

        <div className="grid w-full gap-4 md:max-w-2xl md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="status-filter" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Publishing Status
            </label>
            <select
              id="status-filter"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value as "all" | LifecycleStatus)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
            >
              <option value="all">All Courses</option>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="category-filter" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── Course Table ──────────────────────────────────────── */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        {filteredCourses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/50">
                  <th className="py-3.5 px-6 text-[10px] font-black uppercase tracking-widest text-zinc-400">Course</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Category</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Duration</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status</th>
                  <th className="py-3.5 px-6 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredCourses.map((course) => {
                  const category = categories.find((item) => item.id === course.category_id) || course.category;
                  const status = normalizeCourseStatus(course.status);
                  const hasPackage = courseVersionCount(course.id) > 0;
                  return (
                    <tr key={course.id} className="transition-colors hover:bg-zinc-50/40 group">
                      {/* Course Thumbnail, Title & Star Toggle */}
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="relative flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 shadow-xs">
                            {course.thumbnail_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={course.thumbnail_url} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-[#00385a] to-[#002840] flex items-center justify-center p-1.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src="/images/logo-mark.png"
                                  alt="VMTS Seahorse"
                                  className="h-5 w-5 object-contain"
                                />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-black uppercase tracking-wider text-[#00385a] line-clamp-1">{course.title}</p>
                              <button
                                onClick={() => handleToggleFeatured(course)}
                                disabled={status === "Archived"}
                                title={status === "Archived" ? "Archived courses cannot be featured" : course.featured ? "Remove from featured" : "Mark as featured"}
                                className={`shrink-0 transition-transform active:scale-90 ${
                                  status === "Archived"
                                    ? "cursor-not-allowed text-zinc-200"
                                    : course.featured
                                      ? "cursor-pointer text-amber-400 hover:text-amber-500"
                                      : "cursor-pointer text-zinc-300 hover:text-amber-400 opacity-40 group-hover:opacity-100"
                                }`}
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill={course.featured ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </svg>
                              </button>
                            </div>
                            <p className="font-mono text-[10px] text-zinc-400 mt-0.5">ID: {course.id.substring(0, 8)}...</p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 text-xs font-bold text-zinc-600">
                        {category ? (
                          <div className="flex items-center gap-1.5">
                            <CategoryIcon name={category.icon} className="w-3.5 h-3.5 text-[#009de0] shrink-0" />
                            <span>{category.name}</span>
                          </div>
                        ) : (
                          <span className="text-zinc-400 font-medium">Uncategorized</span>
                        )}
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-4 text-xs font-medium text-zinc-500 whitespace-nowrap">
                        {formatDuration(course.estimated_duration)}
                      </td>

                      {/* Status Badge Only */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          status === "Published"
                            ? "border border-emerald-200/60 bg-emerald-50 text-emerald-700"
                            : status === "Draft"
                              ? "border border-[#009de0]/20 bg-[#009de0]/10 text-[#009de0]"
                              : "border border-zinc-200 bg-zinc-100 text-zinc-500"
                        }`}>
                          {status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(course)}
                            title="Edit course settings & SCORM packages"
                            className="h-8 px-3 rounded-lg border border-zinc-200 bg-white text-[10px] font-bold uppercase tracking-wider text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 transition-all cursor-pointer shadow-2xs"
                          >
                            Edit
                          </button>

                          <Link
                            href={`/admin/courses/${course.id}/requirements`}
                            title="Set mandatory course assignment rules by department or job title"
                            className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white text-[10px] font-bold uppercase tracking-wider text-zinc-600 hover:bg-zinc-50 hover:border-zinc-300 transition-all inline-flex items-center cursor-pointer shadow-2xs"
                          >
                            Assignment
                          </Link>

                          <Link
                            href={`/admin/courses/${course.id}/visibility`}
                            title="Restrict course visibility to specific users, departments, or titles"
                            className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white text-[10px] font-bold uppercase tracking-wider text-zinc-600 hover:bg-zinc-50 hover:border-zinc-300 transition-all inline-flex items-center cursor-pointer shadow-2xs"
                          >
                            Visibility
                          </Link>

                          {hasPackage && (
                            <Link
                              href={`/courses/${course.id}/play`}
                              target="_blank"
                              title="Test & preview SCORM course module"
                              className="h-8 px-2.5 rounded-lg border border-purple-200 bg-purple-50 text-[10px] font-bold uppercase tracking-wider text-purple-700 hover:bg-purple-100 transition-all inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                                <polygon points="5 3 19 12 5 21 5 3" />
                              </svg>
                              Test
                            </Link>
                          )}

                          <Link
                            href={`/admin/courses/${course.id}/progress`}
                            title="View trainee progress reports"
                            className="h-8 px-2.5 rounded-lg border border-[#009de0]/30 bg-[#009de0]/10 text-[10px] font-bold uppercase tracking-wider text-[#009de0] hover:bg-[#009de0]/20 transition-all inline-flex items-center cursor-pointer"
                          >
                            Progress
                          </Link>

                          {status === "Draft" && (
                            <>
                              <button
                                onClick={() => handleStatusChange(course, "Published")}
                                disabled={!hasPackage}
                                title={!hasPackage ? "Upload a SCORM package before publishing" : `Publish "${course.title}"`}
                                className={`h-8 rounded-lg border px-2.5 text-[10px] font-bold uppercase tracking-wider transition-all ${
                                  hasPackage
                                    ? "cursor-pointer border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                    : "cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300"
                                }`}
                              >
                                Publish
                              </button>
                              <button
                                onClick={() => handleStatusChange(course, "Archived")}
                                title="Archive course"
                                className="h-8 w-8 rounded-lg border border-zinc-200 bg-white text-zinc-400 hover:text-amber-600 hover:border-amber-200 hover:bg-amber-50 transition-all inline-flex items-center justify-center cursor-pointer shrink-0"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>
                              </button>
                            </>
                          )}

                          {status === "Published" && (
                            <>
                              <button
                                onClick={() => handleStatusChange(course, "Draft")}
                                title="Unpublish course back to Draft"
                                className="h-8 px-2.5 rounded-lg border border-amber-200 bg-amber-50 text-[10px] font-bold uppercase tracking-wider text-amber-700 hover:bg-amber-100 transition-all cursor-pointer"
                              >
                                Unpublish
                              </button>
                              <button
                                onClick={() => handleStatusChange(course, "Archived")}
                                title="Archive course"
                                className="h-8 w-8 rounded-lg border border-zinc-200 bg-white text-zinc-400 hover:text-amber-600 hover:border-amber-200 hover:bg-amber-50 transition-all inline-flex items-center justify-center cursor-pointer shrink-0"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>
                              </button>
                            </>
                          )}

                          {status === "Archived" && (
                            <>
                              <button
                                onClick={() => handleStatusChange(course, "Draft")}
                                title="Restore course to Draft status"
                                className="h-8 px-2.5 rounded-lg border border-[#009de0]/30 bg-[#009de0]/10 text-[10px] font-bold uppercase tracking-wider text-[#009de0] hover:bg-[#009de0]/20 transition-all cursor-pointer"
                              >
                                Restore
                              </button>
                              <button
                                onClick={() => handleDeleteArchivedCourse(course)}
                                title="Delete permanently"
                                className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-all inline-flex items-center justify-center cursor-pointer shrink-0"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 py-12 text-center">
            {courses.length === 0 ? (
              <>
                <p className="font-bold uppercase tracking-wide text-zinc-500">No courses created yet</p>
                <p className="mt-1 text-xs text-zinc-400">Use the &#34;Create New Course&#34; button above to add your first training course.</p>
              </>
            ) : (
              <p className="font-bold uppercase tracking-wide text-zinc-500">No courses found matching the current filters</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
