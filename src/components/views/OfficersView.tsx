"use client";

import { useState } from "react";
import { SAMPLE_SCHEDULES } from "@/lib/seed";
import { DAYS, HOURS, fa, fmt } from "@/lib/time";
import type { ClassMeeting, Officer } from "@/lib/types";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { Avatar, Field, PageHeader } from "../ui";

interface Review { oid: number; file: string; classes: ClassMeeting[] }

function Timetable({ o }: { o: Officer }) {
  return (
    <div className="scroll">
      <div className="tt">
        <span />
        {DAYS.map((d) => <span key={d} className="dh2">{d}</span>)}
        {HOURS.map((h, r) => (
          <span key={`r${h}`} style={{ display: "contents" }}>
            <span className="hl" style={{ gridRow: r + 2 }}>{fa(h)}</span>
            {DAYS.map((_, d) => <span key={d} className="tc" style={{ gridColumn: d + 2, gridRow: r + 2 }} />)}
          </span>
        ))}
        {o.sched.map((c, i) => (
          <div key={i} className="cl" style={{ gridColumn: c.d + 2, gridRow: `${c.s - 7 + 2}/${c.e - 7 + 2}` }}>
            {c.c}<small>{fa(c.s)} to {fa(c.e)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewForm({ review, setReview, onSave }: { review: Review; setReview: (r: Review | null) => void; onSave: () => void }) {
  const patch = (i: number, p: Partial<ClassMeeting>) =>
    setReview({ ...review, classes: review.classes.map((c, k) => (k === i ? { ...c, ...p } : c)) });
  return (
    <>
      <div className="note warn" style={{ marginTop: 0 }}>
        <b>Check these classes before saving.</b> They were read from {review.file}. A wrong time could send an officer to an event during class. (Prototype: sample classes stand in for the real reader.)
      </div>
      <div className="sep">
        {review.classes.length === 0 && <p className="mut" style={{ padding: "12px 0" }}>No classes yet. Add one below.</p>}
        {review.classes.map((c, i) => (
          <div className="rv" key={i}>
            <Field id={`rn${i}`} label="Subject"><input id={`rn${i}`} className="inp" value={c.c} onChange={(e) => patch(i, { c: e.target.value })} /></Field>
            <Field id={`rd${i}`} label="Day">
              <select id={`rd${i}`} className="inp" value={c.d} onChange={(e) => patch(i, { d: +e.target.value })}>
                {DAYS.map((d, k) => <option key={d} value={k}>{d}</option>)}
              </select>
            </Field>
            <Field id={`rs${i}`} label="From">
              <select id={`rs${i}`} className="inp" value={c.s} onChange={(e) => { const s = +e.target.value; patch(i, { s, e: c.e <= s ? s + 1 : c.e }); }}>
                {HOURS.map((h) => <option key={h} value={h}>{fmt(h)}</option>)}
              </select>
            </Field>
            <Field id={`re${i}`} label="To">
              <select id={`re${i}`} className="inp" value={c.e} onChange={(e) => patch(i, { e: +e.target.value })}>
                {HOURS.map((h) => h + 1).filter((h) => h > c.s).map((h) => <option key={h} value={h}>{fmt(h)}</option>)}
              </select>
            </Field>
            <button type="button" className="btn" aria-label={`Remove ${c.c}`} onClick={() => setReview({ ...review, classes: review.classes.filter((_, k) => k !== i) })}>Remove</button>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        <button className="btn pri" onClick={onSave}><Icon name="check" size={16} stroke={2.2} />Save schedule</button>
        <button className="btn" onClick={() => setReview({ ...review, classes: [...review.classes, { d: 0, s: 8, e: 10, c: "New class" }] })}>Add a class</button>
        <button className="btn ghost" onClick={() => setReview(null)}>Cancel</button>
      </div>
    </>
  );
}

export function OfficersView() {
  const { officers, saveSchedule, toast } = useApp();
  const [sel, setSel] = useState(officers[0].id);
  const [review, setReview] = useState<Review | null>(null);
  const o = officers.find((x) => x.id === sel)!;
  const done = officers.filter((x) => x.cor).length;
  const reviewing = review && review.oid === o.id ? review : null;

  const onCor = (file: File | undefined) => {
    if (!file) return;
    // Prototype: sample classes stand in for what the COR reader will extract.
    const tpl = SAMPLE_SCHEDULES[o.id % SAMPLE_SCHEDULES.length];
    setReview({ oid: o.id, file: file.name, classes: tpl.map((c) => ({ ...c })) });
  };

  return (
    <div className="page enter">
      <PageHeader title="Officers" sub="Upload each officer’s Certificate of Registration. The class schedule on it becomes their availability.">
        <div className="meter"><span>{done} of {officers.length} schedules on file</span><i aria-hidden="true"><span style={{ width: `${(done / officers.length) * 100}%` }} /></i></div>
      </PageHeader>
      <div className="split2">
        <section className="card olist" aria-label="Officers">
          {officers.map((x) => (
            <button key={x.id} className="orow" aria-pressed={x.id === o.id} onClick={() => { setSel(x.id); setReview(null); }}>
              <Avatar name={x.name} size={40} />
              <span className="tx"><b>{x.name}</b><small>{x.role}</small></span>
              <span className={`tag ${x.cor ? "ok" : "warn"}`}>{x.cor ? "Schedule on file" : "No COR"}</span>
            </button>
          ))}
        </section>
        <section className="card">
          <div className="ohead">
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <Avatar name={o.name} size={56} />
              <div><h3>{o.name}</h3><p className="mut">{o.role}, {o.program}</p></div>
            </div>
            <label className={`btn ${o.cor ? "" : "pri"}`} style={{ cursor: "pointer" }}>
              <Icon name="up" size={18} stroke={2} />{o.cor ? "Replace COR" : "Upload COR"}
              <input className="sr" type="file" accept="application/pdf,.pdf" onChange={(e) => { onCor(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          </div>
          {reviewing ? (
            <div style={{ marginTop: 16 }}>
              <ReviewForm review={reviewing} setReview={setReview}
                onSave={() => { saveSchedule(o.id, reviewing.file, reviewing.classes); setReview(null); toast("Schedule saved"); }} />
            </div>
          ) : (
            <>
              <div className={`note ${o.cor ? "" : "warn"}`}>
                {o.cor ? `Schedule read from ${o.cor}: ${o.sched.length} class meetings a week.` : "No COR uploaded yet. Upload a PDF and this officer will appear as available in Deployment."}
              </div>
              {o.cor && <Timetable o={o} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
