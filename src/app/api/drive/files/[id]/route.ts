import type { NextRequest } from "next/server";
import { renameFile, trashFile } from "@/lib/drive";
import { cleanName, run } from "@/lib/driveApi";

/** PATCH { name } renames a file or folder. */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/drive/files/[id]">) {
  const { id } = await ctx.params;
  const name = cleanName((await req.json().catch(() => ({}))).name);
  if (!name) return Response.json({ error: "Enter a name." }, { status: 400 });
  return run(async () => { await renameFile(id, name); return { ok: true }; });
}

/** DELETE moves a file or folder to the Drive trash. */
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/drive/files/[id]">) {
  const { id } = await ctx.params;
  return run(async () => { await trashFile(id); return { ok: true }; });
}
