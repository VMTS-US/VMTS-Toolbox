-- Migration: Add optional-by-default course requirement rules.
-- Additive only: does not alter existing courses, profiles, or progress rows.

CREATE TABLE IF NOT EXISTS public.course_requirement_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    target_type TEXT NOT NULL,
    target_value TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT course_requirement_rules_target_type_check
        CHECK (target_type IN ('department', 'job_title', 'everyone')),
    CONSTRAINT course_requirement_rules_target_value_check
        CHECK (
            (target_type = 'everyone' AND target_value IS NULL)
            OR (
                target_type IN ('department', 'job_title')
                AND NULLIF(BTRIM(target_value), '') IS NOT NULL
            )
        )
);

CREATE INDEX IF NOT EXISTS course_requirement_rules_course_id_idx
    ON public.course_requirement_rules (course_id);

CREATE INDEX IF NOT EXISTS course_requirement_rules_target_lookup_idx
    ON public.course_requirement_rules (target_type, LOWER(BTRIM(target_value)));

CREATE UNIQUE INDEX IF NOT EXISTS course_requirement_rules_unique_active_idx
    ON public.course_requirement_rules (
        course_id,
        target_type,
        LOWER(BTRIM(COALESCE(target_value, '')))
    )
    WHERE active = TRUE;

ALTER TABLE public.course_requirement_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read course requirement rules"
    ON public.course_requirement_rules;
CREATE POLICY "Authenticated users can read course requirement rules"
    ON public.course_requirement_rules
    FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Admins can manage course requirement rules"
    ON public.course_requirement_rules;
CREATE POLICY "Admins can manage course requirement rules"
    ON public.course_requirement_rules
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE public.profiles.role = 'admin'
              AND (
                  public.profiles.auth_user_id = auth.uid()
                  OR public.profiles.id = auth.uid()
              )
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE public.profiles.role = 'admin'
              AND (
                  public.profiles.auth_user_id = auth.uid()
                  OR public.profiles.id = auth.uid()
              )
        )
    );

DROP POLICY IF EXISTS "Service role can manage course requirement rules"
    ON public.course_requirement_rules;
CREATE POLICY "Service role can manage course requirement rules"
    ON public.course_requirement_rules
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

COMMENT ON TABLE public.course_requirement_rules IS
    'Optional course requirement rules matched dynamically by employee department or job title.';
