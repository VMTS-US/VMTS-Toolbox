# 🚀 VMTS Learning Center — Pre-Launch Verification & Acceptance Test Plan

This document provides a step-by-step Quality Assurance (QA) and UAT (User Acceptance Testing) test plan to validate all core functionality, security rules, administrative controls, and learner flows before deploying the **VMTS Learning Center** to the production environment.

---

## 📑 Test Plan Overview

| Section | Target Area | Estimated Time | Objective |
| :--- | :--- | :--- | :--- |
| **Section 1** | Pre-Flight Environment Checks | 5 mins | Verify environment variables, database state, and cloud storage connection |
| **Section 2** | Trainee & Learner Experience | 15 mins | Validate SSO authentication, course catalog filtering, and SCORM playback |
| **Section 3** | Admin Dashboard & Course Ops | 15 mins | Test category creation, course publishing, SCORM versioning, and rules matrix |
| **Section 4** | Directory Sync & HR Automation | 10 mins | Test background employee sync, role updates, and automated offboarding |
| **Section 5** | Branding & CMS Manager | 5 mins | Verify Hero banner live updates and dark mode / responsive styling |
| **Section 6** | Audit, Analytics & Reporting | 5 mins | Test course rosters, learner transcripts, and export accuracy |
| **Section 7** | Security & Access Control | 5 mins | Verify route protection, permissions, and non-admin restrictions |

---

## Section 1: Pre-Flight Environment & Infrastructure Verification

- [ ] **1.1 Database Connection**: Ensure Supabase database migrations are applied and tables (`profiles`, `courses`, `scorm_packages`, `scorm_tracking`, `categories`, `directory_sync_log`) are present.
- [ ] **1.2 Netlify Environment Variables Audit**:
  - **Core App & Database (Required)**:
    - `NEXT_PUBLIC_SUPABASE_URL` (Supabase Project URL)
    - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase Public Key)
    - `SUPABASE_SERVICE_ROLE_KEY` (Supabase Secret Admin Key)
    - `NEXT_PUBLIC_SITE_URL` (Canonical Production URL, e.g., `https://learning.vmts.com`)
  - **SCORM Package Storage Provider (`SCORM_STORAGE_PROVIDER=sharepoint` or `s3`)**:
    - *For SharePoint*: `SHAREPOINT_TENANT_ID`, `SHAREPOINT_CLIENT_ID`, `SHAREPOINT_CLIENT_SECRET`, `SHAREPOINT_SITE_ID`, `SHAREPOINT_DRIVE_ID`, `SHAREPOINT_LIBRARY_PATH`
    - *For AWS S3 / R2*: `SCORM_STORAGE_ENDPOINT`, `SCORM_STORAGE_ACCESS_KEY_ID`, `SCORM_STORAGE_SECRET_ACCESS_KEY`, `SCORM_STORAGE_BUCKET_NAME`, `NEXT_PUBLIC_SCORM_STORAGE_PUBLIC_URL`
  - **Transactional Invite Emails**:
    - `BREVO_API_KEY` (Brevo API Key)
    - `EMAIL_FROM` (e.g. `Van Marcke Trade Supply <noreply@vmts.com>`)
  - **HR Employee Directory Auto-Sync (Optional)**:
    - `EMPLOYEE_API_URL` & `EMPLOYEE_API_KEY`
- [ ] **1.3 Production Build Check**: Run `npm run build` to confirm zero TypeScript, lint, or Turbopack bundling errors.

---

## Section 2: Trainee & Learner Experience Tests

### Test Case 2.1: Microsoft 365 Single Sign-On (SSO)
1. Navigate to the login page (`/login`).
2. Click **"Sign In with Microsoft 365"**.
3. Authenticate with a test `@vmts.com` Microsoft account.
- **Expected Result**: Successfully redirected to the main dashboard (`/`). Profile automatically populated with email, first name, last name, and department.

### Test Case 2.2: Course Catalog & Category Filtering
1. On the main catalog (`/courses`), click category filter pills (*Counter Sales*, *Safety*, *Required*).
2. Search for a course by title using the search bar.
- **Expected Result**: Courses filter dynamically without full page reloads. Clear "No courses found" state if query matches nothing.

### Test Case 2.3: Course Detail & Mandatory Badging
1. Find a course marked mandatory for your job title or department.
2. Open the course page (`/courses/[courseSlug]`).
- **Expected Result**: Red **`REQUIRED`** pill badge is visible. Description, duration, category tag, and module count display correctly.

### Test Case 2.4: SCORM Module Launch & Progress Bookmarking
1. Click **"Start Training"** (or **"Resume Training"**).
2. Interact with the SCORM package (advance 3-4 slides, answer a quiz question).
3. Exit the player via the "Exit Course" button.
4. Re-open the course player.
- **Expected Result**: Player launches in full-screen mode cleanly. Bookmark saves and player prompts/resumes at the exact slide where you left off. Status in dashboard reflects *In Progress*.

### Test Case 2.5: Course Completion & Quiz Scoring
1. Complete all slides and final quiz in a test course package.
2. Exit the player.
- **Expected Result**: Course status changes to **`COMPLETED`**. Score, completion timestamp, and pass status are updated immediately on the learner's profile and overview bar.

---

## Section 3: Admin Dashboard & Course Operations

### Test Case 3.1: Sidebar Navigation Order Verification
1. Access the Admin Portal (`/admin`).
2. Inspect the left sidebar.
- **Expected Result**: Navigation links appear in order: **Overview** $\rightarrow$ **Categories** $\rightarrow$ **Course Manager** $\rightarrow$ **Trainees** $\rightarrow$ **Banner Editor**.

### Test Case 3.2: Category Management
1. Click **Categories** (`/admin/categories`).
2. Create a new category (e.g., *Warehouse Safety*). Edit name & icon; then click Save.
- **Expected Result**: Category appears immediately in the table and becomes selectable during course creation.

### Test Case 3.3: Course Shell Creation & SCORM Upload
1. Click **Course Manager** (`/admin/courses`) $\rightarrow$ Click **"+ Add New Course"**.
2. Enter title, description, category, and estimated duration. Click **Save Course** (Draft status).
3. Open **Versions / Packages** tab $\rightarrow$ Upload a SCORM `.zip` package.
- **Expected Result**: Manifest (`imsmanifest.xml`) is validated, zip extracted, launch path identified (e.g., `index.html`), and package listed as `v1.0`.

### Test Case 3.4: SCORM Package Versioning (v1.0 → v1.1)
1. Upload a revised `.zip` package to the same course.
- **Expected Result**: System creates `v1.1` snapshot. Existing learner progress and historical completion records remain intact.

### Test Case 3.5: Job-Role & Department Requirement Matrix
1. Open course $\rightarrow$ Select **Requirements Matrix**.
2. Check specific departments (e.g., *Counter Sales*) or job titles (e.g., *Counter Associate*).
3. Save changes. Log in as an employee matching that role.
- **Expected Result**: Course now displays the **`REQUIRED`** pill for matching employees, but remains optional for non-matching roles.

---

## Section 4: HR Directory Sync & Automated Onboarding

### Test Case 4.1: Manual Directory Sync Execution
1. Open **Trainees Directory** (`/admin/users`).
2. Click **"Run Directory Sync Now"**.
- **Expected Result**: Sync status modal displays progress. Fetches employees from HR API, creates new user profiles in *Active* state, and updates existing records.

### Test Case 4.2: Offboarding / Deprecated Account Archiving
1. Ensure an employee email is removed from the mock/live HR API list.
2. Re-run Directory Sync.
- **Expected Result**: Employee profile status transitions to **`Archived`** (`is_active = false`), blocking further portal logins while preserving past completion transcripts.

### Test Case 4.3: Automated Email Invitations (Brevo Integration)
1. In Trainees Directory, click **"Invite Employee"**.
2. Enter a test email address and submit.
- **Expected Result**: Branded HTML invitation email arrives in inbox with direct M365 sign-in link and VMTS header styling.

---

## Section 5: Branding & CMS Hero Manager

### Test Case 5.1: Live Banner Customization & Dirty State Sync
1. Open **Banner Editor** (`/admin/hero`).
2. Change headline text, subtitle, and background theme (e.g., *Dark Navy*).
3. Note that the **Publish Hero Changes** button lights up (*isDirty = true*).
4. Click **Publish Hero Changes**.
- **Expected Result**: Success banner appears. Button disables (*isDirty = false*). Homepage hero banner updates instantly to reflect new text and colors.

---

## Section 6: Audit, Analytics & Reporting

### Test Case 6.1: Course Completion Roster
1. Navigate to **Course Manager** $\rightarrow$ Click **"View Roster & Progress"** for an active course.
- **Expected Result**: Displays list of all enrolled trainees, attempt counts, last active timestamps, quiz scores, and completion state (`Not Started`, `In Progress`, `Completed`).

### Test Case 6.2: Trainee Individual Transcript
1. Go to **Trainees Directory** $\rightarrow$ Search for an employee $\rightarrow$ Click **"View Progress"**.
- **Expected Result**: Full employee transcript renders, showing assigned required courses, completed modules, scores, and dates achieved.

---

## Section 7: Security, RBAC & Route Protection

### Test Case 7.1: Non-Admin Access Restrictions
1. Log in as a standard learner (role = `employee`).
2. Attempt to navigate directly to `/admin` or `/admin/courses`.
- **Expected Result**: Request is intercepted by Middleware; user is redirected to `/` with an access denied message.

### Test Case 7.2: Unauthenticated Route Protection
1. Log out or open an Incognito window.
2. Try visiting `/courses` or `/profile`.
- **Expected Result**: Redirected automatically to `/login`.

---

## 🎯 Final Sign-Off Criteria

- [ ] All 7 sections tested with 100% pass rate.
- [ ] Zero unhandled errors in browser console or server logs.
- [ ] Database backup taken prior to production DNS update.
- [ ] Sign-off approved by VMTS Training Manager / IT Lead.

**Tester Name**: __________________________  
**Date Tested**: __________________________  
**Pass / Fail Status**: [  ] PASS   [  ] FAIL  
