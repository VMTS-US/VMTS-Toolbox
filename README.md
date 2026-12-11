# VMTS Toolbox

A single dashboard of the tools and links every Van Marcke Trade Supply (VMTS)
employee needs, built mainly for store/branch staff and also used by office and
warehouse teams. Employees sign in with their VMTS Microsoft 365 account.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, and Supabase
(Auth with the Azure provider, plus the `profiles` table).

## Project Profile
- Purpose and users: Internal dashboard of tools and links for VMTS branch, warehouse and office employees.
- Applications and shared packages: Single Next.js app (`src/`).
- Hosting and deployment: Netlify (`netlify.toml`).
- Data source and storage: Supabase Postgres: `profiles`, `tools`, `tool_favorites`, `tool_visits`, `access_requests`. Tools and quick links are managed in `/admin/tools`.
- Authentication and authorization: Microsoft 365 (Azure) single sign-on through Supabase OAuth. `profiles.role` = `admin` grants `/admin`. Archived, disabled and pending accounts are blocked in `src/proxy.ts`, including users already signed in. To cut someone off right away, use Disable on `/admin/users`. Disabling them in Microsoft 365 only stops new sign-ins.
- External integrations: Microsoft Graph (`/me` profile fields at sign-in), Brevo (invite emails).
- Device/browser targets: Current desktop and mobile browsers.
- Environment variables: see below.
- Approved exceptions to VMTS standards: Supabase (inherited from the original project).

## Environment variables

Put these in `.env.local` for local development, and in the Netlify site settings for deploys.

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only key used for profile provisioning and user admin |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical site URL for OAuth redirects and invite emails (falls back to Netlify's `URL`, then to the request host) |
| `BREVO_API_KEY` | Optional | Sends invite emails; if it is not set, invites are created without an email |
| `EMAIL_FROM` | Optional | Invite sender, e.g. `VMTS Toolbox <noreply@vmts.com>` |

The Azure (Microsoft) provider, its client ID and secret, and the allowed redirect URLs
(`<site>/auth/callback`) are set up in the Supabase dashboard, not in this repo.

## Setting up a new Supabase project

1. **Create the project** in Supabase.
2. **Create the tables:** open SQL Editor, paste in [`supabase/setup/toolbox_schema.sql`](supabase/setup/toolbox_schema.sql), and run it.
   Then run [`supabase/setup/seed_tools.sql`](supabase/setup/seed_tools.sql) to load the starter tools and quick links,
   and [`supabase/setup/seed_department_groups.sql`](supabase/setup/seed_department_groups.sql) to load the starter department groups.
   All three files are safe to run again: they only add what's missing and never overwrite edits made in `/admin`.
   **Updating an existing project:** run `toolbox_schema.sql` again to add new tables, then any seed file you haven't run yet.
3. **Copy the API keys** (Project Settings → API) into `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/public key) and `SUPABASE_SERVICE_ROLE_KEY` (service_role key; keep it secret).
4. **Point Microsoft at the new project.** In Azure Portal → Microsoft Entra ID → App registrations, open the
   app used for sign-in (or create one). Under Authentication, add the redirect URI
   `https://<project-ref>.supabase.co/auth/v1/callback`. The app needs the delegated Microsoft Graph
   permission `User.Read`. Under Certificates & secrets, copy an existing client secret value or create a new one.
5. **Turn on the Azure provider in Supabase.** Go to Authentication → Sign In / Providers → Azure, enable it, and enter
   the app's Application (client) ID, the client secret, and the Azure Tenant URL
   `https://login.microsoftonline.com/<directory-tenant-id>`. Using your tenant here, rather than `common`,
   limits sign-in to VMTS accounts.
6. **Set the redirect URLs.** Under Authentication → URL Configuration, set **Site URL** to the production URL. Under
   **Redirect URLs**, add `http://localhost:3000/auth/callback` and `https://<production-domain>/auth/callback`.
7. **Make yourself an admin.** Sign in once so your profile is created, then run this in the SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where lower(email) = lower('you@vmts.com');
   ```
   After that, you can manage other users' roles from `/admin/users`.

## Running locally

```bash
npm install
npm run dev     # http://localhost:3000
```

To sign in locally, `http://localhost:3000/auth/callback` must be in Supabase's allowed redirect URLs.

Other scripts: `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (Node's built-in test runner, no database needed).

## Structure

- `src/app/(login)/`: sign-in page (Microsoft SSO)
- `src/app/auth/callback/`: OAuth code exchange, Microsoft Graph profile sync, profile provisioning
- `src/app/(main)/`: authenticated dashboard and profile
- `src/app/admin/`: admin-only overview, tools, access requests and user management
- `src/server/`: server-only data access (`tools.ts`) and sign-in checks for server actions (`auth.ts`)
- `src/app/manifest.ts` + `public/icons/`: lets people install the Toolbox on their phone or computer
- `src/components/ui/`: shared building blocks (buttons, badges, cards, dialogs, page header)
- `src/lib/tools.ts`: who-sees-what rules and input checks for tools (tested in `tools.test.ts`)
- `src/proxy.ts`: auth redirects, account-status blocking, admin route guard
