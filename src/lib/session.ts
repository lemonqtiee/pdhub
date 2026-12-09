import "server-only";
import type { Role, SessionUser } from "./types";
import { authConfigured } from "./supabase/env";
import { supabaseServer } from "./supabase/server";

export type { SessionUser };

/** The signed-in person and their role, or null. Verifies the login token with Supabase on every call. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!authConfigured()) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: p } = await supabase.from("profiles").select("email,name,role").eq("id", id).single();
  return p ? { id, email: p.email, name: p.name, role: p.role as Role } : null;
}
