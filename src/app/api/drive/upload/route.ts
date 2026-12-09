import type { NextRequest } from "next/server";
import { startUpload } from "@/lib/drive";
import { cleanName, run } from "@/lib/driveApi";

/** POST { name, parent, mimeType, size } returns { uploadUrl }. The browser then PUTs the file to that address. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const name = cleanName(b.name);
  const size = Number(b.size);
  if (!name || !Number.isFinite(size) || size < 0) return Response.json({ error: "Missing file name or size." }, { status: 400 });
  return run(async () => ({
    uploadUrl: await startUpload({ name, parent: b.parent ?? null, mimeType: String(b.mimeType ?? ""), size, origin: req.nextUrl.origin }),
  }));
}
