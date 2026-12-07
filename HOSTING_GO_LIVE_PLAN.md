# 🌐 VMTS Learning Center — Hosting & Go-Live Deployment Plan

This document outlines the step-by-step technical execution plan for launching the **VMTS Learning Center** onto **Netlify** with **Supabase**, **Microsoft Entra ID (M365 SSO)**, and **SharePoint / S3 Storage**.

---

## 🎯 Go-Live Roadmap Overview

```mermaid
flowchart LR
    Step1[1. Netlify & Domain Setup] --> Step2[2. Env Variables Injection]
    Step2 --> Step3[3. Azure AD & Supabase SSO Callback URIs]
    Step3 --> Step4[4. Storage CORS & DB RLS Audit]
    Step4 --> Step5[5. Production Build & Smoke Test]
    Step5 --> Step6[6. DNS Cutover & User Rollout]
```

---

## Phase 1: Netlify Site & Domain Setup

### 1.1 Connect Git Repository to Netlify
1. Log into your **Netlify Account** $\rightarrow$ Click **"Add new site"** $\rightarrow$ Select **"Import an existing project"**.
2. Connect your **GitHub** account and select the `Internal-Learning-Center` repository.
3. Set production branch: `main`.
4. Configure basic build settings:
   - **Build Command**: `npm run build`
   - **Publish Directory**: `.next` (Netlify Next.js Runtime automatically handles Next.js 16 App Router).

### 1.2 Custom Domain & SSL Setup
1. In Netlify Site Settings $\rightarrow$ **Domain Management** $\rightarrow$ Click **"Add custom domain"**.
2. Enter your chosen production domain (e.g., `learning.vmts.com` or `training.vmts.com`).
3. Update your DNS provider (Cloudflare, GoDaddy, or Azure DNS) with the records provided by Netlify:
   - **CNAME Record**: `learning` $\rightarrow$ `<your-app-name>.netlify.app`
4. Verify Netlify provisions a free **Let's Encrypt TLS/SSL Certificate** (HTTPS mandatory for M365 SSO & SCORM browser security).

---

## Phase 2: Environment Variables Injection

In Netlify $\rightarrow$ **Site Settings** $\rightarrow$ **Environment Variables**, add the following production values:

### 2.1 Core App & Database Keys
```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-supabase-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-secret-key>
NEXT_PUBLIC_SITE_URL=https://learning.vmts.com
```

### 2.2 SCORM Package Storage Provider
```env
SCORM_STORAGE_PROVIDER=sharepoint
SHAREPOINT_TENANT_ID=<your-entra-tenant-id>
SHAREPOINT_CLIENT_ID=<your-entra-app-client-id>
SHAREPOINT_CLIENT_SECRET=<your-entra-app-client-secret>
SHAREPOINT_SITE_ID=<your-sharepoint-site-id>
SHAREPOINT_DRIVE_ID=<your-sharepoint-drive-id>
SHAREPOINT_LIBRARY_PATH=/SCORM_Packages
```
*(If using AWS S3 instead, set `SCORM_STORAGE_PROVIDER=s3` and fill in `SCORM_STORAGE_ENDPOINT`, `SCORM_STORAGE_ACCESS_KEY_ID`, `SCORM_STORAGE_SECRET_ACCESS_KEY`, `SCORM_STORAGE_BUCKET_NAME`, and `NEXT_PUBLIC_SCORM_STORAGE_PUBLIC_URL`)*.

### 2.3 Transactional Invites & Directory Sync
```env
BREVO_API_KEY=<your-brevo-api-key>
EMAIL_FROM=Van Marcke Trade Supply <noreply@vmts.com>
EMPLOYEE_API_URL=<your-employee-directory-api-endpoint>
EMPLOYEE_API_KEY=<your-employee-directory-api-key>
```

---

## Phase 3: Microsoft Entra ID (Azure AD) & SSO Configuration

Because authentication uses Microsoft 365 SSO, you must register your production Netlify domain in Azure and Supabase:

### 3.1 Azure App Registration (Azure Portal)
1. Go to **Azure Portal** $\rightarrow$ **Microsoft Entra ID** $\rightarrow$ **App Registrations**.
2. Select the VMTS Learning Center app registration.
3. Under **Authentication** $\rightarrow$ **Redirect URIs**, add:
   - `https://<your-supabase-project>.supabase.co/auth/v1/callback`
   - `https://learning.vmts.com/auth/callback`

### 3.2 Supabase Auth Provider Configuration
1. Open **Supabase Dashboard** $\rightarrow$ **Authentication** $\rightarrow$ **URL Configuration**.
2. Set **Site URL**: `https://learning.vmts.com`
3. Add **Redirect URLs**:
   - `https://learning.vmts.com/auth/callback`
   - `https://learning.vmts.com/*`

---

## Phase 4: Storage & Database Audit

1. **Database Row Level Security (RLS)**: Verify RLS is enabled on `profiles`, `scorm_tracking`, `courses`, and `categories` in Supabase.
2. **SCORM iFrame CORS Rule**: Ensure your storage provider (SharePoint or S3) permits embedding/fetching assets inside an `<iframe>` from `https://learning.vmts.com`.

---

## Phase 5: Production Deployment & Smoke Test

1. **Trigger Netlify Build**: Push your latest changes to `main` (`git push origin main`) or click **"Deploy Site"** in Netlify.
2. **Execute Smoke Test Plan**:
   - Open `https://learning.vmts.com/login` in an Incognito window.
   - Click **Sign In with Microsoft 365** and complete login.
   - Verify homepage hero banner and category filters load smoothly.
   - Launch a test SCORM course, complete 2 slides, and confirm progress saves.
   - Access `/admin` as an administrator to verify the swapped **Categories** and **Course Manager** sidebar tabs.

---

## Phase 6: Production Cutover & Rollout Schedule

| Timeline | Task | Responsible Party |
| :--- | :--- | :--- |
| **T - 48 Hours** | Set up Netlify project & inject production Environment Variables | IT / Dev Lead |
| **T - 24 Hours** | Add production Redirect URIs in Azure AD & Supabase Auth | IT Admin |
| **T - 12 Hours** | Execute full test plan ([PRE_LAUNCH_TEST_PLAN.md](file:///Users/jakeschmidt/Desktop/Internal-Learning-Center/PRE_LAUNCH_TEST_PLAN.md)) | QA / Training Manager |
| **T - 2 Hours** | Trigger HR Directory Sync to seed employee profiles | HR / Admin |
| **Go-Live Hour** | Send welcome email announcement via Brevo / Company Newsletter | HR / Operations |

---

## 🆘 Troubleshooting Quick Reference

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **SSO Login Error (`redirect_uri_mismatch`)** | Production domain missing in Azure AD / Supabase | Add `https://learning.vmts.com/auth/callback` to Azure App Registration Redirect URIs. |
| **SCORM Player Blank Screen** | Storage provider blocking iFrame embedding | Set `SCORM_STORAGE_PROVIDER` credentials correctly and verify CORS headers. |
| **Invite Emails Not Received** | Invalid `BREVO_API_KEY` or unverified sender domain | Verify sender email (`EMAIL_FROM`) matches verified domain in Brevo dashboard. |
