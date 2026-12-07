-- Migration: Create directory_sync_log table for tracking automated directory sync runs
-- Run this in Supabase Dashboard → SQL Editor

CREATE TABLE IF NOT EXISTS public.directory_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'running',          -- running | completed | failed
    total_fetched INTEGER DEFAULT 0,
    created_count INTEGER DEFAULT 0,
    updated_count INTEGER DEFAULT 0,
    archived_count INTEGER DEFAULT 0,
    error_message TEXT,
    triggered_by TEXT DEFAULT 'cron'                  -- cron | manual
);

-- Index for quick dashboard lookups (latest sync first)
CREATE INDEX IF NOT EXISTS idx_directory_sync_log_started_at
    ON public.directory_sync_log (started_at DESC);

-- RLS: Only service_role can write; authenticated admins can read
ALTER TABLE public.directory_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read sync logs"
    ON public.directory_sync_log
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow service role full access to sync logs"
    ON public.directory_sync_log
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
