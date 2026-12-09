import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { authConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  // Nothing to sign in to until Supabase is set up.
  if (!authConfigured()) redirect("/resources");
  return <LoginForm />;
}
