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
    <main className="signin">
      <div className="signin-art">
        <div className="bd"><span><Image src="/logo.png" alt="" width={34} height={34} priority /></span>Programmers&apos; Den</div>
        <div className="lede-wrap">
          <h2>Welcome back to <em>the Den.</em></h2>
          <p>Shared files, officer schedules, event deployment and finance, all in one place.</p>
        </div>
        <small><Link href="/">Home</Link> &nbsp;·&nbsp; <Link href="/privacy">Privacy policy</Link></small>
      </div>
      <div className="signin-form">
      <form onSubmit={submit}>
        <div>
          <h1>Sign in</h1>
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
        <p className="fnt">Forgot your password? Ask an admin to reset it.</p>
      </form>
      </div>
    </main>
  );
}
