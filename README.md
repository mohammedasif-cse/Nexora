# Nexora Starter Pack

Eligibility-first opportunity platform for college students (hackathons, internships, competitions, workshops, scholarships).
This pack gives you the parts that are easy to get wrong, already written and tested, so your AI agent only has to build the pages on top.

## What is already done for you

| File | What it does | Tested? |
|---|---|---|
| `supabase/migrations/001_schema.sql` | All tables, security rules (RLS), triggers, storage bucket | Ran on real Postgres; RLS behaviour checked with simulated student/organizer/admin users |
| `supabase/seed/002_seed.sql` | 8 clearly-marked sample opportunities with eligibility rules | Ran, and safe to re-run |
| `lib/supabase/client.ts`, `server.ts`, `admin.ts` | Browser / server / service-role Supabase clients | Type-checked against Next 14 + `@supabase/ssr` |
| `middleware.ts` | Refreshes login session, protects private pages | Type-checked |
| `app/login/*`, `app/auth/callback`, `app/auth/signout` | Google + email-link login, sign out | Type-checked (needs your Supabase keys to run live) |
| `lib/auth.ts` | `requireUser()`, `requireProfile()`, `requireRole([...])` for protected pages | Type-checked |
| `lib/eligibility.ts` + `.test.ts` | The matching engine | 33 unit tests pass |
| `app/api/cron/expire` + `vercel.json` | Nightly "mark expired" job | Type-checked; SQL function tested |
| `docs/PROMPTS.md` | Phase-by-phase prompts for your AI agent | n/a |

Not tested live: the Google sign-in and email link (they need your own Supabase project and Google keys). Section 3 below walks through them, and `docs/PROMPTS.md` ends with a troubleshooting table.

---

## 1. Create the project

Use a **new folder** so your current live Nexora keeps working until v2 is ready.

```bash
npx create-next-app@14 nexora-v2 --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
cd nexora-v2
```

Unzip this pack **into** that folder (say yes to overwrite if asked; `app/` and the config files merge). Then:

```bash
npm i @supabase/ssr @supabase/supabase-js zod react-hook-form @hookform/resolvers
npm i -D vitest tsx csv-parse dotenv
```

Add this to `package.json` under `"scripts"`: `"test": "vitest run"`

Append the contents of `.gitignore.append` to `.gitignore` (so your keys never reach GitHub), then delete `.gitignore.append`.

## 2. Create the database (10 minutes, free)

1. Go to **supabase.com** -> New project. Name: `nexora`. Region: **Mumbai (ap-south-1)** if offered. Save the database password somewhere safe.
2. Open **SQL Editor** -> New query -> paste all of `supabase/migrations/001_schema.sql` -> **Run**. You should see "Success".
3. New query -> paste `supabase/seed/002_seed.sql` -> **Run**.
4. Open **Table Editor** and check that `opportunities` has 8 rows.

## 3. Turn on login

**Email link (works immediately):** Authentication -> Providers -> Email is on by default.
Supabase's built-in email sender has a *very low* hourly limit, so use Google sign-in as your main method and add your own SMTP (Resend) later for the email link.

**Redirect URLs (required for both methods):** Authentication -> URL Configuration
- Site URL: `http://localhost:3000` (change to your Vercel URL when you deploy)
- Redirect URLs: add `http://localhost:3000/**` and `https://YOUR-APP.vercel.app/**`

**Google sign-in:**
1. console.cloud.google.com -> create a project -> APIs & Services -> OAuth consent screen (External, fill app name + your email) -> Credentials -> Create credentials -> **OAuth client ID** -> type **Web application**.
2. Under **Authorized redirect URIs** add exactly: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
   (your project ref is in Supabase -> Project Settings -> General, or in your project URL).
3. Copy the Client ID and Client secret.
4. Supabase -> Authentication -> Providers -> **Google** -> enable -> paste both -> Save.

## 4. Connect the app to the database

Supabase -> Project Settings -> **API** (labels change over time):
- Project URL -> `NEXT_PUBLIC_SUPABASE_URL`
- `anon` / publishable key -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` / secret key -> `SUPABASE_SERVICE_ROLE_KEY` (**server only: never share, never commit, never put in client code**)

```bash
cp .env.example .env.local     # then fill the values in .env.local
npm run dev
```

Open http://localhost:3000/login (use `localhost`, not `127.0.0.1`, because cookies are per-host), sign in, and check Supabase -> Table Editor -> `profiles`. A row for you should appear automatically. That row appearing means login and database are connected.

## 5. Make yourself admin

Sign in once first, then run this in the SQL Editor with your own email:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOU@example.com');
```

Roles: `student` (default), `organizer`, `admin`. Only an admin can change roles, and the admin panel you'll build in Phase 6 does that.

## 6. Generate TypeScript types for your tables

```bash
npx supabase login
npx supabase gen types typescript --project-id YOUR-PROJECT-REF > lib/database.types.ts
```

Re-run this any time you change the schema.

## 7. Start the AI build

Put `docs/NEXORA_SPEC.md`, `docs/PROGRESS.md` and `docs/PROMPTS.md` in the repo (they already are). Open `docs/PROMPTS.md`, paste the **Session wrapper** into your agent, then paste the Phase prompts one at a time.

## 8. Deploy

Vercel -> import the repo -> add every variable from `.env.local` (plus `NEXT_PUBLIC_SITE_URL` = your Vercel URL and `CRON_SECRET`) -> Deploy. Then add the Vercel URL to Supabase's Site URL / Redirect URLs (step 3).
