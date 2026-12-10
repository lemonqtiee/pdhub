"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Role } from "@/lib/types";
import { useApp } from "../context";
import { Icon } from "../Icon";
import { Avatar, Empty, Field, PageHeader, photoFor } from "../ui";

interface Member { id: string; email: string; name: string; role: Role; created_at: string }

const ROLE_HELP: Record<Role, string> = {
  admin: "Manages officers, schedules, deployment and members. Can view finance but not record entries.",
  officer: "Can use Resources only.",
  finance: "Can use Resources and record finance entries.",
};

async function call<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `Request failed (${r.status})`);
  return j as T;
}

/** A readable temporary password the admin can pass on. No look-alike characters. */
const makePassword = () => {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map((b) => chars[b % chars.length]).join("");
};

export function MembersView() {
  const { toast } = useApp();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [me, setMe] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "officer" as Role, password: "" });
  const [shown, setShown] = useState<{ email: string; password: string } | null>(null);
  const [resetting, setResetting] = useState<{ id: string; password: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    let live = true;
    call<{ members: Member[]; me: string }>("/api/members")
      .then((j) => { if (live) { setMembers(j.members); setMe(j.me); } })
      .catch((e: Error) => { if (live) { setError(e.message); setMembers([]); } });
    return () => { live = false; };
  }, [version]);

  const act = async (fn: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    act(async () => {
      await call("/api/members", "POST", form);
      setShown({ email: form.email.trim().toLowerCase(), password: form.password });
      setAdding(false); setForm({ name: "", email: "", role: "officer", password: "" });
      toast("Member added");
      load();
    });
  };

  return (
    <div className="page enter">
      <PageHeader title="Members" sub="People who can sign in. You set each person's first password and share it with them. They can change it after signing in.">
        <button className="btn pri" onClick={() => { setAdding(true); setForm((f) => ({ ...f, password: makePassword() })); setShown(null); }}><Icon name="plus" size={18} stroke={2} />Add member</button>
      </PageHeader>

      {error && <div className="note warn" role="alert" style={{ margin: 0 }}>{error}</div>}

      {shown && (
        <div className="note" style={{ margin: 0 }}>
          <b>Share these sign-in details with {shown.email}.</b> The password is not shown again.
          <div style={{ marginTop: 8, fontFamily: "monospace", fontSize: 15 }}>{shown.email} / {shown.password}</div>
          <button className="btn sm" style={{ marginTop: 10 }} onClick={() => setShown(null)}>Done</button>
        </div>
      )}

      {adding && (
        <form className="card" onSubmit={create} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, alignItems: "end" }}>
          <Field id="mn" label="Name"><input id="mn" className="inp" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field id="me" label="Email"><input id="me" className="inp" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field id="mr" label="Role">
            <select id="mr" className="inp" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              <option value="officer">Officer</option><option value="finance">Finance</option><option value="admin">Admin</option>
            </select>
          </Field>
          <Field id="mp" label="First password">
            <div style={{ display: "flex", gap: 6 }}>
              <input id="mp" className="inp" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="btn" onClick={() => setForm({ ...form, password: makePassword() })}>New</button>
            </div>
          </Field>
          <p className="fnt" style={{ gridColumn: "1/-1" }}>{ROLE_HELP[form.role]}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn pri" disabled={busy}>Add member</button>
            <button type="button" className="btn" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}

      <section className="card" style={{ padding: 8 }}>
        {members === null ? <Empty title="Loading" /> : members.length === 0 ? <Empty title="No members yet" /> : (
          <div className="sep">
            {members.map((m) => (
              <div key={m.id} className="li" style={{ padding: "12px 10px", flexWrap: "wrap" }}>
                <span style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                  <Avatar name={m.name || m.email} size={40} photo={photoFor(m.email)} />
                  <span style={{ minWidth: 0 }}><b style={{ display: "block" }}>{m.name || m.email}{m.id === me && " (you)"}</b><span className="fnt">{m.email}</span></span>
                </span>
                <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {resetting?.id === m.id ? (
                    <form style={{ display: "flex", gap: 6 }} onSubmit={(e) => { e.preventDefault(); act(async () => { await call(`/api/members/${m.id}`, "PATCH", { password: resetting.password }); setShown({ email: m.email, password: resetting.password }); setResetting(null); toast("Password reset"); }); }}>
                      <input className="inp" aria-label={`New password for ${m.email}`} style={{ width: 170 }} required minLength={8} value={resetting.password} onChange={(e) => setResetting({ id: m.id, password: e.target.value })} />
                      <button className="btn pri sm" disabled={busy}>Set</button>
                      <button type="button" className="btn sm" onClick={() => setResetting(null)}>Cancel</button>
                    </form>
                  ) : removing === m.id ? (
                    <span className="confirm" style={{ borderRadius: 8 }}>
                      <span>Remove this login?</span>
                      <button className="btn sm warn" disabled={busy} onClick={() => act(async () => { await call(`/api/members/${m.id}`, "DELETE"); setRemoving(null); toast("Member removed"); load(); })}>Remove</button>
                      <button className="btn sm" onClick={() => setRemoving(null)}>Keep</button>
                    </span>
                  ) : (
                    <>
                      <select className="inp" aria-label={`Role for ${m.email}`} style={{ width: 120, height: 36 }} value={m.role} disabled={m.id === me || busy}
                        onChange={(e) => act(async () => { await call(`/api/members/${m.id}`, "PATCH", { role: e.target.value }); toast("Role changed"); load(); })}>
                        <option value="officer">Officer</option><option value="finance">Finance</option><option value="admin">Admin</option>
                      </select>
                      <button className="btn sm" onClick={() => setResetting({ id: m.id, password: makePassword() })}>Reset password</button>
                      {m.id !== me && <button className="ib bad" aria-label={`Remove ${m.email}`} onClick={() => setRemoving(m.id)}><Icon name="trash" size={17} /></button>}
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
