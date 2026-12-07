-- Migration: Add SCORM Bookmark & Resume Fields to user_course_progress

CREATE TABLE IF NOT EXISTS public.user_course_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    course_version_id UUID REFERENCES public.course_versions(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'In Progress', -- 'In Progress', 'Completed', 'Failed'
    score NUMERIC(5,2),
    scorm_location TEXT,
    suspend_data TEXT,
    cmi_data JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, course_id)
);

-- Add columns if user_course_progress table already exists
ALTER TABLE public.user_course_progress ADD COLUMN IF NOT EXISTS course_version_id UUID REFERENCES public.course_versions(id) ON DELETE SET NULL;
ALTER TABLE public.user_course_progress ADD COLUMN IF NOT EXISTS scorm_location TEXT;
ALTER TABLE public.user_course_progress ADD COLUMN IF NOT EXISTS suspend_data TEXT;
ALTER TABLE public.user_course_progress ADD COLUMN IF NOT EXISTS cmi_data JSONB DEFAULT '{}'::jsonb;
