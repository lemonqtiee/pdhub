// Shared plumbing for the /api/drive routes.
import { DriveError, driveAllowed, driveConfigured } from "./drive";
import { authConfigured } from "./supabase/env";

/** Returns an error response when Drive must not be used right now, otherwise null. */
export async function guard(): Promise<Response | null> {
  if (!(await driveAllowed())) {
    return authConfigured()
      ? Response.json({ error: "Sign in to use Resources." }, { status: 401 })
      : Response.json({ error: "Drive is not enabled on this site yet." }, { status: 403 });
  }
  if (!driveConfigured()) return Response.json({ error: "Drive is not connected. Open /api/google/connect to connect it." }, { status: 503 });
  return null;
}

export async function run(fn: () => Promise<unknown>): Promise<Response> {
  const blocked = await guard();
  if (blocked) return blocked;
  try {
    return Response.json(await fn());
  } catch (e) {
    if (e instanceof DriveError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Something went wrong talking to Google Drive." }, { status: 500 });
  }
}

export const cleanName = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
