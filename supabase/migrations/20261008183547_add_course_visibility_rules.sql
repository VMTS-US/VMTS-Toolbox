create table course_visibility_rules (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references courses(id) on delete cascade,
  target_type  text not null check (target_type in ('department', 'job_title', 'user')),
  target_value text not null,   -- dept name, job title string, or email address
  active       boolean not null default true,
  created_by   uuid references profiles(id),
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

create index on course_visibility_rules(course_id);
create index on course_visibility_rules(active);

alter table course_visibility_rules enable row level security;

create policy "Admins have full access to course_visibility_rules"
on course_visibility_rules
for all
using (
  exists (
    select 1 from profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

create policy "Users can view course_visibility_rules"
on course_visibility_rules
for select
using (true);
