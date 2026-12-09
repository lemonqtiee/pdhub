import type { NextRequest } from "next/server";
import { isEmail, isRole, requireAdmin } from "@/lib/members";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** GET lists every member. */
export async function GET() {
  const who = await requireAdmin();
  if (who instanceof Response) return who;
  const { data, error } = await supabaseAdmin().from("profiles").select("id,email,name,role,created_at").order("created_at");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ members: data, me: who.id });
}

/** POST { email, name, role, password } creates a login. No email is sent, so the admin shares the password. */
export async function POST(req: NextRequest) {
  const who = await requireAdmin();
  if (who instanceof Response) return who;
  const b = await req.json().catch(() => ({}));
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 120) : "";
  if (!isEmail(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!isRole(b.role)) return Response.json({ error: "Choose a role." }, { status: 400 });
  if (typeof b.password !== "string" || b.password.length < 8) return Response.json({ error: "The password needs at least 8 characters." }, { status: 400 });

  const { data, error } = await supabaseAdmin().auth.admin.createUser({
    email, password: b.password, email_confirm: true, user_metadata: { name }, app_metadata: { role: b.role },
  });
  if (error) {
    const taken = /already|registered|exists/i.test(error.message);
    return Response.json({ error: taken ? "Someone with that email already has a login." : error.message }, { status: taken ? 409 : 400 });
  }
  // The profile is created by a database trigger that runs before app_metadata is attached,
  // so set the role explicitly instead of relying on it.
  const upd = await supabaseAdmin().from("profiles").update({ role: b.role, name }).eq("id", data.user.id);
  if (upd.error) return Response.json({ error: `The login was created but its role could not be set: ${upd.error.message}` }, { status: 500 });
  return Response.json({ id: data.user.id });
}
