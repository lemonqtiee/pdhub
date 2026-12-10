"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { CorResult } from "@/lib/cor/parse";
import { sameName } from "@/lib/cor/parse";
import { DAYS, DAY_START_MIN, HOURS, fa, faMin, fmtMin, halfHours } from "@/lib/time";
import type { ClassMeeting, Officer } from "@/lib/types";
import { useApp } from "../context";
import { Icon } from "../Icon";
import { Avatar, Field, PageHeader } from "../ui";

/** A class row in the check screen. Title and room come from the COR and are only shown, not saved. */
type Row = ClassMeeting & { title?: string; room?: string };
interface Details { name: string; role: string; program: string; section: string }
interface Review {
  /** The officer being updated, or null when the COR is creating a new officer. */
  oid: number | null;
  label: string;
  classes: Row[];
  details: Details;
  /** Name and section as read from the COR, when one was read. */
  cor?: { printedName: string; name: string; section: string; term: string };
  /** Existing officer only: also update their name, program and section from the COR. */
  applyDetails: boolean;
  warnings: string[];
}

const SLOTS = 24; // half-hour rows from 7 AM to 7 PM

function Timetable({ o }: { o: Officer }) {
  const cells: ReactNode[] = [];
  for (let r = 0; r < SLOTS; r++) {
    const onHour = r % 2 === 0;
    if (onHour) cells.push(<span key={`l${r}`} className="hl" style={{ gridRow: r + 2 }}>{fa(HOURS[r / 2])}</span>);
    DAYS.forEach((_, d) => cells.push(<span key={`${r}-${d}`} className={`tc${onHour ? " h" : ""}`} style={{ gridColumn: d + 2, gridRow: r + 2 }} />));
  }
  return (
    <div className="scroll">
      <div className="tt">
        <span />
        {DAYS.map((d) => <span key={d} className="dh2">{d}</span>)}
        {cells}
        {o.sched.map((c, i) => {
          const from = Math.max(0, Math.floor((c.s - DAY_START_MIN) / 30));
          const to = Math.min(SLOTS, Math.ceil((c.e - DAY_START_MIN) / 30));
          if (to <= 0 || from >= SLOTS) return null;
          return (
            <div key={i} className="cl" style={{ gridColumn: c.d + 2, gridRow: `${from + 2}/${to + 2}` }}>
              {c.c}<small>{faMin(c.s)} to {faMin(c.e)}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewForm({ review, setReview, onSave, officerName, busy }: {
  review: Review; setReview: (r: Review | null) => void; onSave: () => void; officerName: string | null; busy: boolean;
}) {
  const patch = (i: number, p: Partial<Row>) =>
    setReview({ ...review, classes: review.classes.map((c, k) => (k === i ? { ...c, ...p } : c)) });
  const setDetails = (p: Partial<Details>) => setReview({ ...review, details: { ...review.details, ...p } });
  const isNew = review.oid === null;
  const mismatch = !isNew && review.cor && officerName && !sameName(review.cor.name, officerName);
  const times = halfHours(6, 22);

  return (
    <>
      {review.cor && (
        <div className={`note ${mismatch ? "warn" : ""}`} style={{ marginTop: 0 }}>
          <b>Read from the COR:</b> {review.cor.name}{review.cor.section && <>, section {review.cor.section}</>}{review.cor.term && <>, {review.cor.term}</>}.
          {mismatch && <> <b>This name does not match {officerName}.</b> Check that it is the right file before saving.</>}
        </div>
      )}
      {review.warnings.map((w, i) => <div key={i} className="note warn" style={{ marginTop: 0 }}>{w}</div>)}

      {isNew ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginBottom: 14 }}>
          <Field id="dn" label="Name"><input id="dn" className="inp" value={review.details.name} onChange={(e) => setDetails({ name: e.target.value })} /></Field>
          <Field id="dr" label="Position"><input id="dr" className="inp" placeholder="Secretary" value={review.details.role} onChange={(e) => setDetails({ role: e.target.value })} /></Field>
          <Field id="dp" label="Program and year"><input id="dp" className="inp" value={review.details.program} onChange={(e) => setDetails({ program: e.target.value })} /></Field>
          <Field id="ds" label="Section"><input id="ds" className="inp" value={review.details.section} onChange={(e) => setDetails({ section: e.target.value })} /></Field>
        </div>
      ) : review.cor && (
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14 }}>
            <input type="checkbox" checked={review.applyDetails} onChange={(e) => setReview({ ...review, applyDetails: e.target.checked })} style={{ marginTop: 4 }} />
            <span>Also update this officer&apos;s name, program and section from the COR. You can fix any mistakes below.</span>
          </label>
          {review.applyDetails && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginTop: 12 }}>
              <Field id="dn" label="Name"><input id="dn" className="inp" value={review.details.name} onChange={(e) => setDetails({ name: e.target.value })} /></Field>
              <Field id="dp" label="Program and year"><input id="dp" className="inp" value={review.details.program} onChange={(e) => setDetails({ program: e.target.value })} /></Field>
              <Field id="ds" label="Section"><input id="ds" className="inp" value={review.details.section} onChange={(e) => setDetails({ section: e.target.value })} /></Field>
            </div>
          )}
        </div>
      )}

      <div className="sep">
        {review.classes.length === 0 && <p className="mut" style={{ padding: "12px 0" }}>No classes yet. Add one below.</p>}
        {review.classes.map((c, i) => (
          <div className="rv" key={i}>
            <Field id={`rn${i}`} label="Subject">
              <input id={`rn${i}`} className="inp" value={c.c} onChange={(e) => patch(i, { c: e.target.value })} />
              {(c.title || c.room) && <span className="fnt">{[c.title, c.room && `Room ${c.room}`].filter(Boolean).join(", ")}</span>}
            </Field>
            <Field id={`rd${i}`} label="Day">
              <select id={`rd${i}`} className="inp" value={c.d} onChange={(e) => patch(i, { d: +e.target.value })}>
                {DAYS.map((d, k) => <option key={d} value={k}>{d}</option>)}
              </select>
            </Field>
            <Field id={`rs${i}`} label="From">
              <select id={`rs${i}`} className="inp" value={c.s} onChange={(e) => { const s = +e.target.value; patch(i, { s, e: c.e <= s ? s + 60 : c.e }); }}>
                {!times.includes(c.s) && <option value={c.s}>{fmtMin(c.s)}</option>}
                {times.map((m) => <option key={m} value={m}>{fmtMin(m)}</option>)}
              </select>
            </Field>
            <Field id={`re${i}`} label="To">
              <select id={`re${i}`} className="inp" value={c.e} onChange={(e) => patch(i, { e: +e.target.value })}>
                {!times.includes(c.e) && <option value={c.e}>{fmtMin(c.e)}</option>}
                {times.filter((m) => m > c.s).map((m) => <option key={m} value={m}>{fmtMin(m)}</option>)}
              </select>
            </Field>
            <button type="button" className="btn" aria-label={`Remove ${c.c}`} onClick={() => setReview({ ...review, classes: review.classes.filter((_, k) => k !== i) })}>Remove</button>
          </div>
        ))}
      </div>
      <p className="fnt" style={{ marginTop: 10 }}>The PDF itself is not saved. Only the classes above{isNew || review.applyDetails ? ", and the name, program and section," : ""} are kept.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        <button className="btn pri" onClick={onSave} disabled={busy || ((isNew || review.applyDetails) && !review.details.name.trim())}><Icon name="check" size={16} stroke={2.2} />{isNew ? "Add officer and save schedule" : "Save schedule"}</button>
        <button className="btn" onClick={() => setReview({ ...review, classes: [...review.classes, { d: 0, s: 8 * 60, e: 10 * 60, c: "New class" }] })}>Add a class</button>
        <button className="btn ghost" onClick={() => setReview(null)}>Cancel</button>
      </div>
    </>
  );
}

const toReview = (cor: CorResult, existing: Officer | null): Review => ({
  oid: existing ? existing.id : null,
  label: cor.student.term ? `COR ${cor.student.term}` : "COR",
  classes: cor.classes.map(({ d, s, e, c, title, room }) => ({ d, s, e, c, title, room })),
  details: { name: cor.student.name, role: "", program: cor.student.program, section: cor.student.section },
  cor: { printedName: cor.student.printedName, name: cor.student.name, section: cor.student.section, term: cor.student.term },
  // Offer to refresh an officer's details only when the COR is clearly the same person and something differs.
  applyDetails: !!existing && sameName(cor.student.name, existing.name) && (existing.program !== cor.student.program || existing.section !== cor.student.section),
  warnings: cor.warnings,
});

export function OfficersView() {
  const { officers, addOfficer, importOfficer, updateOfficer, deleteOfficer, saveSchedule, toast } = useApp();
  const [sel, setSel] = useState<number | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [adding, setAdding] = useState<Details | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editing, setEditing] = useState<Details | null>(null);
  const [err, setErr] = useState("");
  const [corError, setCorError] = useState<{ text: string; manual: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);

  const o = officers.find((x) => x.id === sel) ?? officers[0] ?? null;
  const done = officers.filter((x) => x.cor).length;
  const reviewing = review && (review.oid === null || (o && review.oid === o.id)) ? review : null;

  /** Sends the PDF to the server to read, then opens the check screen. The server keeps nothing. */
  const readCor = async (file: File | undefined, target: Officer | null) => {
    if (!file) return;
    setReading(true); setCorError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const r = await fetch("/api/cor/parse", { method: "POST", body });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setCorError({ text: j.error ?? "Could not read this file.", manual: !!j.scanned && !!target }); return; }
      setReview(toReview(j as CorResult, target));
    } catch {
      setCorError({ text: "Could not reach the server. Check your connection and try again.", manual: false });
    } finally { setReading(false); }
  };

  const startManual = () => {
    if (!o) return;
    setCorError(null);
    setReview({ oid: o.id, label: "Entered by hand", classes: [], details: { name: o.name, role: o.role, program: o.program, section: o.section }, applyDetails: false, warnings: [] });
  };

  /** Opens the saved classes in the same check screen, so a wrong time or subject can be fixed without the PDF. */
  const editSchedule = () => {
    if (!o) return;
    setCorError(null); setEditing(null);
    setReview({ oid: o.id, label: o.cor ?? "Entered by hand", classes: o.sched.map((c) => ({ ...c })), details: { name: o.name, role: o.role, program: o.program, section: o.section }, applyDetails: false, warnings: [] });
  };

  const submitEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!o || !editing) return;
    if (!editing.name.trim()) return setErr("Enter the officer's name.");
    setBusy(true);
    const failed = await updateOfficer(o.id, { name: editing.name.trim(), role: editing.role.trim(), program: editing.program.trim(), section: editing.section.trim() });
    setBusy(false);
    if (failed) return setErr(failed);
    setEditing(null); setErr("");
    toast("Details saved");
  };

  const submitAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!adding?.name.trim()) return setErr("Enter the officer's name.");
    setBusy(true);
    const failed = await addOfficer({ name: adding.name.trim(), role: adding.role.trim(), program: adding.program.trim(), section: adding.section.trim() });
    setBusy(false);
    if (failed) return setErr(failed);
    toast("Officer added");
    setAdding(null); setErr("");
  };

  const save = async () => {
    if (!reviewing) return;
    setBusy(true);
    const classes: ClassMeeting[] = reviewing.classes.map(({ d, s, e, c }) => ({ d, s, e, c }));
    const d = reviewing.details;
    let failed: string | null;
    if (reviewing.oid === null) {
      failed = await importOfficer({ name: d.name.trim(), role: d.role.trim(), program: d.program.trim(), section: d.section.trim() }, reviewing.label, classes);
    } else {
      failed = await saveSchedule(reviewing.oid, reviewing.label, classes, reviewing.applyDetails ? { name: d.name.trim(), program: d.program.trim(), section: d.section.trim() } : undefined);
    }
    setBusy(false);
    if (failed) return toast(failed);
    setReview(null);
    toast(reviewing.oid === null ? "Officer added" : "Schedule saved");
  };

  const remove = async () => {
    if (!o) return;
    const failed = await deleteOfficer(o.id);
    setConfirmDelete(false);
    if (failed) return toast(failed);
    setSel(null); setReview(null);
    toast("Officer removed");
  };

  const corInput = (target: Officer | null, label: string, primary: boolean) => (
    <label className={`btn ${primary ? "pri" : ""}`} style={{ cursor: "pointer" }} aria-busy={reading}>
      <Icon name="up" size={18} stroke={2} />{reading ? "Reading COR" : label}
      <input className="sr" type="file" accept="application/pdf,.pdf" disabled={reading} onChange={(e) => { readCor(e.target.files?.[0], target); e.target.value = ""; }} />
    </label>
  );

  return (
    <div className="page enter">
      <PageHeader title="Officers" sub="Upload each officer’s Certificate of Registration. Their name, section and class schedule are read from it, and the schedule becomes their availability.">
        {officers.length > 0 && <div className="meter"><span>{done} of {officers.length} schedules on file</span><i aria-hidden="true"><span style={{ width: `${(done / officers.length) * 100}%` }} /></i></div>}
        {corInput(null, "Add from COR", false)}
        <button className="btn pri" onClick={() => { setAdding({ name: "", role: "", program: "", section: "" }); setErr(""); }}><Icon name="plus" size={18} stroke={2} />Add officer</button>
      </PageHeader>

      {corError && (
        <div className="note warn" role="alert" style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span>{corError.text}</span>
          <span style={{ display: "flex", gap: 8 }}>
            {corError.manual && <button className="btn sm" onClick={startManual}>Add classes by hand</button>}
            <button className="btn sm" onClick={() => setCorError(null)}>Dismiss</button>
          </span>
        </div>
      )}

      {reviewing && reviewing.oid === null && (
        <section className="card">
          <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>New officer from COR</h3>
          <ReviewForm review={reviewing} setReview={setReview} onSave={save} officerName={null} busy={busy} />
        </section>
      )}

      {adding && (
        <form className="card" onSubmit={submitAdd} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, alignItems: "end" }}>
          <Field id="on" label="Name"><input id="on" className="inp" autoFocus value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} /></Field>
          <Field id="or" label="Position"><input id="or" className="inp" placeholder="Secretary" value={adding.role} onChange={(e) => setAdding({ ...adding, role: e.target.value })} /></Field>
          <Field id="op" label="Program and year"><input id="op" className="inp" placeholder="BS Information Technology, 2nd year" value={adding.program} onChange={(e) => setAdding({ ...adding, program: e.target.value })} /></Field>
          <Field id="os" label="Section"><input id="os" className="inp" placeholder="WMA-3A" value={adding.section} onChange={(e) => setAdding({ ...adding, section: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn pri" disabled={busy}>Add officer</button>
            <button type="button" className="btn" onClick={() => setAdding(null)}>Cancel</button>
          </div>
          {err && <p role="alert" className="note warn" style={{ margin: 0, gridColumn: "1/-1" }}>{err}</p>}
        </form>
      )}

      {!o ? (
        !reviewing && <div className="card"><div className="empty"><b>No officers yet</b><span>Upload an officer&apos;s COR with “Add from COR”, or add them by hand.</span></div></div>
      ) : (
        <div className="split2">
          <section className="card olist" aria-label="Officers">
            {officers.map((x) => (
              <button key={x.id} className="orow" aria-pressed={x.id === o.id} onClick={() => { setSel(x.id); setReview(null); setEditing(null); setConfirmDelete(false); setCorError(null); }}>
                <Avatar name={x.name} size={40} />
                <span className="tx"><b>{x.name}</b><small>{[x.role, x.section].filter(Boolean).join(", ")}</small></span>
                <span className={`tag ${x.cor ? "ok" : "warn"}`}>{x.cor ? "Schedule on file" : "No COR"}</span>
              </button>
            ))}
          </section>
          <section className="card">
            <div className="ohead">
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Avatar name={o.name} size={56} />
                <div><h3>{o.name}</h3><p className="mut">{[o.role, o.program, o.section && `Section ${o.section}`].filter(Boolean).join(", ")}</p></div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn" onClick={() => { setEditing({ name: o.name, role: o.role, program: o.program, section: o.section }); setErr(""); setReview(null); }}><Icon name="edit" size={16} />Edit details</button>
                {corInput(o, o.cor ? "Replace COR" : "Upload COR", !o.cor)}
                {confirmDelete ? (
                  <span className="confirm" style={{ borderRadius: 8 }}>
                    <span>Remove {o.name}?</span>
                    <button className="btn sm warn" onClick={remove}>Remove</button>
                    <button className="btn sm" onClick={() => setConfirmDelete(false)}>Keep</button>
                  </span>
                ) : <button className="ib bad" aria-label={`Remove ${o.name}`} onClick={() => setConfirmDelete(true)}><Icon name="trash" size={18} /></button>}
              </div>
            </div>
            {editing && (
              <form onSubmit={submitEdit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, alignItems: "end", marginTop: 16 }}>
                <Field id="en" label="Name"><input id="en" className="inp" autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
                <Field id="er" label="Position"><input id="er" className="inp" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} /></Field>
                <Field id="ep" label="Program and year"><input id="ep" className="inp" value={editing.program} onChange={(e) => setEditing({ ...editing, program: e.target.value })} /></Field>
                <Field id="es" label="Section"><input id="es" className="inp" value={editing.section} onChange={(e) => setEditing({ ...editing, section: e.target.value })} /></Field>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn pri" disabled={busy}>Save details</button>
                  <button type="button" className="btn" onClick={() => { setEditing(null); setErr(""); }}>Cancel</button>
                </div>
                {err && <p role="alert" className="note warn" style={{ margin: 0, gridColumn: "1/-1" }}>{err}</p>}
              </form>
            )}
            {reviewing && reviewing.oid === o.id ? (
              <div style={{ marginTop: 16 }}>
                <ReviewForm review={reviewing} setReview={setReview} onSave={save} officerName={o.name} busy={busy} />
              </div>
            ) : (
              <>
                <div className={`note ${o.cor ? "" : "warn"}`}>
                  {o.cor ? `Schedule read from ${o.cor}: ${o.sched.length} class meetings a week.` : "No COR uploaded yet. Upload a PDF and this officer will appear as available in Deployment."}
                </div>
                {o.cor && <><button className="btn sm" onClick={editSchedule} style={{ marginBottom: 12 }}><Icon name="edit" size={15} />Edit classes</button><Timetable o={o} /></>}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
