"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/ui";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      setErr(error.message === "Invalid login credentials" ? "Incorrect email or password." : error.message);
      return;
    }
    // A full load so the server sees the new session cookie.
    // Full page load on purpose, so the server sees the changed session cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/resources");
  };

  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 20, maxWidth: "none" }}>
      <form onSubmit={submit} className="card" style={{ width: "min(400px,100%)", display: "flex", flexDirection: "column", gap: 16, padding: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ background: "var(--ink)", borderRadius: 12, padding: 6, display: "grid" }}><Image src="/logo.png" alt="" width={34} height={34} priority /></span>
          <b style={{ font: "700 18px var(--display)", letterSpacing: "-.01em" }}>Programmers&apos; Den</b>
        </div>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.025em" }}>Sign in</h1>
          <p className="mut" style={{ marginTop: 4 }}>Use the email and password an admin set up for you.</p>
        </div>
        <Field id="em" label="Email">
          <input id="em" className="inp" type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="pw" label="Password">
          <input id="pw" className="inp" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {err && <p role="alert" className="note warn" style={{ margin: 0 }}>{err}</p>}
        <button className="btn pri" style={{ height: 44 }} disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
        <p className="fnt">Forgot your password? Ask an admin to reset it. <Link href="/privacy" style={{ color: "var(--g2)" }}>Privacy policy</Link></p>
      </form>
    </main>
  );
}
