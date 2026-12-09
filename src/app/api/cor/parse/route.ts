import type { NextRequest } from "next/server";
import { extractItems } from "@/lib/cor/extract";
import { parseCor } from "@/lib/cor/parse";
import { getSessionUser } from "@/lib/session";
import { authConfigured } from "@/lib/supabase/env";

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * POST a COR as multipart field "file". Returns the student's name, program and section plus every class meeting.
 * The PDF is read in memory and thrown away: nothing is saved or logged.
 */
export async function POST(req: NextRequest) {
  // With real logins only admins may use this. In prototype mode it is open, because it stores nothing.
  if (authConfigured()) {
    const user = await getSessionUser();
    if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Only admins can read a COR." }, { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a PDF file." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "That file is over 3 MB. A COR is normally under 1 MB." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") return Response.json({ error: "That is not a PDF file." }, { status: 415 });

  let items;
  try {
    items = await extractItems(bytes);
  } catch {
    return Response.json({ error: "Could not open this PDF. It may be damaged or password protected." }, { status: 422 });
  }
  if (items.length < 20) {
    return Response.json({ error: "This PDF has no selectable text, so it is probably a scan or a photo. Add the classes by hand.", scanned: true }, { status: 422 });
  }

  const result = parseCor(items);
  if (!result) return Response.json({ error: "This does not look like a Certificate of Registration." }, { status: 422 });
  return Response.json(result);
}
