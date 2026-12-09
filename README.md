# Programmers' Den Org Hub

Web app for the Programmers' Den school organization: shared resources, officer schedules, event deployment and finance.

**Status:** the app runs in two modes.
- **Prototype mode** (no Supabase settings): sample data in memory, a role switcher, nothing saved on refresh.
- **Live mode** (Supabase settings present): real logins, a real database with role-based access, and an admin-only Members screen.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # availability and finance logic
npm run lint
npm run build
```

Use "Preview as" in the sidebar to switch between Admin, Officer and Finance.

| Role | Can open |
|---|---|
| Admin | Resources, Officers, Deployment, Finance (view only), Members. |
| Officer | Resources |
| Finance | Resources, Finance |

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New > Project**, import the repository and press **Deploy**. No settings are needed: Vercel detects Next.js.
3. Every push to `main` redeploys. Pull requests get preview URLs.

Or from a terminal: `npx vercel` (first run asks you to log in), then `npx vercel --prod`.

Environment variables will be needed from phase 2. Copy `.env.example` and add them under **Project Settings > Environment Variables**.

## Project layout

```
src/app/(app)/        one route per screen: resources, officers, deployment, finance
src/components/       DemoProvider, DbProvider, Shell (sidebar and account), views/
src/proxy.ts          sends signed-out visitors to /login (live mode)
supabase/migrations/  database schema and access rules
src/lib/availability  overlap rule that decides who is free (tested)
src/lib/finance       balances and entry validation (tested)
src/lib/access        which role can open which screen
src/lib/seed          sample data
src/lib/cor/          COR reader (parser, PDF text extraction, tests)
```

`DemoProvider` (sample data) and `DbProvider` (Supabase) both implement the same interface in `components/context.ts`, so the screens do not care which one is active.

## Real logins and database (Supabase)

1. Create a free project at supabase.com.
2. **SQL Editor > New query**, paste all of `supabase/migrations/0001_init.sql` and run it, then do the same with `supabase/migrations/0002_minutes_and_section.sql`. They create the tables and the access rules, then switch class times to minutes and add each officer's section.
   The first admin is `progdenofficial@gmail.com` (see `bootstrap_admin_email()` in that file; change it before running if needed).
3. **Authentication > Sign In / Providers > Email**: turn **off** "Allow new users to sign up" and turn **off** "Confirm email". Only admins create logins.
4. **Authentication > Users > Add user > Create new user**: add `progdenofficial@gmail.com` with a password and tick **Auto Confirm User**. This is the first admin login.
5. **Project Settings > API**: copy the project URL, the `anon` public key and the `service_role` key into `.env.local` (and the same names into Vercel):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
   The service role key bypasses all access rules. Never put it in code, chat or GitHub.
6. Restart `npm run dev` (or redeploy on Vercel) and sign in.

Roles and what the database enforces:

| Role | Officers, schedules, deployments | Finance entries | Resources (Drive) | Members |
|---|---|---|---|---|
| admin | read and write | read only | yes | manage |
| finance | none | read and add | yes | none |
| officer | none | none | yes | none |

Admins can view finance entries but only the finance role can add them. Entries cannot be edited or deleted once added. Admins add people on the Members screen: they pick a role and a first password, then pass the password on. People can change it from the sidebar.

With logins on, Google Drive works for any signed-in person, and only admins can run `/api/google/connect`. Add the deployed site's `/api/google/callback` address to the Google OAuth client before connecting Drive there.

## Reading a COR

On Officers, "Add from COR" and "Upload COR" send a Certificate of Registration PDF to `/api/cor/parse`, which reads it and shows a check screen. Nothing is saved until a person confirms it.

- **What is read:** the student's name, program and year, section, the term, and every class meeting (days, start and end time, room), including half-hour classes and days like `TTh`, `MWF` and `S`.
- **What is kept:** the name, program and section, the term label and the classes. The PDF is read in memory and discarded; it is never stored or logged. The student number, grades, fees and faculty names are ignored.
- **Safety nets:** a name that does not match the selected officer is flagged, wrong or missing times are editable on the check screen, and a scanned PDF (no selectable text) falls back to adding classes by hand.
- **Format:** tuned to the Tarlac State University COR layout. A different school's layout may need small changes in `src/lib/cor/parse.ts`; `src/lib/cor/fixture.json` is a sanitized copy of the layout used by the tests.
- Only admins can use it when logins are on.

## Google Drive (Resources)

Resources can show and edit a real Google Drive folder. Without Drive settings it shows labelled sample data.

1. In Google Cloud: enable the **Google Drive API**, create an **OAuth client ID** (Web application) and add `http://localhost:3000/api/google/callback` as a redirect URI.
2. Copy `.env.example` to `.env.local` and fill in `GOOGLE_DRIVE_FOLDER_ID`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
3. Run `npm run dev`, open `/api/google/connect` and sign in as the folder's owner. The refresh token is saved to `.env.local`.

Notes:
- The app can only touch the configured folder and what is inside it. Delete moves items to the Drive trash.
- Uploads go from the browser straight to Google, so Vercel's request size limit does not apply.
- While the OAuth consent screen is in **Testing**, Google expires the token after 7 days. Reconnect, or publish the app once the site has a home page and privacy policy.
- **In prototype mode (no logins) Drive stays off on the deployed site** unless you set `DRIVE_ENABLED=true`, because anyone could otherwise change the files. With Supabase logins on, only signed-in people can use it.

## Roadmap

1. **Prototype (done):** all four screens, role previews, tests for the schedule and money rules.
2. **Real data and logins (built):** Supabase with email and password logins, roles, and row-level security. Google sign-in can replace passwords later once the Google app is published.
3. **COR reading (built):** see "Reading a COR". Scanned PDFs would still need OCR.
4. **Resources on Google Drive:** connected (see above). Still to do: turn it on for the deployed site after logins, and a nightly backup copy to a separate account.
5. **Finance extras:** categories, receipts, export, more accounts.

## Open questions

- How are roles assigned, and who is the first admin?
- Does the org have a school Google Workspace account to own the Drive folder?
- Official brand hex codes for the green and black (current values were picked from the logo by eye).
