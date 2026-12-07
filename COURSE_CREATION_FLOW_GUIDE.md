# 🚀 Course Creation & SCORM Upload Operational Guide

Welcome! This guide outlines the exact, step-by-step process for creating training courses and uploading interactive SCORM packages in the **Van Marcke Learning Center**. 

It is designed specifically for Training Managers and Product Owners so you can choose the workflow path that best fits your authoring schedule.

---

## 🗺️ Visual Overview: 3 Ways to Create & Upload

```mermaid
flowchart TD
    Start([Start New Course]) --> Choice{Which Workflow?}
    
    %% Path 1: 2-Step Wizard
    Choice -->|Path 1: Standard Wizard| W1[Step 1: Fill Course Details]
    W1 --> W2[Step 2: Upload SCORM Zip Immediately]
    W2 --> W3[Draft Course Complete with SCORM]
    
    %% Path 2: Draft Shell First
    Choice -->|Path 2: Draft First, SCORM Later| D1[Step 1: Fill Course Details]
    D1 --> D2[Click 'Skip - Upload Later']
    D2 --> D3[Course Saved as Draft Shell]
    D3 -. SCORM package ready later .-> EditModal[Click 'Edit' on Course Row]
    EditModal --> UploadRight[Upload SCORM in Right Panel]
    
    %% Path 3: Direct Publish
    W3 --> PublishChoice{Ready to Launch?}
    UploadRight --> PublishChoice
    PublishChoice -->|Click Publish| Live[Course Published to Employees]
    PublishChoice -->|Keep as Draft| DraftState[Saved in Drafts for Testing]
```

---

## 🧭 Workflow Paths at a Glance

| Path | Best Used When... | Key Advantage |
| :--- | :--- | :--- |
| **Path 1: Complete 2-Step Wizard** | You already have your exported SCORM `.zip` or video file (`.mp4`, `.webm`, `.mov`) ready. | Fast, seamless end-to-end course creation in under 1 minute. |
| **Path 2: Create Draft Shell First (Upload Content Later)** | You want to set up the course title, description, thumbnail, and category *before* content is finalized. | Allows you to structure your catalog ahead of content export. |
| **Path 3: Multi-Version Updates (Existing Courses)** | A published course needs updated video footage, slides, fixed typos, or new policy sections. | Keeps existing trainee progress safe while uploading `v1.1`, `v1.2`, etc. |

---

## 📝 Detailed Step-by-Step Instructions

---

### 🔹 Path 1: Create Course & Upload SCORM Immediately (Standard Wizard)

Use this when you have your completed course content (`.zip` export from Storyline/Captivate) ready.

1. **Open Course Manager**:
   - Go to **Admin Dashboard** $\rightarrow$ [**Course Manager**](file:///Users/jakeschmidt/Desktop/Internal-Learning-Center/src/app/admin/courses/page.tsx).
   - Click the blue **"+ Create New Course"** button in the top right banner.

2. **Step 1 of Wizard — Enter Course Information**:
   - **Course Title** *(Required)*: e.g., *Forklift Safety & Operations*.
   - **Description**: Summary of objectives for trainees.
   - **Category**: Select topic (e.g. Safety, Counter Sales, Systems).
   - **Duration**: Estimated completion time in minutes (e.g., `45`).
   - **Thumbnail Image URL**: *(Optional)* Paste a link to a cover photo (`.png` or `.jpg`).
   - **Featured Switch**: Check if you want this course highlighted on the homepage banner.
   - Click **"Next: Upload SCORM →"**.

3. **Step 2 of Wizard — Upload SCORM Package**:
   - Drag & drop your `.zip` package into the upload box (or click **Browse File**).
   - The system automatically checks the manifest (`imsmanifest.xml`) and extracts the launch file.
   - Once complete, click **"Done"**.

4. **Publishing**:
   - Your course is now created in **Draft** state with SCORM package `v1.0` attached!
   - When ready for trainees to take it, click **Publish** on the course table row.

---

### 🔹 Path 2: Create Draft Shell First (Upload SCORM Later)

Use this when you want to plan your catalog or set up course metadata before the SCORM zip file is finalized.

1. **Step 1 — Create the Shell**:
   - Click **"+ Create New Course"**.
   - Fill in the Title, Description, Category, Duration, and Thumbnail.
   - Click **"Next: Upload SCORM →"**.

2. **Step 2 — Skip SCORM Upload**:
   - Instead of uploading a zip, click **"Skip — Upload Later"** at the bottom of the window.
   - The course is immediately saved as a **Draft Shell**.

3. **Step 3 — Upload SCORM When Ready**:
   - Whenever your SCORM zip is ready, locate the course row in **Course Manager**.
   - Click **"Edit"** on the course row.
   - On the right panel (**SCORM & Release History**), drag and drop your `.zip` file.
   - Click **"Save Changes"**.

> [!NOTE]
> The system will automatically prevent you from changing a course status to **Published** until at least one SCORM package has been uploaded!

---

### 🔹 Path 3: Uploading SCORM Updates / New Versions to an Existing Course

Use this when content changes (e.g., new regulations, updated brand slides, or revised quizzes).

1. Go to **Course Manager** $\rightarrow$ Click **"Edit"** on the course you wish to update.
2. Look at the right panel: **SCORM & Release History**.
3. Click **"Upload SCORM Zip"** and upload your new `.zip` package.
4. The system automatically assigns a new version number (e.g., `v1.1`, `v1.2`) and sets it as active.
5. **Impact on Trainees**:
   - Trainees currently taking the course retain their bookmarks and completion credit.
   - New trainees launching the course will automatically launch the new `v1.1` content.

---

## 🧪 Previewing & Testing SCORM Packages Before Publishing

Before making a course visible to employees, you can safely test the interactive package:

1. Locate your draft course in **Course Manager**.
2. Click the purple **`TEST`** button on the course row (or open **Edit** $\rightarrow$ **Versions** $\rightarrow$ **Preview & Test**).
3. An interactive pop-up window opens the full SCORM player:
   - Navigate slides.
   - Test quizzes and interactive elements.
   - Verify that bookmarks and completion signals work smoothly.
4. Close the test window when done. No test scores will affect trainee analytics!

---

## 🎯 Summary Checklist for Course Creation

- [ ] **Title & Category**: Clear, descriptive title and appropriate department tag.
- [ ] **SCORM Zip Uploaded**: Valid `.zip` package with root `imsmanifest.xml`.
- [ ] **Tested in Draft Mode**: Verified module playback via purple **`TEST`** button.
- [ ] **Job-Role Assignment** *(Optional)*: Set requirements in **Requirements Matrix** if mandatory.
- [ ] **Published**: Click **Publish** to release to employee catalog!
