import "server-only";
import { getSessionUser, type SessionUser } from "./session";
import type { Role } from "./types";

export const ROLE_VALUES: Role[] = ["admin", "officer", "finance"];
export const isRole = (v: unknown): v is Role => typeof v === "string" && (ROLE_VALUES as string[]).includes(v);
export const isEmail = (v: unknown): v is string => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;

/** Only admins may manage members. Returns the admin, or an error response to send back. */
export async function requireAdmin(): Promise<SessionUser | Response> {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.role !== "admin") return Response.json({ error: "Only admins can manage members." }, { status: 403 });
  return user;
}
