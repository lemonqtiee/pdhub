import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { canConnect } from "@/lib/drive";

/** Starts the one-time Google sign-in as the Drive folder's owner. */
export async function GET(req: NextRequest) {
  if (!(await canConnect())) return new Response("Connecting Drive is disabled on this site.", { status: 403 });
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return new Response("GOOGLE_CLIENT_ID is not set.", { status: 500 });

  const state = randomBytes(16).toString("hex");
  const redirect = process.env.GOOGLE_REDIRECT_URI ?? `${req.nextUrl.origin}/api/google/callback`;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId, redirect_uri: redirect, response_type: "code", state,
    scope: "https://www.googleapis.com/auth/drive", access_type: "offline", prompt: "consent",
  }).toString();

  return new Response(null, {
    status: 302,
    headers: {
      location: url.toString(),
      "set-cookie": `pd_oauth_state=${state}; HttpOnly; Path=/api/google; Max-Age=600; SameSite=Lax${req.nextUrl.protocol === "https:" ? "; Secure" : ""}`,
    },
  });
}
