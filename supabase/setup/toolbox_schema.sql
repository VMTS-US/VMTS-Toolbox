-- VMTS Toolbox: database setup for a NEW Supabase project.
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run.
--
-- Access model:
--   * Signed-in users can only READ their own profile row (RLS below).
--   * All writes (sign-in provisioning, invites, role/status changes,
--     admin actions) go through the server using SUPABASE_SERVICE_ROLE_KEY,
--     which bypasses RLS. No client-side writes are allowed.

-- ---------------------------------------------------------------------------
-- profiles: one row per employee
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                uuid primary key default gen_random_uuid(),
  auth_user_id      uuid unique references auth.users (id) on delete set null,
  first_name        text,
  last_name         text,
  full_name         text,
  email             text not null,
  role              text not null default 'employee' check (role in ('employee', 'admin')),
  department        text,
  job_title         text,
  manager           text,
  location          text,
  phone             text,
  -- Active | Invited | Disabled | Archived (set by sign-in, invites and admin actions)
  employment_status text not null default 'Active',
  -- Active | Pending | Disabled | Archived (checked by src/middleware.ts)
  account_status    text not null default 'Active',
  is_active         boolean not null default true,
  last_synced_at    timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- The app always stores emails in lowercase and looks profiles up by email,
-- so one row per email keeps those lookups unambiguous.
create unique index if not exists profiles_email_key
  on public.profiles (lower(email))
  where email <> '';

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using (
    auth_user_id = auth.uid()
    or id = auth.uid()
    or lower(email) = lower(auth.jwt() ->> 'email')
  );

grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
