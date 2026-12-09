"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ACCESS, NAV, ROLES, type ViewId } from "@/lib/access";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Avatar } from "./ui";

export function Shell({ children }: { children: ReactNode }) {
  const { role, setRole, toastMsg } = useApp();
  const path = usePathname();
  const router = useRouter();
  const current = path.split("/")[1] as ViewId;
  const allowed = ACCESS[role];

  // Send people away from screens their role cannot open.
  useEffect(() => {
    if (NAV.some((n) => n.id === current) && !allowed.includes(current)) router.replace("/resources");
  }, [current, allowed, router]);

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand">
          <Image src="/logo.png" alt="" width={38} height={38} priority />
          <div><b>Programmers&apos; Den</b></div>
        </div>
        <nav id="nav" aria-label="Main">
          {NAV.filter((n) => allowed.includes(n.id)).map((n) => (
            <Link key={n.id} href={`/${n.id}`} className="nv" aria-current={current === n.id ? "page" : undefined}>
              <Icon name={n.id} />
              <span>{n.label}</span>
              {role === "admin" && n.id === "finance" && (
                <span className="lk" title="Finance team only"><Icon name="lock" size={15} stroke={2} /></span>
              )}
            </Link>
          ))}
        </nav>
        <div className="who-sw" role="group" aria-label="Preview as">
          <span>Preview as</span>
          {ROLES.map((r) => (
            <button key={r.id} className="rb" aria-pressed={role === r.id} onClick={() => setRole(r.id)}>
              <Avatar name={r.label} size={30} />
              <span><b>{r.label}</b></span>
            </button>
          ))}
          <p>Prototype only. The real system uses separate logins.</p>
        </div>
      </aside>
      <main>{children}</main>
      <div id="toast" role="status" className={toastMsg ? "show" : ""}>{toastMsg}</div>
    </div>
  );
}
