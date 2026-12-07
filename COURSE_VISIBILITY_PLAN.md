# Course Visibility Restrictions — Implementation Plan

> Created: 2026-10-08 | Status: Ready to implement

---

## The Problem (HR's Use Cases)

| Scenario | Example |
|---|---|
| Role-gated training | Manager training shouldn't appear in store employees' catalog |
| Succession planning | A promoted employee gets tasks only they should see |
| Department-only content | Safety training only visible to warehouse, not office staff |

---

## Key Design Decisions (Agreed)

- **Allowlist model**: Rules define WHO CAN see the course. No rules = visible to everyone (default, backward-compatible).
- **OR logic between rules**: If a user matches ANY rule, they can see the course.
- **Admins always see everything** regardless of visibility rules.
- **No Microsoft Graph permissions needed** — all data comes from Supabase.
- **Target types**: Department, Job Title, and Specific Person (by email — Option A).

### Option A (Specific Person — agreed approach)
- Admin types an email address manually (no autocomplete for people not yet in Supabase)
- Autocomplete suggestions come from existing `profiles` table for users who have already logged in
- Rule works immediately when that person logs in for the first time — no extra setup needed
- An optional **"Notify this person"** checkbox fires a notification email when the rule is saved

---

## Data Model

### New Supabase table: `course_visibility_rules`

```sql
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
```

### Logic: does a user match?

```
A course is visible to user U if:
  - The course has NO active visibility rules, OR
  - The user is an admin, OR
  - At least ONE active rule matches the user:
      target_type = 'department'  AND target_value = U.department  (case-insensitive)
      target_type = 'job_title'   AND target_value = U.job_title   (case-insensitive)
      target_type = 'user'        AND target_value = U.email       (case-insensitive)
```

---

## Implementation Steps

### Step 1 — Supabase Migration
- Create `course_visibility_rules` table (SQL above)
- Add RLS: admins have full access; employees can only read rules for courses they can see (or just keep it server-side only)

### Step 2 — TypeScript Types
Add to `src/lib/lms-types.ts`:

```typescript
export interface CourseVisibilityRule {
  id: string;
  course_id: string;
  target_type: 'department' | 'job_title' | 'user';
  target_value: string;
  active: boolean;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}
```

### Step 3 — DB Helper Functions
Add to `src/lib/supabase-db.ts`:

```typescript
// Returns Set of course IDs the user is allowed to see.
// Empty set = no restrictions exist = show all courses.
export async function getUserVisibleCourseIds(
  userId: string
): Promise<{ restricted: boolean; visibleIds: Set<string> }>

// CRUD for admin panel
export async function getVisibilityRulesForCourse(courseId: string): Promise<CourseVisibilityRule[]>
export async function addVisibilityRule(rule: {...}): Promise<CourseVisibilityRule>
export async function deleteVisibilityRule(ruleId: string): Promise<void>
```

Update `getCourses()` to accept optional `userId` and filter out courses the user can't see.

### Step 4 — Catalog Pages
- Thread the current user's profile ID into `getCourses()` calls on all catalog/listing server components
- Course detail page: if user can't see the course, return 404 (not 403 — don't reveal the course exists)

### Step 5 — Admin UI (Visibility Tab)
New tab on the course settings/edit page alongside existing content:

```
[ Visibility ]

  ○ Visible to everyone (default)
  ● Restricted — only visible to:

  [ + Add rule ]
    ┌─────────────────┬──────────────────────────────┐
    │ Department      │ [ Management              ▾] │
    │ Job Title       │ [ Store Manager           ▾] │  ← suggestions from profiles
    │ Specific Person │ [ type email or name...    ] │  ← autocomplete from profiles,
    └─────────────────┴──────────────────────────────┘    free-type for new employees

  Current rules:
    🏢 Department: Management                [Remove]
    👤 Jake Schmidt — jschmidt@vmts.com     [Remove]
```

- When a "Specific Person" rule is saved → optional **"Notify this person by email"** checkbox
- Email reuses existing notification template ("A training has been made available to you — log in to view it")

### Step 6 — Email Notification (Optional, for Specific Person rules)
- Reuse existing `email.ts` infrastructure (Brevo)
- No new template needed — adapt the existing course notification template
- Handles case where person hasn't logged in yet (email says "log in to the Learning Center to see your assigned training")

---

## What Does NOT Change

- Authentication / middleware
- SCORM player
- Progress tracking
- Category system
- `course_requirement_rules` (required courses feature)
- Microsoft / SharePoint integration

---

## Risk Assessment

| Risk | Verdict |
|---|---|
| Existing courses break | ✅ None — no rules = visible to everyone |
| Admin loses access to a course | ✅ None — admins bypass all visibility checks |
| Performance | ✅ Low — one extra indexed query per page load |
| User guesses hidden course URL | ✅ Returns 404, not 401 — course existence not revealed |
| Rollback | ✅ Drop the table + remove the filter from getCourses() |

---

## Files to Touch

| File | Change |
|---|---|
| Supabase (SQL) | Add `course_visibility_rules` table |
| `src/lib/lms-types.ts` | Add `CourseVisibilityRule` type |
| `src/lib/supabase-db.ts` | Add `getUserVisibleCourseIds()`, update `getCourses()` |
| `src/app/(main)/...` catalog pages | Pass `userId` to `getCourses()` |
| `src/app/admin/courses/[id]/...` | Add Visibility tab + rule CRUD UI |
| `src/lib/email.ts` | Minor copy tweak for visibility notification |

---

## Notes for Next Session

- **Microsoft Graph NOT needed** — all user data (dept, job title, email) is in Supabase `profiles`
- **`EMPLOYEE_API_URL` is blank** in `.env.local` — directory sync not configured. Autocomplete will only show existing LMS users. New employees can still be targeted by manually typing their email.
- Start with `/plan` command in next session to walk through step by step, or go straight to Step 1 (Supabase migration).
