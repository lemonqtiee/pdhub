import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { connectEnabled } from "@/lib/drive";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<body style="font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:48px auto;padding:0 20px;color:#0E1511"><h1 style="font-size:24px">${title}</h1>${body}`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

/** Google sends the person back here after they approve access. */
export async function GET(req: NextRequest) {
  if (!connectEnabled()) return page("Disabled", "<p>Connecting Drive is disabled on this site.</p>", 403);
  const q = req.nextUrl.searchParams;
  if (q.get("error")) return page("Not connected", `<p>Google said: ${esc(q.get("error")!)}. Open <a href="/api/google/connect">/api/google/connect</a> to try again.</p>`, 400);
  if (!q.get("code") || q.get("state") !== req.cookies.get("pd_oauth_state")?.value)
    return page("Not connected", `<p>The sign-in could not be verified. <a href="/api/google/connect">Try again</a>.</p>`, 400);

  const redirect = process.env.GOOGLE_REDIRECT_URI ?? `${req.nextUrl.origin}/api/google/callback`;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: q.get("code")!, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirect, grant_type: "authorization_code",
    }),
  });
  const j = await r.json();
  if (!j.refresh_token)
    return page("Not connected", `<p>Google did not return a refresh token${j.error ? ` (${esc(String(j.error_description ?? j.error))})` : ""}. Remove the app under your Google account's third-party access, then <a href="/api/google/connect">try again</a>.</p>`, 400);

  // Locally, save the token straight into .env.local so nothing has to be copied by hand.
  if (process.env.NODE_ENV !== "production") {
    const file = path.join(process.cwd(), ".env.local");
    let text = await readFile(file, "utf8").catch(() => "");
    text = /^GOOGLE_REFRESH_TOKEN=.*$/m.test(text) ? text.replace(/^GOOGLE_REFRESH_TOKEN=.*$/m, `GOOGLE_REFRESH_TOKEN=${j.refresh_token}`) : `${text.trimEnd()}\nGOOGLE_REFRESH_TOKEN=${j.refresh_token}\n`;
    await writeFile(file, text);
    process.env.GOOGLE_REFRESH_TOKEN = j.refresh_token;
    return page("Drive connected", `<p>The access token was saved to <code>.env.local</code>. You can close this tab and open <a href="/resources">Resources</a>.</p><p>Before deploying, copy <code>GOOGLE_REFRESH_TOKEN</code> from that file into Vercel's environment variables.</p>`);
  }
  return page("Drive connected", `<p>Copy this value into the <code>GOOGLE_REFRESH_TOKEN</code> environment variable in Vercel, then redeploy. Treat it like a password and close this tab afterwards.</p><pre style="white-space:pre-wrap;word-break:break-all;background:#F4F6F2;padding:12px;border-radius:8px">${j.refresh_token}</pre>`);
}
