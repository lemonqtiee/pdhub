# Programmers' Den Org Hub

Web app for the Programmers' Den school organization: shared resources, officer schedules, event deployment and finance.

**Status: phase 1 (prototype).** The full interface works with sample data held in memory. Nothing is saved on refresh and there are no real logins yet. See the roadmap below.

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
| Admin | Resources, Officers, Deployment. Finance shows a locked screen. |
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
src/components/       AppProvider (prototype data layer), Shell (sidebar and role switcher), views/
src/lib/availability  overlap rule that decides who is free (tested)
src/lib/finance       balances and entry validation (tested)
src/lib/access        which role can open which screen
src/lib/seed          sample data
```

`AppProvider` is the only place that holds data. In phase 2 its actions become server calls; the screens should not need to change.

## Google Drive (Resources)

Resources can show and edit a real Google Drive folder. Without Drive settings it shows labelled sample data.

1. In Google Cloud: enable the **Google Drive API**, create an **OAuth client ID** (Web application) and add `http://localhost:3000/api/google/callback` as a redirect URI.
2. Copy `.env.example` to `.env.local` and fill in `GOOGLE_DRIVE_FOLDER_ID`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
3. Run `npm run dev`, open `/api/google/connect` and sign in as the folder's owner. The refresh token is saved to `.env.local`.

Notes:
- The app can only touch the configured folder and what is inside it. Delete moves items to the Drive trash.
- Uploads go from the browser straight to Google, so Vercel's request size limit does not apply.
- While the OAuth consent screen is in **Testing**, Google expires the token after 7 days. Reconnect, or publish the app once the site has a home page and privacy policy.
- **Drive stays off on the deployed site** until you set `DRIVE_ENABLED=true`, because the app has no logins yet and anyone could otherwise change the files. Add sign-in first. To connect on the deployed site, set `ALLOW_DRIVE_CONNECT=true` temporarily and add the site's `/api/google/callback` address to the OAuth client.

## Roadmap

1. **Prototype (done):** all four screens, role previews, tests for the schedule and money rules.
2. **Real data and logins:** Postgres (Supabase suggested) with Google sign-in on the school domain and roles per user. Finance rows must be hidden by the database itself (row-level security), not just by the interface.
3. **COR reading:** extract the text from the PDF, parse the schedule table with fixed rules, and keep the check screen so a person confirms every schedule. Needs one redacted sample COR. Scanned PDFs would need OCR. Keep only the parsed schedule if possible (Data Privacy Act).
4. **Resources on Google Drive:** connected (see above). Still to do: turn it on for the deployed site after logins, and a nightly backup copy to a separate account.
5. **Finance extras:** categories, receipts, export, more accounts.

## Open questions

- How are roles assigned, and who is the first admin?
- Does the org have a school Google Workspace account to own the Drive folder?
- Official brand hex codes for the green and black (current values were picked from the logo by eye).
