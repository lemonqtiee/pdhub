"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ACCESS, NAV, ROLES, type ViewId } from "@/lib/access";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useApp } from "./context";
import { Icon } from "./Icon";
import { Avatar, Field, photoFor } from "./ui";

const ROLE_LABEL = { admin: "Admin", officer: "Officer", finance: "Finance" } as const;

function ChangePassword({ onClose }: { onClose: () => void }) {
  const { toast } = useApp();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setErr("Use at least 8 characters.");
    setBusy(true);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    toast("Password changed");
    onClose();
  };

  return (
    <div className="scrim mid" onClick={onClose}>
      <form className="pv" role="dialog" aria-modal="true" aria-labelledby="cpt" onSubmit={submit} onClick={(e) => e.stopPropagation()} style={{ width: "min(420px,100%)", padding: 24, gap: 16 }}>
        <h3 id="cpt" style={{ fontSize: 22, fontWeight: 700 }}>Change password</h3>
        <Field id="npw" label="New password">
          <input id="npw" className="inp" type="password" autoComplete="new-password" autoFocus value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} />
        </Field>
        {err && <p role="alert" className="note warn" style={{ margin: 0 }}>{err}</p>}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn pri" disabled={busy}>Save password</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { mode, ready, user, role, setRole, signOut, toastMsg } = useApp();
  const path = usePathname();
  const router = useRouter();
  const [pwOpen, setPwOpen] = useState(false);
  const current = path.split("/")[1] as ViewId;
  // Members needs real logins, so it only exists in live mode.
  const allowed = ACCESS[role].filter((v) => mode === "live" || v !== "members");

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
        <div className="navwrap">
          <span className="nvl">Workspace</span>
          <nav id="nav" aria-label="Main">
            {NAV.filter((n) => allowed.includes(n.id)).map((n) => (
              <Link key={n.id} href={`/${n.id}`} className="nv" aria-current={current === n.id ? "page" : undefined}>
                <Icon name={n.id} />
                <span>{n.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {mode === "demo" ? (
          <div className="who-sw" role="group" aria-label="Preview as">
            <span>Preview as</span>
            {ROLES.map((r) => (
              <button key={r.id} className="rb" aria-pressed={role === r.id} onClick={() => setRole(r.id)}>
                <Avatar name={r.label} size={30} photo={r.id === "admin" ? photoFor("progdenofficial@gmail.com") : undefined} />
                <span><b>{r.label}</b></span>
              </button>
            ))}
            <p>Prototype only. Add Supabase settings to turn on real logins.</p>
          </div>
        ) : (
          <div className="who-sw" role="group" aria-label="Account">
            <div className="me">
              <Avatar name={user?.name || user?.email || "?"} size={36} photo={photoFor(user?.email)} />
              <span style={{ minWidth: 0 }}>
                <b>{user?.name || user?.email}</b>
                <em>{ROLE_LABEL[role]}</em>
              </span>
            </div>
            <div className="mea">
              <button className="rb" onClick={() => setPwOpen(true)}><span><b>Password</b></span></button>
              <button className="rb" onClick={() => signOut()}><span><b>Sign out</b></span></button>
            </div>
          </div>
        )}
        <div className="rfoot"><Link href="/">Home</Link><Link href="/privacy">Privacy</Link></div>
      </aside>
      <main>
        {ready ? children : (
          <div className="page" aria-busy="true" aria-label="Loading">
            <div className="skel" style={{ width: 220, height: 34 }} />
            <div className="skel" style={{ width: "60%", height: 16 }} />
            <div className="skel" style={{ height: 260, borderRadius: 14, marginTop: 8 }} />
          </div>
        )}
      </main>
      <div id="toast" role="status" className={toastMsg ? "show" : ""}>{toastMsg}</div>
      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} />}
    </div>
  );
}
