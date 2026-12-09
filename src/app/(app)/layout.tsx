import { redirect } from "next/navigation";
import { DbProvider } from "@/components/DbProvider";
import { DemoProvider } from "@/components/DemoProvider";
import { Shell } from "@/components/Shell";
import { getSessionUser } from "@/lib/session";
import { authConfigured } from "@/lib/supabase/env";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Prototype mode: no Supabase settings, so sample data and a role switcher.
  if (!authConfigured()) {
    return <DemoProvider><Shell>{children}</Shell></DemoProvider>;
  }
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <DbProvider user={user}><Shell>{children}</Shell></DbProvider>;
}
