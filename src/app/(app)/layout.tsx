import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { DbProvider } from "@/components/DbProvider";
import { DemoProvider } from "@/components/DemoProvider";
import { Shell } from "@/components/Shell";
import { getSessionUser } from "@/lib/session";
import { authConfigured } from "@/lib/supabase/env";

/** Reads the login on every request, so it must render at request time rather than at build time. */
async function Authed({ children }: { children: ReactNode }) {
  // Prototype mode: no Supabase settings, so sample data and a role switcher.
  if (!authConfigured()) {
    return <DemoProvider><Shell>{children}</Shell></DemoProvider>;
  }
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <DbProvider user={user}><Shell>{children}</Shell></DbProvider>;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<div className="app"><main><div className="page"><div className="card"><div className="empty"><b>Loading</b></div></div></div></main></div>}>
      <Authed>{children}</Authed>
    </Suspense>
  );
}
