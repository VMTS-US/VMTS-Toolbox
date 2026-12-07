# 📘 Van Marcke Learning Center — Training Manager Handoff Guide

Welcome to the **Van Marcke Trade Supply (VMTS) Learning Center**! This guide serves as your comprehensive operational manual for managing courses, tracking employee progress, publishing training packages, and administering the portal.

> 💡 **Quick Reference**: For a dedicated step-by-step guide with flowchart options for creating courses and uploading SCORM packages (now vs. later), see [COURSE_CREATION_FLOW_GUIDE.md](file:///Users/jakeschmidt/Desktop/Internal-Learning-Center/COURSE_CREATION_FLOW_GUIDE.md).

---

## 📑 Table of Contents
1. [Overview & Platform Architecture](#1-overview--platform-architecture)
2. [Core Administrator Workflows](#2-core-administrator-workflows)
   - [Workflow A: Course Lifecycle (Creation → Publishing → Archiving)](#workflow-a-course-lifecycle-creation--publishing--archiving)
   - [Workflow B: SCORM Package Upload & Versioning](#workflow-b-scorm-package-upload--versioning)
   - [Workflow C: Mandatory Training & Job-Role Assignments](#workflow-c-mandatory-training--job-role-assignments)
   - [Workflow D: Employee Onboarding & User Administration](#workflow-d-employee-onboarding--user-administration)
   - [Workflow E: Homepage Hero Banner Customization](#workflow-e-homepage-hero-banner-customization)
3. [Trainee / Learner Experience Flows](#3-trainee--learner-experience-flows)
4. [SCORM Content Creation & Export Best Practices](#4-scorm-content-creation--export-best-practices)
5. [Reporting & Analytics Reference](#5-reporting--analytics-reference)
6. [Troubleshooting & FAQs](#6-troubleshooting--faqs)

---

## 1. Overview & Platform Architecture

The VMTS Learning Center is an enterprise learning management system designed for seamless internal training delivery:
- **SSO Authentication**: Employees sign in using their official **Microsoft 365** credentials via single sign-on.
- **Auto-Onboarding**: New employees are automatically provisioned in the directory upon first sign-in.
- **SCORM Engine**: Supports **SCORM 1.2** and **SCORM 2004** interactive zip packages (Articulate Storyline, Adobe Captivate, iSpring, etc.).
- **Progress Tracking**: Real-time tracking of completions, quiz scores, attempt counts, and saved bookmarks.

---

## 2. Core Administrator Workflows

```mermaid
flowchart TD
    A[Create New Course Shell] --> B[Upload SCORM Zip Package]
    B --> C[Assign Mandatory Job-Roles & Departments]
    C --> D[Publish Course to Catalog]
    D --> E[Trainees Complete Interactive Training]
    E --> F[Review Analytics & Roster Progress]
    D -. Replace Package .-> G[Upload New Version v1.1]
    D -. Retire Course .-> H[Archive Course]
```

### Workflow A: Course Lifecycle (Creation → Publishing → Archiving)

#### Step 1: Draft Creation
1. Navigate to **Admin Dashboard** → [**Course Manager**](file:///Users/jakeschmidt/Desktop/Internal-Learning-Center/src/app/admin/courses/page.tsx).
2. Click **"+ Add New Course"**.
3. Fill in the primary details:
   - **Title**: e.g., *Logging Out Of a Cash Drawer*.
   - **Category**: Select the topic area (Counter Sales, Safety, Systems, etc.).
   - **Estimated Duration**: e.g., `30 min`.
   - **Thumbnail Image URL**: Paste a direct image web link (`https://...` ending in `.png`, `.jpg`, or `.webp`) for the course card cover *(if left blank, a branded Van Marcke Deep Navy banner with the official Seahorse logo mark is used automatically)*.
   - **Description**: Overview of learning objectives.
4. Click **Save Course**. The course is created in **Draft** state.

#### Step 2: Publishing
- Once a SCORM zip package is uploaded (see Workflow B), click **Publish Course**.
- Published courses immediately appear in the **All Courses Catalog** and on the **Homepage**.

#### Step 3: Archiving / Retirement
- When a course is outdated, click **Archive Course**.
- Archived courses are removed from the active catalog so trainees cannot start them, but historical learner progress and completion records are preserved for auditing.

---

### Workflow B: SCORM Package Upload & Versioning

1. Go to **Course Manager** → Click on the course title → Select **Versions / Packages**.
2. Click **Upload SCORM Zip**.
3. Select your `.zip` package exported from your authoring tool (Storyline/Captivate).
4. The system validates the manifest (`imsmanifest.xml`) and extracts the launch file automatically (e.g. `index.html` or `index_scorm.html`).
5. **Testing SCORM Modules Before Publishing**:
   - Click the purple **`TEST`** button directly on the course row in **Course Manager** (or open **Edit** $\rightarrow$ **Versions / Packages** $\rightarrow$ **Preview & Test**).
   - This opens an interactive test window where admins can navigate slides, complete quizzes, and verify SCORM behavior safely in **Draft** mode before publishing to trainees!
6. **Version Control**:
   - Every upload creates a clean version snapshot (e.g., `v1.0`, `v1.1`).
   - If a course update is required, simply upload the new `.zip`. Trainees with existing bookmarks will resume seamlessly.

---

### Workflow C: Mandatory Training & Job-Role Assignments

1. Go to **Course Manager** → Click on the course title → Select **Requirements Matrix**.
2. Define assignment rules:
   - **Assign by Department**: e.g. *Counter Sales*, *Warehouse*, *Management*.
   - **Assign by Job Title**: e.g. *Counter Associate*, *Branch Manager*.
   - **Assign All Employees**: Check to mark as mandatory company-wide.
3. Save changes.
4. **Trainee Impact**: Assigned courses automatically display a prominent red **`REQUIRED`** pill badge on the trainee's homepage and course catalog.

---

### Workflow D: Employee Onboarding & User Administration

1. Navigate to **Admin Dashboard** → [**Trainees Directory**](file:///Users/jakeschmidt/Desktop/Internal-Learning-Center/src/app/admin/users/page.tsx).
2. **Automatic Provisioning**:
   - Employees sign in via Microsoft 365. Their name, email, department, and job title are populated automatically.
3. **Manual Invitations**:
   - Click **Invite Employee** → Enter work email address.
   - An invitation email will be dispatched with sign-in instructions.
4. **Role Administration**:
   - Promote staff to **Admin** role or revert to **Employee** via the inline Role dropdown.
5. **Deactivation**:
   - If an employee leaves or changes roles, click **Disable Access** to block portal access.

---

### Workflow E: Homepage Hero Banner Customization

1. Navigate to **Admin Dashboard** → [**Banner Editor**](file:///Users/jakeschmidt/Desktop/Internal-Learning-Center/src/app/admin/hero/page.tsx).
2. Customize the homepage banner:
   - **Top Badge**: e.g. *VMTS Internal Training Portal*.
   - **Headline & Subtitle**: Update featured text and messaging.
   - **Theme & Accent Colors**: Select Van Marcke Blue, Cyan, Orange, or White accents.
   - **Primary & Secondary CTAs**: Configure button text and destination links.
3. **Live Visual Preview**: Review changes in real time in the preview mockup card.
4. Click **Publish Hero Changes** (the button activates only when unsaved changes exist).

---

## 3. Trainee / Learner Experience Flows

1. **Sign In**: Trainee clicks **Sign In** → Authenticates via Microsoft 365 SSO.
2. **Dashboard Overview**:
   - Views their **Training Activity Summary Bar** (Completions & In-Progress count).
   - Identifies assigned **`REQUIRED`** courses highlighted on the homepage.
3. **Course Catalog Filtering**:
   - Trainees click category pills (e.g. *Counter Sales*, *Required*) to filter courses on the page without losing context.
4. **Course Page & Player**:
   - Trainee opens a course page → Sees **Requirement Status** (*Required for your role* or *Optional*).
   - Clicks **Start Training** / **Resume Training** → Interactive module opens in full-screen player.
   - SCORM engine automatically saves progress, bookmarks, and quiz scores upon exit.

---

## 4. SCORM Content Creation & Export Best Practices

When building course modules in eLearning authoring tools (Articulate Storyline, Adobe Captivate, iSpring Suite, etc.), follow these export recommendations for optimal compatibility:

1. **SCORM Standard**: Export as **SCORM 1.2** or **SCORM 2004 (4th Edition)**.
2. **Tracking & Completion Settings**:
   - Set tracking to **"Track using quiz result"** or **"Track using number of slides viewed"** (e.g. 80-100%).
   - Report Status to LMS as **Passed/Incomplete** or **Completed/Incomplete**.
3. **Zip Packaging**:
   - Export directly as a standard `.zip` file archive.
   - Ensure the root of the `.zip` archive contains `imsmanifest.xml` directly (do not place all content inside an extra nested subfolder before zipping).
4. **Mobile & Player Settings**:
   - Enable **HTML5 Output** with responsive sizing so slides scale cleanly on tablets and desktop browsers.
   - Include an explicit **"Exit Course"** button inside your slides to trigger a clean SCORM state commit when trainees finish.

---

## 5. Reporting & Analytics Reference

From the Admin Dashboard:
- **Overview Metrics**: Active Learners count, Total SCORM Completions, In-Progress count, and Overall Completion Rate.
- **Per-Course Roster**: Click **View Roster & Progress** on any course to open the interactive roster table. Filter learners by status (**All**, **In Progress**, **Completed**) or search by employee name, email, department, or job title.
- **Per-Employee Transcript**: Open **Trainees Directory** → Click **View Progress** next to any employee to view their full individual training transcript.

---

## 6. Troubleshooting & FAQs

| Question / Issue | Solution / Recommended Action |
| :--- | :--- |
| **A trainee signed in but doesn't see required courses.** | Check their Department or Job Title in the Trainees Directory. Ensure it matches the rules set in the course Requirements Matrix. |
| **SCORM package fails to upload.** | Confirm the file is a valid `.zip` and that `imsmanifest.xml` is in the root directory of the archive. |
| **Learner's bookmark didn't save.** | Ensure the trainee closed the SCORM player using the "Exit Course" button or player controls to allow final commit payload to transmit. |
| **How do I grant another manager admin access?** | Go to **Trainees Directory**, search for the user, and change their Role dropdown from `Employee` to `Admin`. |

---

*Document prepared for VMTS Training Manager Handoff.*

