"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { clash, isFree, overlaps, rank } from "@/lib/availability";
import { DAYS, DAY_END_MIN, DAY_START_MIN, HOURS, fa, faMin, fmt, fmtMin, fs, windowLabel } from "@/lib/time";
import { useApp } from "../context";
import { Icon } from "../Icon";
import { Avatar, Empty, Field, PageHeader, Seg } from "../ui";

export function DeploymentView() {
  const { officers, roster, toggleDeploy, removeDeploy, toast } = useApp();
  const [day, setDay] = useState(1);
  const [st, setSt] = useState(9);
  const [en, setEn] = useState(11);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [event, setEvent] = useState("Orientation Day booth");

  const w = windowLabel(day, st, en);
  const ev = event.trim() || "Event";
  const free = (d: number, s: number, e: number) => officers.filter((o) => isFree(o, d, s * 60, e * 60)).length;
  const rows = officers
    .map((o) => ({ o, free: isFree(o, day, st * 60, en * 60), hit: clash(o, day, st * 60, en * 60) }))
    .sort((a, b) => rank(a.o, day, st * 60, en * 60) - rank(b.o, day, st * 60, en * 60));
  const isDeployed = (oid: number) => roster.some((r) => r.oid === oid && r.w === w && r.ev === ev);

  const clickHour = (h: number) => {
    if (anchor === null) { setSt(h); setEn(h + 1); setAnchor(h); }
    else { setSt(Math.min(anchor, h)); setEn(Math.max(anchor, h) + 1); setAnchor(null); }
  };
  const win = <div className="win" style={{ left: `${((st - 7) / 12) * 100}%`, width: `${((en - st) / 12) * 100}%` }} />;

  /** The Deploy button, or the reason this officer cannot be deployed. Shared by the board and the phone cards. */
  const action = ({ o, free: isF, hit }: (typeof rows)[number]) => isF ? (
    <button className={`btn sm ${isDeployed(o.id) ? "ok" : "pri"}`} aria-pressed={isDeployed(o.id)}
      onClick={() => { const now = toggleDeploy({ oid: o.id, name: o.name, w, ev, day, st, en }); if (now) toast(`${o.name} deployed`); }}>
      {isDeployed(o.id) && <Icon name="check" size={16} stroke={2.2} />}{isDeployed(o.id) ? "Deployed" : "Deploy"}
    </button>
  ) : hit ? (
    <><span className="why">In class</span><span className="fnt">{hit.c}, {faMin(hit.s)} to {faMin(hit.e)}</span></>
  ) : (
    <><span className="fnt">Availability unknown</span><Link href="/officers" className="btn sm ghost" style={{ height: 28, padding: "0 6px", color: "var(--g2)" }}>Add COR</Link></>
  );

  return (
    <div className="page enter">
      <PageHeader title="Deployment" sub="Set the event window and see which officers are free, based on their class schedules." />
      <section className="card">
        <div className="evt">
          <Field id="ev" label="Event name"><input id="ev" className="inp" value={event} onChange={(e) => setEvent(e.target.value)} /></Field>
          <Field id="ds" label="From">
            <select id="ds" className="inp" value={st} onChange={(e) => { const s = +e.target.value; setSt(s); if (en <= s) setEn(s + 1); setAnchor(null); }}>
              {HOURS.map((h) => <option key={h} value={h}>{fmt(h)}</option>)}
            </select>
          </Field>
          <Field id="de" label="To">
            <select id="de" className="inp" value={en} onChange={(e) => { setEn(+e.target.value); setAnchor(null); }}>
              {HOURS.map((h) => h + 1).filter((h) => h > st).map((h) => <option key={h} value={h}>{fmt(h)}</option>)}
            </select>
          </Field>
        </div>
      </section>

      <div className="dbar">
        <Seg label="Day" value={String(day)} onChange={(v) => setDay(+v)}
          items={DAYS.map((d, i) => ({ id: String(i), label: d, count: free(i, st, en) }))} />
        <span className="mut">Free for {w}</span>
      </div>

      <div className="board scroll">
        <div className="bin">
          <div className="brow bh">
            <div className="bwho fnt" style={{ fontWeight: 600 }}>{rows.filter((r) => r.free).length} of {officers.length} free</div>
            <div className="trk">
              {win}
              <div className="hrs">
                {HOURS.map((h) => (
                  <button key={h} className={h >= st && h < en ? "in" : ""} onClick={() => clickHour(h)}
                    aria-label={`${fs(h)}${anchor === h ? ", window start" : ""}`}>{fa(h)}</button>
                ))}
              </div>
            </div>
            <div />
          </div>
          {rows.map((row, n) => { const { o } = row; return (
            <div className="brow" key={o.id}>
              <div className="bwho"><Avatar name={o.name} size={34} /><span style={{ minWidth: 0 }}><b>{o.name}</b><small>{o.role}</small></span></div>
              {o.cor ? (
                <div className="trk">
                  {win}
                  {o.sched.filter((c) => c.d === day && c.e > DAY_START_MIN && c.s < DAY_END_MIN).map((c, i) => {
                    const s = Math.max(c.s, DAY_START_MIN), e = Math.min(c.e, DAY_END_MIN), span = DAY_END_MIN - DAY_START_MIN;
                    return (
                      <div key={i} className={`blk${overlaps(c, day, st * 60, en * 60) ? " hit" : ""}`} title={`${c.c}, ${fmtMin(c.s)} to ${fmtMin(c.e)}`}
                        style={{ "--i": n, left: `${((s - DAY_START_MIN) / span) * 100}%`, width: `${((e - s) / span) * 100}%` } as CSSProperties}>{c.c}</div>
                    );
                  })}
                </div>
              ) : <div className="trk unk">No schedule on file</div>}
              <div className="bact">{action(row)}</div>
            </div>
          ); })}
          <div className="bkey">
            <span><i style={{ background: "var(--ink)" }} />In class</span>
            <span><i style={{ background: "var(--amb2)" }} />Class during the window</span>
            <span><i style={{ background: "rgba(1,218,111,.3)", border: "2px solid var(--g)" }} />Event window</span>
            <span className="fnt">{anchor !== null ? "Now click the last hour of the window." : "Click an hour to start the window, then click the last hour."}</span>
          </div>
        </div>
      </div>

      <div className="dcards">
        <p className="fnt dsum"><b>{rows.filter((r) => r.free).length} of {officers.length}</b> officers free. Change the window with From and To above.</p>
        {rows.map((row) => {
          const { o, free: isF, hit } = row;
          const today = o.sched.filter((c) => c.d === day).sort((a, b) => a.s - b.s);
          return (
            <article className={`dc ${isF ? "free" : hit ? "busy" : "unk"}`} key={o.id}>
              <div className="dc-h">
                <Avatar name={o.name} size={38} />
                <span className="dc-n"><b>{o.name}</b><small>{o.role}</small></span>
                <span className={`tag ${isF ? "ok" : hit ? "warn" : ""}`}>{isF ? "Free" : hit ? "In class" : "Unknown"}</span>
              </div>
              {o.cor ? (
                <div className="dc-c">
                  {today.length ? today.map((c, i) => (
                    <span key={i} className={`chp${overlaps(c, day, st * 60, en * 60) ? " hit" : ""}`}>{c.c}<small>{faMin(c.s)}&ndash;{faMin(c.e)}</small></span>
                  )) : <span className="fnt">No classes on {DAYS[day]}</span>}
                </div>
              ) : <p className="fnt">No schedule on file</p>}
              <div className="dc-a">{action(row)}</div>
            </article>
          );
        })}
      </div>

      <div className="dgrid">
        <section className="card">
          <div className="ch"><h3>Deployed</h3><span className="fnt">{roster.length} {roster.length === 1 ? "assignment" : "assignments"}</span></div>
          {roster.length ? (
            <div className="sep">
              {roster.map((r, i) => (
                <div className="li" key={`${r.oid}-${r.w}-${r.ev}`}>
                  <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <Avatar name={r.name} size={36} />
                    <span><b style={{ display: "block" }}>{r.name}</b><span className="fnt">{r.ev}, {r.w}</span></span>
                  </span>
                  <button className="btn sm" onClick={() => removeDeploy(i)}>Remove</button>
                </div>
              ))}
            </div>
          ) : <Empty title="No one deployed yet">Press Deploy on a free officer in the board above.</Empty>}
        </section>
        <section className="card">
          <div className="ch"><h3>Best times this week</h3><span className="fnt">Officers free each hour</span></div>
          <div className="scroll">
            <div className="heat">
              <span />
              {DAYS.map((d) => <span key={d} className="dn">{d}</span>)}
              {HOURS.map((h) => (
                <span key={h} style={{ display: "contents" }}>
                  <span className="hl">{fa(h)}</span>
                  {DAYS.map((dn, d) => {
                    const n = free(d, h, h + 1);
                    const [bg, fg] = n === 0 ? ["#E6EAE5", "#66726B"] : n <= 2 ? ["#CFF2DD", "#0E1511"] : n <= 4 ? ["#6DCE63", "#0B1A0E"] : ["#01604A", "#fff"];
                    const sel = d === day && h >= st && h < en;
                    return (
                      <button key={dn} className="hc" style={{ background: bg, color: fg, boxShadow: sel ? "inset 0 0 0 2.5px #0E1511" : "none" }}
                        aria-label={`${dn} ${fs(h)}, ${n} officers free`} onClick={() => { setDay(d); setSt(h); setEn(h + 1); setAnchor(null); }}>{n}</button>
                    );
                  })}
                </span>
              ))}
            </div>
          </div>
          <div className="fnt" style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 12 }}>
            <span>Click a cell to set the window.</span><span>Darker means more officers free.</span>
          </div>
        </section>
      </div>
    </div>
  );
}
