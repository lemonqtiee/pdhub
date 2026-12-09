import type { NextRequest } from "next/server";
import { isRole, requireAdmin } from "@/lib/members";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** PATCH { role?, name?, password? } changes a member. Admins cannot change their own role. */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/members/[id]">) {
  const who = await requireAdmin();
  if (who instanceof Response) return who;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const admin = supabaseAdmin();

  if (b.role !== undefined) {
    if (!isRole(b.role)) return Response.json({ error: "Choose a role." }, { status: 400 });
    if (id === who.id) return Response.json({ error: "You cannot change your own role. Ask another admin." }, { status: 400 });
    const { error } = await admin.auth.admin.updateUserById(id, { app_metadata: { role: b.role } });
    if (error) return Response.json({ error: error.message }, { status: 400 });
    const upd = await admin.from("profiles").update({ role: b.role }).eq("id", id);
    if (upd.error) return Response.json({ error: upd.error.message }, { status: 500 });
  }
  if (b.password !== undefined) {
    if (typeof b.password !== "string" || b.password.length < 8) return Response.json({ error: "The password needs at least 8 characters." }, { status: 400 });
    const { error } = await admin.auth.admin.updateUserById(id, { password: b.password });
    if (error) return Response.json({ error: error.message }, { status: 400 });
  }
  if (b.name !== undefined) {
    const name = String(b.name).trim().slice(0, 120);
    const { error } = await admin.from("profiles").update({ name }).eq("id", id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
  }
  return Response.json({ ok: true });
}

/** DELETE removes the login. Admins cannot remove themselves. */
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/members/[id]">) {
  const who = await requireAdmin();
  if (who instanceof Response) return who;
  const { id } = await ctx.params;
  if (id === who.id) return Response.json({ error: "You cannot remove your own login." }, { status: 400 });
  const { error } = await supabaseAdmin().auth.admin.deleteUser(id);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}
