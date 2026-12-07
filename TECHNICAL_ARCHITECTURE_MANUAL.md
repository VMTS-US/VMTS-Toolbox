# 🛠️ VMTS Learning Center — Technical Architecture & Infrastructure Manual

This document provides a technical overview, database schema documentation, security design, and code architecture reference for the **Van Marcke Trade Supply (VMTS) Learning Center**.

---

## 📑 Table of Contents
1. [Architecture Blueprint & Technology Stack](#1-architecture-blueprint--technology-stack)
2. [Database Schema & Table Contracts](#2-database-schema--table-contracts)
3. [Authentication, OAuth & Security Middleware](#3-authentication-oauth--security-middleware)
4. [Storage Provider Abstraction Engine](#4-storage-provider-abstraction-engine)
5. [SCORM Proxy & Memory Eviction Engine](#5-scorm-proxy--memory-eviction-engine)
6. [SCORM CMI State Tracking & API Bridge](#6-scorm-cmi-state-tracking--api-bridge)
7. [Technical Course Lifecycle & Data Mutations](#7-technical-course-lifecycle--data-mutations)
8. [Environment Configuration & Deployment](#8-environment-configuration--deployment)
9. [Database Migrations & Maintenance](#9-database-migrations--maintenance)

---

## 1. Architecture Blueprint & Technology Stack

```
                   ┌─────────────────────────────────────────┐
                   │    Microsoft Entra ID (M365 OAuth 2.0)  │
                   └────────────────────┬────────────────────┘
                                        │ (PKCE Authorization Flow)
                                        v
┌───────────────────────────────────────────────────────────────────────────────┐
│                      Next.js 16 (App Router + Turbopack)                      │
│                                                                               │
│  ┌──────────────────────┐   ┌──────────────────────┐   ┌───────────────────┐  │
│  │ Trainee App Routes   │   │ Server Actions & API │   │ SCORM Proxy Route │  │
│  └──────────┬───────────┘   └──────────┬───────────┘   └─────────┬─────────┘  │
└─────────────┼──────────────────────────┼─────────────────────────┼────────────┘
              │                          │                         │
              v                          v                         v
┌───────────────────────────┐  ┌───────────────────┐  ┌────────────────────────┐
│ Supabase PostgreSQL DB    │  │ Brevo API Service │  │ SharePoint / S3 Engine │
│ (Profiles, Progress, RLS) │  │ (Invite Emails)   │  │ (SCORM Storage)        │
└───────────────────────────┘  └───────────────────┘  └────────────────────────┘
```

### Core Technologies
* **Framework**: Next.js 16.2 (App Router with Turbopack).
* **UI Engine**: React 19 + Tailwind CSS v4 + Phosphor Icons.
* **Database & Security**: Supabase PostgreSQL with Server-Side Row Level Security (RLS).
* **Authentication**: `@supabase/ssr` + Microsoft 365 Entra ID OAuth 2.0.
* **Hosting**: Netlify Edge Network.

---

## 2. Database Schema & Table Contracts

All database tables reside in Supabase PostgreSQL under the `public` schema.

```mermaid
erDiagram
    profiles ||--o{ user_course_progress : tracks
    courses ||--o{ course_versions : contains
    courses ||--o{ user_course_progress : tracks
    courses ||--o{ course_requirement_rules : defines
    categories ||--o{ courses : categorizes
```

### Table 1: `public.profiles`
```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  first_name TEXT,
  last_name TEXT,
  full_name TEXT,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'employee',
  department TEXT,
  job_title TEXT,
  manager TEXT,
  location TEXT,
  phone TEXT,
  employment_status TEXT NOT NULL DEFAULT 'Active',
  account_status TEXT NOT NULL DEFAULT 'Active',
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Table 2: `public.categories`
```sql
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Table 3: `public.courses`
```sql
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id),
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  estimated_duration INTEGER,
  course_type TEXT NOT NULL DEFAULT 'optional',
  featured BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Table 4: `public.course_versions`
```sql
CREATE TABLE public.course_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  version_number TEXT NOT NULL DEFAULT '1.0',
  scorm_version TEXT,
  scorm_file_path TEXT,
  launch_file TEXT,
  is_current BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Table 5: `public.user_course_progress`
```sql
CREATE TABLE public.user_course_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  course_version_id UUID REFERENCES public.course_versions(id),
  status TEXT NOT NULL DEFAULT 'In Progress',
  score NUMERIC,
  scorm_location TEXT,
  suspend_data TEXT,
  cmi_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);
```

### Table 6: `public.course_requirement_rules`
```sql
CREATE TABLE public.course_requirement_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL, -- 'everyone' | 'department' | 'job_title'
  target_value TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 3. Authentication, OAuth & Security Middleware

### Microsoft Entra ID OAuth Flow
1. Client initiates sign-in via `signInWithMicrosoft()` server action (`src/app/(login)/actions.ts`).
2. `@supabase/ssr` invokes `signInWithOAuth` targeting provider `azure` with scopes `email profile openid User.Read`.
3. User completes authentication on Microsoft Entra ID.
4. Microsoft redirects to `/auth/callback?code=...`.
5. Route handler (`src/app/auth/callback/route.ts`) exchanges code for session cookies and auto-provisions or links the user profile in `public.profiles`.

### Server Middleware Guards (`src/middleware.ts`)
Executes on every request before rendering:
* **Unauthenticated Guard**: Redirects unauthenticated requests to `/login`.
* **Account Status Guard**: Checks `employment_status` & `account_status`. If `Archived`, `Disabled`, or `Pending`, terminates session via `supabase.auth.signOut()` and redirects to `/login?error=deactivated`.
* **Admin Role Guard**: Verifies `profile.role === 'admin'` for all `/admin/*` routes. Redirects non-admins to `/`.

---

## 4. Storage Provider Abstraction Engine

All SCORM storage operations implement the `IScormStorageProvider` interface (`src/lib/scorm/storage/types.ts`).

```typescript
export interface IScormStorageProvider {
  name: StorageProviderType;
  uploadPackage(params: ScormStorageUploadParams): Promise<ScormStorageUploadResult>;
  getLaunchUrl(params: ScormLaunchUrlParams): string;
  deletePackage(scormFilePath: string): Promise<boolean>;
  getFileBuffer?(scormFilePath: string): Promise<ArrayBuffer>;
}
```

### SharePoint Implementation (`SharePointStorageProvider`)
Located in `src/lib/scorm/storage/sharepoint-provider.ts`:
* **Auth**: Uses OAuth 2.0 `client_credentials` grant with Entra ID to fetch a Microsoft Graph access token. Tokens are cached in memory until expiration (`cachedToken`).
* **Chunked Upload Session**:
  - Files $\le$ 4MB use direct Graph PUT (`/drives/{driveId}/root:/{path}:/content`).
  - Files > 4MB create an upload session (`/createUploadSession`) and stream data in **3.75MB chunks** (3,932,160 bytes).

---

## 5. SCORM Proxy & Memory Eviction Engine

Located in `src/app/scorm-content/[...path]/route.ts`.

### Same-Origin Proxying
SCORM packages contain HTML, JS, CSS, and media assets that must execute without cross-origin iframe security violations.
* The proxy route streams zip file contents directly to the browser.
* Sets appropriate headers: `Content-Type`, `Cache-Control: public, max-age=3600`, and `X-Frame-Options: SAMEORIGIN`.

### Memory Eviction Safeguard (LRU Eviction)
To prevent serverless memory overflow during peak concurrency:
```typescript
const zipCache = new Map<string, CachedZip>();
const MAX_CACHE_ENTRIES = 5; // Strict memory cap

function setZipCache(key: string, zip: JSZip) {
  if (zipCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = zipCache.keys().next().value;
    if (oldestKey) {
      zipCache.delete(oldestKey);
    }
  }
  zipCache.set(key, { zip, timestamp: Date.now() });
}
```

---

## 6. SCORM CMI State Tracking & API Bridge

### Client Bridge (`src/lib/scorm/api-bridge.ts`)
Provides window-level SCORM API adapters (`window.API` for SCORM 1.2 and `window.API_1484_11` for SCORM 2004).

* **SCORM 1.2 Data Mapping**:
  - `cmi.core.lesson_location` $\rightarrow$ `scormLocation`
  - `cmi.core.lesson_status` $\rightarrow$ `status` (`completed`, `passed`, `incomplete`)
  - `cmi.core.score.raw` $\rightarrow$ `score`
  - `cmi.suspend_data` $\rightarrow$ `suspendData`
* **SCORM 2004 Data Mapping**:
  - `cmi.location` $\rightarrow$ `scormLocation`
  - `cmi.completion_status` / `cmi.success_status` $\rightarrow$ `status`
  - `cmi.score.scaled` (multiplied by 100) $\rightarrow$ `score`

### Tracking API Endpoint (`/api/scorm/progress`)
* `GET`: Fetches current progress for active user & course.
* `POST`: Invokes `upsertUserCourseProgress()` in `src/lib/supabase-db.ts` to perform atomic database updates.

---

## 7. Technical Course Lifecycle & Data Mutations

```mermaid
sequenceDiagram
    participant Admin
    participant API as /api/scorm/upload
    participant Storage as SharePoint / S3
    participant DB as Supabase DB

    Admin->>API: POST ZIP File & courseId
    API->>API: validateScormPackage() (parse imsmanifest.xml)
    API->>Storage: uploadPackage() (chunked session)
    Storage-->>API: Returns storagePath
    API->>DB: UPDATE course_versions SET is_current = false
    API->>DB: INSERT INTO course_versions (is_current = true, version_number = v1.1)
    API-->>Admin: Returns updated version record
```

---

## 8. Environment Configuration & Deployment

### Required Production Environment Variables
```env
# Core & Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-secret-key>
NEXT_PUBLIC_SITE_URL=https://learning.vmts.com

# SCORM Storage Provider
SCORM_STORAGE_PROVIDER=sharepoint
SHAREPOINT_TENANT_ID=<tenant-guid>
SHAREPOINT_CLIENT_ID=<app-client-id>
SHAREPOINT_CLIENT_SECRET=<app-client-secret>
SHAREPOINT_SITE_ID=<site-id>
SHAREPOINT_DRIVE_ID=<drive-id>
SHAREPOINT_LIBRARY_PATH=/SCORM_Packages

# Email Invites
BREVO_API_KEY=<brevo-api-key>
EMAIL_FROM=Van Marcke Trade Supply <noreply@vmts.com>
```

---

## 9. Database Migrations & Maintenance

Migration files reside in `supabase/migrations/`:
* `20260807_add_scorm_bookmark_to_user_course_progress.sql`
* `20260810_create_directory_sync_log.sql`
* `20260812_add_icon_to_categories.sql`
* `20260831_create_course_requirement_rules.sql`
* `20260916_add_account_status_to_profiles.sql`

To apply new schema updates, execute the corresponding SQL file in the **Supabase SQL Editor** and notify PostgREST schema cache:
```sql
NOTIFY pgrst, 'reload schema';
```
