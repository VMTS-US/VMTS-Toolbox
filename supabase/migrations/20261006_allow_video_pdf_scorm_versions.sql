-- Migration: Allow non-SCORM format labels (e.g. 'Video (Native)', 'PDF Document') in course_versions
-- Drops existing check constraint on scorm_version column if present.

DO $$
BEGIN
    ALTER TABLE public.course_versions DROP CONSTRAINT IF EXISTS course_versions_scorm_version_check;
    ALTER TABLE public.course_versions DROP CONSTRAINT IF EXISTS course_versions_scorm_check;
    ALTER TABLE public.course_versions DROP CONSTRAINT IF EXISTS course_versions_scorm_type_check;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;
