-- Migration: Add account_status and employment_status columns to public.profiles table if missing
-- Date: 2026-09-16

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Active',
ADD COLUMN IF NOT EXISTS employment_status TEXT NOT NULL DEFAULT 'Active',
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ;

-- Comment for schema documentation
COMMENT ON COLUMN public.profiles.account_status IS 'Status of employee portal account: Active | Pending | Disabled | Archived';
COMMENT ON COLUMN public.profiles.employment_status IS 'Status of employee employment: Active | Archived';
