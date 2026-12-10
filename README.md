# Programmers' Den Org Hub

A web app for the Programmers' Den school organization. It keeps the org's shared files, officer class schedules, event staffing and money records in one place, with each person seeing only what their role allows.

## Contents

1. [What it does](#what-it-does)
2. [Roles and access](#roles-and-access)
3. [Screens](#screens)
4. [How it works](#how-it-works)
5. [Tech stack](#tech-stack)
6. [Project structure](#project-structure)
7. [Data model](#data-model)
8. [Configuration](#configuration)
9. [Running locally](#running-locally)
10. [Testing](#testing)
11. [Privacy and security](#privacy-and-security)
12. [Roadmap](#roadmap)

## What it does

| Area | Purpose |
|---|---|
| **Resources** | Browse, upload, rename and delete files in the org's Google Drive folder. |
| **Officers** | Keep each officer's class schedule, read from their Certificate of Registration (COR). |
| **Deployment** | Pick an event window and see which officers are free, then assign them. |
| **Finance** | An append-only ledger of the org's money in and out. |
| **Members** | Admins create logins and set each person's role. |

There are also two public pages that need no login: the home page (`/`) and the privacy policy (`/privacy`).

## Roles and access

| Role | Can open |
|---|---|
| **Admin** | Resources, Officers, Deployment, Finance (view only), Members |
| **Finance** | Resources, Finance |
| **Officer** | Resources |

What the database itself enforces (not just the screens):

| Role | Officers, schedules, deployments | Finance entries | Resources (Drive) | Members |
|---|---|---|---|---|
| admin | read and write | read only | yes | manage |
| finance | none | read and add | yes | none |
| officer | none | none | yes | none |

Finance entries cannot be edited or deleted once added. Only the finance role can add them. Admins can read them.

## Screens

### Resources
Shows a real Google Drive folder. The app can only touch that folder and what is inside it. Deleting moves items to the Drive trash. Uploads go from the browser straight to Google.

### Officers
- Each officer has a name, role, program, section and a weekly class schedule.
- **Add from COR / Upload COR** reads a COR PDF and opens a check screen. Nothing is saved until an admin confirms it.
- **Edit details** and **Edit classes** let admins fix mistakes from the COR (name, program, section, and each class's day, times, subject and room).
- The schedule has two views: a colour-coded **Week** grid, and a **By day** list that also shows free gaps. Phones default to By day.

### Deployment
- Set an event name, day and start/end time. The board shows each officer's classes against that window.
- Officers are sorted free first. Anyone in class is shown with the class that clashes, and anyone with no schedule is marked unknown.
- **Deploy** adds a free officer to the event roster.
- A heatmap shows how many officers are free in each hour of the week. Click a cell to set the window.
- Below 1180px wide the board becomes one card per officer.

### Finance
A ledger with balances per account. Entries are validated before they are added and cannot be changed afterwards.

### Members
Admins add a person by choosing a role and a first password, then pass the password on. People can change it from the sidebar. Only available with real logins.

## How it works

### Two modes
The app runs in one of two modes, chosen by whether Supabase settings are present.

- **Prototype mode** (no Supabase settings): sample data held in memory, a "Preview as" role switcher in the sidebar, nothing saved on refresh.
- **Live mode** (Supabase settings present): real logins, a real database with role-based access, and the Members screen.

`DemoProvider` (sample data) and `DbProvider` (Supabase) both implement the same interface in `src/components/context.ts`, so the screens do not know which one is active.

### Reading a COR
`/api/cor/parse` reads a COR PDF in memory and returns what it found. Only admins can use it when logins are on.

- **Read:** the student's name, program and year, section, the term, and every class meeting (days, start and end time, room). Half-hour classes and day codes like `TTh`, `MWF` and `S` are handled.
- **Kept:** name, program, section, term label and classes. The PDF is discarded; it is never stored or logged. Student number, grades, fees and faculty names are ignored.
- **Safety nets:** a name that does not match the selected officer is flagged, wrong or missing times are editable on the check screen, and a scanned PDF (no selectable text) falls back to adding classes by hand.
- **Format:** tuned to the Tarlac State University COR layout. Another school's layout may need small changes in `src/lib/cor/parse.ts`. `src/lib/cor/fixture.json` is a sanitized copy of the layout used by the tests.

### Who is free
Class times are stored as minutes after midnight, with days numbered 0 to 5 (Monday to Saturday). An officer is free for a window when none of their classes overlaps it. An officer with no schedule on file is "unknown", not free. The rule lives in `src/lib/availability.ts`.

### Google Drive
Resources use a Google OAuth connection owned by the org account. An admin runs `/api/google/connect` once to sign in as the folder's owner; the refresh token is then used by the server. Without Drive settings, Resources shows labelled sample data.

## Tech stack

- **Next.js 16** (App Router, `proxy.ts` instead of middleware) with **React 19** and **TypeScript**
- **Supabase** for email and password logins, Postgres and row-level security
- **Google Drive API** for Resources
- **unpdf** for reading PDF text
- Plain global CSS, with `next/font` (Bricolage Grotesque and Figtree)
- Node's built-in test runner

## Project structure

```
src/
  app/
    page.tsx              public home page
    privacy/              public privacy policy
    login/                sign-in page
    (app)/                one route per screen: resources, officers, deployment, finance, members
    api/                  cor/parse, drive/*, google/*, members
    globals.css           app styles
    site.css              styles for the public pages
  components/
    Shell.tsx             sidebar, account card, change password
    SiteChrome.tsx        header and footer of the public pages
    DemoProvider.tsx      sample-data implementation of the app state
    DbProvider.tsx        Supabase implementation of the app state
    context.ts            the shared interface both providers implement
    views/                one view per screen, plus Schedule.tsx
  lib/
    access.ts             which role can open which screen
    availability.ts       overlap rule that decides who is free
    schedule.ts           colours, free gaps and weekly summary for the schedule
    finance.ts            balances and entry validation
    time.ts, types.ts     shared helpers and types
    cor/                  COR reader (parser, PDF text extraction)
    seed.ts               sample data for prototype mode
    supabase/             browser and server clients
  proxy.ts                sends signed-out visitors to /login (live mode)
supabase/migrations/      database schema and access rules
public/                   logo and avatar images
```

## Data model

Defined in `supabase/migrations/`. Run them in order in the Supabase SQL Editor.

| Migration | What it does |
|---|---|
| `0001_init.sql` | Tables, row-level security and the first admin |
| `0002_minutes_and_section.sql` | Stores class times in minutes and adds each officer's section |
| `0003_class_room.sql` | Adds a room to each class and updates `replace_schedule` |

Main tables: `officers`, `class_meetings` (an officer's classes), `deployments`, `txns` (finance entries) and `profiles` (each login's role). Saving a schedule goes through the `replace_schedule` function so the classes and officer details change together.

The first admin is set by `bootstrap_admin_email()` in `0001_init.sql`.

## Configuration

Copy `.env.example` to `.env.local` and fill it in.

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Live mode |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Live mode |
| `SUPABASE_SERVICE_ROLE_KEY` | Creating logins on the Members screen. Server only. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Drive |
| `GOOGLE_DRIVE_FOLDER_ID` | Drive: the folder the app may use |
| `GOOGLE_REFRESH_TOKEN` | Drive: written by `/api/google/connect` |
| `GOOGLE_REDIRECT_URI` | Only if the site's address differs from the default |
| `DRIVE_ENABLED` | Prototype mode only: turns Drive on for a public site |

The service role key bypasses all access rules. Never put it in code, chat or GitHub.

In Supabase, turn **off** "Allow new users to sign up" and "Confirm email" under Authentication, so that only admins create logins.

## Running locally

```bash
npm install
npm run dev      # http://localhost:3000
```

With no `.env.local` the app starts in prototype mode. Use "Preview as" in the sidebar to switch between Admin, Officer and Finance.

For Google Drive locally, add `http://localhost:3000/api/google/callback` as a redirect URI on the OAuth client, fill in the Google variables, then open `/api/google/connect` and sign in as the folder's owner.

Other commands:

```bash
npm run build    # production build
npm run lint
npm test
```

## Testing

`npm test` runs the logic tests with Node's test runner: availability, finance, schedule helpers, Drive mapping and the COR parser. Screens are checked by hand.

## Privacy and security

- Signed-out visitors can only reach `/`, `/privacy` and `/login`.
- Access is enforced by the database through row-level security, not only by hiding screens.
- Sign-ups are disabled. Only admins create logins.
- CORs are read in memory and never stored.
- The public privacy policy at `/privacy` describes what is collected and why.

## Roadmap

1. **Prototype (done):** all screens, role previews, tests for the schedule and money rules.
2. **Real data and logins (done):** Supabase logins, roles and row-level security.
3. **COR reading (done):** scanned PDFs would still need OCR.
4. **Resources on Google Drive (done):** still to do is a nightly backup copy to a separate account.
5. **Schedules (done):** editable officer details and classes, rooms, week and by-day views.
6. **Finance extras:** categories, receipts, export, more accounts.
7. **Sign in with Google:** can replace passwords once the Google app is published.

## Open questions

- Does the org have a school Google Workspace account to own the Drive folder?
- Official brand hex codes for the green and black (current values were picked from the logo by eye).
