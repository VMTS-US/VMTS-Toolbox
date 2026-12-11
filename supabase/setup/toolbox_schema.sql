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

-- ===========================================================================
-- Tools, favorites, usage and access requests
-- Added 2026-12-09. Re-running this file is safe: it only creates what's missing.
-- All reads and writes go through the server (service role) after it checks
-- who is signed in, so these tables have RLS on and no policies.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- tools: every tool and quick link on the dashboard (managed in /admin/tools)
-- ---------------------------------------------------------------------------
create table if not exists public.tools (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique,                 -- stable key, used by the starter data
  name                 text not null check (length(btrim(name)) between 1 and 80),
  description          text not null default '' check (length(description) <= 200),
  url                  text check (url is null or url ~* '^https?://'),
  kind                 text not null default 'tool' check (kind in ('tool', 'link')),
  section              text not null default 'Everyone' check (length(btrim(section)) between 1 and 60),
  icon                 text not null default 'wrench',
  status               text not null default 'live' check (status in ('live', 'coming_soon', 'retired')),
  network_only         boolean not null default true,       -- only opens on the company network or VPN
  audience_departments text[] not null default '{}',         -- empty = everyone
  sort_order           integer not null default 0,
  revision             integer not null default 1,           -- bumped on every edit (stops two admins overwriting each other)
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  updated_by           uuid references public.profiles (id) on delete set null,
  -- a live tool needs somewhere to go
  constraint tools_live_needs_url check (status <> 'live' or url is not null)
);

create index if not exists idx_tools_section_order on public.tools (section, sort_order);

alter table public.tools enable row level security;
grant all on public.tools to service_role;

-- ---------------------------------------------------------------------------
-- tool_favorites: tools a person has pinned to the top of their dashboard
-- ---------------------------------------------------------------------------
create table if not exists public.tool_favorites (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  tool_id    uuid not null references public.tools (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, tool_id)
);

alter table public.tool_favorites enable row level security;
grant all on public.tool_favorites to service_role;

-- ---------------------------------------------------------------------------
-- tool_visits: when each person last opened each tool, and how often
-- (powers "Recently used" and the usage numbers on /admin)
-- ---------------------------------------------------------------------------
create table if not exists public.tool_visits (
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  tool_id      uuid not null references public.tools (id) on delete cascade,
  use_count    integer not null default 1,
  last_used_at timestamptz not null default now(),
  primary key (profile_id, tool_id)
);

create index if not exists idx_tool_visits_recent on public.tool_visits (profile_id, last_used_at desc);

alter table public.tool_visits enable row level security;
grant all on public.tool_visits to service_role;

-- Count one open of a tool (insert or bump in a single statement).
create or replace function public.record_tool_visit(p_profile_id uuid, p_tool_id uuid)
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.tool_visits (profile_id, tool_id)
  values (p_profile_id, p_tool_id)
  on conflict (profile_id, tool_id)
  do update set use_count = public.tool_visits.use_count + 1, last_used_at = now();
$$;

revoke all on function public.record_tool_visit(uuid, uuid) from public, anon, authenticated;
grant execute on function public.record_tool_visit(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- access_requests: "I need a tool I can't see" (handled in /admin/requests)
-- ---------------------------------------------------------------------------
create table if not exists public.access_requests (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  tool_id     uuid references public.tools (id) on delete set null,   -- optional, for later
  message     text not null check (length(btrim(message)) between 1 and 1000),
  status      text not null default 'open' check (status in ('open', 'done', 'declined')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);

create index if not exists idx_access_requests_status on public.access_requests (status, created_at desc);

alter table public.access_requests enable row level security;
grant all on public.access_requests to service_role;

-- ===========================================================================
-- Department groups
-- Added 2026-12-11. Safe to re-run.
-- Microsoft 365 department names aren't standardized ("IT" and "IT USA",
-- "TEC Mesa" for a store), so groups gather them under one name. A tool's
-- audience_departments can name a group ("IT") or a single department ("IT USA").
-- ===========================================================================
create table if not exists public.department_groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(btrim(name)) between 1 and 60),
  departments  text[] not null default '{}',     -- exact Microsoft 365 department names
  match_prefix text check (match_prefix is null or length(btrim(match_prefix)) between 1 and 40),
                                                 -- also every department starting with this word, e.g. 'TEC'
  revision     integer not null default 1,       -- bumped on every edit (stops two admins overwriting each other)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id) on delete set null
);

create unique index if not exists department_groups_name_key on public.department_groups (lower(btrim(name)));

alter table public.department_groups enable row level security;
grant all on public.department_groups to service_role;
