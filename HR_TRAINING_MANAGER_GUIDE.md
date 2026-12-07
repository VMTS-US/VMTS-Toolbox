# 📘 VMTS Learning Center — HR & Training Manager Operational Guide

Welcome to the **Van Marcke Trade Supply (VMTS) Learning Center**! This guide serves as your everyday operational manual for creating courses, managing mandatory training rules, tracking employee progress, and administering the portal.

---

## 📑 Table of Contents
1. [Portal Overview](#1-portal-overview)
2. [Managing Courses & Content](#2-managing-courses--content)
3. [SCORM Course Package Uploads & Version Updates](#3-scorm-course-package-uploads--version-updates)
4. [Setting Mandatory Training Rules](#4-setting-mandatory-training-rules)
5. [Employee Onboarding & Directory Management](#5-employee-onboarding--directory-management)
6. [Homepage Banner & Category Customization](#6-homepage-banner--category-customization)
7. [Reporting, Analytics & Employee Transcripts](#7-reporting-analytics--employee-transcripts)
8. [Frequently Asked Questions & Troubleshooting](#8-frequently-asked-questions--troubleshooting)

---

## 1. Portal Overview

The VMTS Learning Center is an automated internal training platform designed to deliver interactive learning modules to Van Marcke employees:

* **Microsoft 365 Sign-In**: Employees sign in using their official `@vmts.com` Microsoft accounts—no separate passwords to remember.
* **Auto-Onboarding**: New employees are automatically created in the system on their first login.
* **Interactive SCORM Support**: Supports standard interactive e-learning packages created in Articulate Storyline, Adobe Captivate, or iSpring.
* **Automatic Progress & Bookmark Saving**: The system automatically saves slide bookmarks, quiz scores, and completion status in real time.

---

## 2. Managing Courses & Content

All course management takes place in the **Admin Dashboard** $\rightarrow$ **Course Manager** (`/admin/courses`).

```mermaid
flowchart TD
    A[Create New Course Shell] --> B[Upload SCORM Zip Package]
    B --> C[Set Mandatory Department/Title Rules]
    C --> D[Publish Course to Catalog]
    D --> E[Employees Complete Training]
    D -. Content Update .-> F[Upload Revised Version v1.1]
    D -. Retire Course .-> G[Archive Course]
```

### Workflow A: Creating a New Course Shell
1. Go to **Course Manager** $\rightarrow$ Click **"+ Add New Course"**.
2. Complete the primary details:
   - **Title**: e.g., *Safety Protocols for Counter Sales*.
   - **Category**: Select the category topic area (Counter Sales, Safety, Systems, etc.).
   - **Estimated Duration**: e.g., `30 min`.
   - **Thumbnail Image URL**: Paste a direct link (`https://...`) to a cover photo for the course card. *(If left blank, the system automatically uses a sleek Van Marcke default gradient banner).*
   - **Description**: Summary of learning objectives.
3. Click **Save Course**. The course is created in **Draft** state.

### Workflow B: Publishing a Course
* Once a SCORM package is uploaded (see Section 3), click **Publish Course**.
* Published courses immediately appear in the employee catalog and homepage search.

### Workflow C: Archiving / Retiring a Course
* When a course is outdated, click **Archive Course**.
* Archived courses are hidden from employees, but **all historical completion records and scores are preserved permanently** for audits.

---

## 3. SCORM Course Package Uploads & Version Updates

### Uploading a Course Package (`.zip`)
1. In **Course Manager**, click on the course title $\rightarrow$ Select the **Versions / Packages** tab.
2. Click **Upload SCORM Zip**.
3. Choose the `.zip` file exported from your authoring tool (Storyline/Captivate).
4. The system validates the file and extracts the launch path automatically. Your package receives version tag `v1.0`.

### Previewing & Testing a Course Before Publishing
1. In **Course Manager** (`/admin/courses`), locate the course row in the table.
2. Click the purple **`TEST`** button directly on the course row (or open **Edit** $\rightarrow$ **Versions / Packages** $\rightarrow$ **Preview & Test**).
3. The interactive SCORM module launches in a test window. Admins can navigate slides, complete quizzes, and verify course behavior without needing to publish it to employees first!

### Updating an Existing Course (v1.0 → v1.1)
1. When training content changes, open the existing course $\rightarrow$ Click **Edit** $\rightarrow$ **SCORM & Release History**.
2. Click **Upload SCORM Zip** and select your revised `.zip` file.
3. The system creates version `v1.1` and makes it current.
4. **Learner Impact**: Employees who already finished the course retain their completion status. Employees currently mid-course can resume seamlessly on the updated version.

---

## 4. Setting Mandatory Training Rules

You can assign mandatory courses automatically based on an employee's job title or department.

### Assignment Workflow
1. In **Course Manager**, locate the course row and click **`ASSIGNMENT`** (or open course details $\rightarrow$ **Requirements Matrix**).
2. Set assignment rules:
   - **Assign Company-Wide**: Check to make mandatory for all employees.
   - **Assign by Department**: Select target departments (e.g., *Counter Sales*, *Warehouse*).
   - **Assign by Job Title**: Select target job titles (e.g., *Counter Associate*, *Branch Manager*).
3. Save changes.

### Learner Impact
For matching employees, a red **`REQUIRED`** badge automatically appears on the course card, and the course moves to the top of their homepage dashboard.

---

## 5. Employee Onboarding & Directory Management

Navigate to **Admin Dashboard** $\rightarrow$ **Trainees Directory** (`/admin/users`).

### Inviting New Employees
1. Click **Invite Employee**.
2. Enter the employee's work email address and full name.
3. Click **Send Invitation**. The employee receives a branded welcome email with instructions to sign in using their Microsoft 365 account.

### Role Elevation (Promoting to Admin)
* Locate the employee in the directory $\rightarrow$ Change their **Role** dropdown from `Employee` to `Admin`.

### Disabling / Revoking Access
* If an employee leaves or changes roles, click **Disable Access** next to their profile.
* Disabling an account immediately revokes their portal access while preserving past completion history.

---

## 6. Homepage Banner & Category Customization

### Editing the Homepage Hero Banner
Navigate to **Admin Dashboard** $\rightarrow$ **Banner Editor** (`/admin/hero`).
* **Headline & Subtitle**: Update featured announcement messaging.
* **Theme Colors**: Select background color presets (Van Marcke Blue, Dark Navy, Cyan, White).
* **CTA Buttons**: Customize button text and link destinations.
* Click **Publish Hero Changes** to apply updates live to the homepage.

### Managing Categories
Navigate to **Admin Dashboard** $\rightarrow$ **Categories** (`/admin/categories`).
* Add new categories or update category names and icons to keep the course catalog organized.

---

## 7. Reporting, Analytics & Employee Transcripts

### Per-Course Completion Roster
1. Go to **Course Manager** $\rightarrow$ Click **View Roster & Progress** on any course.
2. View a learner-by-learner breakdown of attempt dates, completion status (`Completed`, `In Progress`, `Not Started`), and quiz scores.

### Individual Employee Transcripts
1. Go to **Trainees Directory** $\rightarrow$ Click **View Progress** next to an employee's name.
2. Renders a complete transcript showing all completed modules, quiz scores, and mandatory course compliance status.

---

## 8. Frequently Asked Questions & Troubleshooting

| Question / Issue | Solution |
| :--- | :--- |
| **An employee signed in but doesn't see required courses.** | Check their Department or Job Title in the Trainees Directory to ensure it matches the rules set in the course Requirements Matrix. |
| **SCORM package fails to upload.** | Confirm the file is a valid `.zip` archive and that `imsmanifest.xml` is in the main root directory of the archive. |
| **Learner's bookmark didn't save.** | Remind employees to close SCORM courses using the in-course "Exit" button to allow final completion data to sync. |
| **How do I set a course thumbnail image?** | Paste a direct image URL (`https://...`) in the **Thumbnail Image URL** field when creating/editing a course. If left blank, the app displays a default Van Marcke gradient banner. |
| **How do I grant another team member Admin access?** | Open **Trainees Directory**, find the user, and change their Role dropdown to `Admin`. |
