import type { NextRequest } from "next/server";
import { createFolder, folderName, listChildren, rootId } from "@/lib/drive";
import { cleanName, run } from "@/lib/driveApi";

/** GET /api/drive/files?parent=<id>  lists a folder. Without parent it lists the organization folder. */
export async function GET(req: NextRequest) {
  const parent = req.nextUrl.searchParams.get("parent");
  return run(async () => {
    const { parent: pid, items } = await listChildren(parent);
    return { parent: pid, isRoot: pid === rootId(), name: pid === rootId() ? null : await folderName(pid), items };
  });
}

/** POST { name, parent } creates a folder. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = cleanName(body.name);
  if (!name) return Response.json({ error: "Enter a folder name." }, { status: 400 });
  return run(() => createFolder(name, body.parent ?? null));
}
