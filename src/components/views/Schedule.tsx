"use client";

import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { colorSlot, freeGaps, subjectKey, subjectOrder, weekSummary } from "@/lib/schedule";
import { DAYS, DAY_START_MIN, HOURS, fa, faMin } from "@/lib/time";
import type { ClassMeeting, Officer } from "@/lib/types";
import { Seg } from "../ui";

const SLOTS = 24; // half-hour rows from 7 AM to 7 PM

/** Soft fill, accent edge and text colour per subject. Chosen to sit with the brand green. */
const PALETTE = [
  { bg: "#DDF6E8", bd: "#01B65C", tx: "#0B4A31" },
  { bg: "#D8EEF0", bd: "#1A9AA6", tx: "#0B4950" },
  { bg: "#FBEBCB", bd: "#E8A33D", tx: "#5C3300" },
  { bg: "#E6E1F6", bd: "#7C66D6", tx: "#34267A" },
  { bg: "#F8DDE2", bd: "#D9576B", tx: "#6E1F2D" },
  { bg: "#DCE9F8", bd: "#3F7FD1", tx: "#12356B" },
  { bg: "#E3E8EA", bd: "#6B7C85", tx: "#26343B" },
] as const;

const narrow = (cb: () => void) => {
  const m = window.matchMedia("(max-width:860px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const hours = (m: number) => `${Math.round((m / 60) * 10) / 10} hr`;

function useColors(classes: ClassMeeting[]) {
  const order = subjectOrder(classes);
  // First come, first served through the palette, so neighbouring subjects rarely share a colour.
  const slot = (name: string) => {
    const i = order.indexOf(subjectKey(name));
    return PALETTE[(i >= 0 ? i : colorSlot(subjectKey(name), PALETTE.length)) % PALETTE.length];
  };
  return { order, slot };
}

const vars = (p: (typeof PALETTE)[number]): CSSProperties => ({ ["--bg" as string]: p.bg, ["--bd" as string]: p.bd, ["--tx" as string]: p.tx });
const isLab = (name: string) => /\s(LAB|LABORATORY)\.?$/i.test(name);

function WeekGrid({ classes, slot }: { classes: ClassMeeting[]; slot: ReturnType<typeof useColors>["slot"] }) {
  const cells: ReactNode[] = [];
  for (let r = 0; r < SLOTS; r++) {
    const onHour = r % 2 === 0;
    if (onHour) cells.push(<span key={`l${r}`} className="hl" style={{ gridRow: r + 2 }}>{fa(HOURS[r / 2])}</span>);
    DAYS.forEach((d, i) => cells.push(<span key={`${r}-${d}`} className={`tc${onHour ? " h" : ""}${i === 5 ? " end" : ""}`} style={{ gridColumn: i + 2, gridRow: r + 2 }} />));
  }
  return (
    <div className="scroll weekview">
      <div className="tt">
        <span />
        {DAYS.map((d) => <span key={d} className="dh2">{d}</span>)}
        {cells}
        {classes.map((c, i) => {
          const from = Math.max(0, Math.floor((c.s - DAY_START_MIN) / 30));
          const to = Math.min(SLOTS, Math.ceil((c.e - DAY_START_MIN) / 30));
          if (to <= 0 || from >= SLOTS) return null;
          return (
            <div key={i} className="cl" title={[c.c, `${faMin(c.s)} to ${faMin(c.e)}`, c.room].filter(Boolean).join(", ")}
              style={{ gridColumn: c.d + 2, gridRow: `${from + 2}/${to + 2}`, ...vars(slot(c.c)) }}>
              <b>{c.c}</b>
              <small>{faMin(c.s)}&ndash;{faMin(c.e)}</small>
              {c.room && <small className="rm">{c.room}</small>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DayList({ classes, slot, day, setDay }: { classes: ClassMeeting[]; slot: ReturnType<typeof useColors>["slot"]; day: number; setDay: (d: number) => void }) {
  const today = classes.filter((c) => c.d === day).sort((a, b) => a.s - b.s);
  const gaps = freeGaps(today, 30);
  type Row = { kind: "class"; c: ClassMeeting } | { kind: "free"; s: number; e: number };
  const rows: Row[] = [
    ...today.map((c): Row => ({ kind: "class", c })),
    ...gaps.map((g): Row => ({ kind: "free", s: g.s, e: g.e })),
  ].sort((a, b) => (a.kind === "class" ? a.c.s : a.s) - (b.kind === "class" ? b.c.s : b.s));

  return (
    <div className="dayview">
      <div className="dtabs" role="group" aria-label="Day">
        {DAYS.map((d, i) => {
          const n = classes.filter((c) => c.d === i).length;
          return (
            <button key={d} type="button" aria-pressed={day === i} onClick={() => setDay(i)}>
              {d}<span className={n ? "" : "z"}>{n}</span>
            </button>
          );
        })}
      </div>
      <ol className="dlist">
        {rows.map((r, i) => r.kind === "class" ? (
          <li key={i} className="dcl" style={vars(slot(r.c.c))}>
            <span className="dt"><b>{faMin(r.c.s)}</b><small>{faMin(r.c.e)}</small></span>
            <span className="dn"><b>{r.c.c}</b><small>{[hours(r.c.e - r.c.s), isLab(r.c.c) ? "lab" : "", r.c.room].filter(Boolean).join(", ")}</small></span>
          </li>
        ) : (
          <li key={i} className="dfree"><span className="dt"><b>{faMin(r.s)}</b><small>{faMin(r.e)}</small></span><span>Free for {hours(r.e - r.s)}</span></li>
        ))}
      </ol>
    </div>
  );
}

export function Schedule({ o }: { o: Officer }) {
  const isNarrow = useSyncExternalStore(narrow, () => window.matchMedia("(max-width:860px)").matches, () => false);
  const [picked, setPicked] = useState<"week" | "day" | null>(null);
  const first = o.sched.length ? Math.min(...o.sched.map((c) => c.d)) : 0;
  const [day, setDay] = useState(first);
  const view = picked ?? (isNarrow ? "day" : "week");
  const { order, slot } = useColors(o.sched);
  const sum = weekSummary(o.sched);

  return (
    <div className={`sched v-${view}`}>
      <div className="sumbar">
        <div className="chips">
          <span className="chip"><b>{sum.count}</b> classes</span>
          <span className="chip"><b>{sum.hours}</b> hr a week</span>
          {sum.busiest !== null && <span className="chip">Busiest <b>{DAYS[sum.busiest]}</b></span>}
        </div>
        <Seg label="Schedule view" value={view} onChange={setPicked}
          items={[{ id: "week", label: "Week" }, { id: "day", label: "By day" }]} />
      </div>
      {view === "week" ? <WeekGrid classes={o.sched} slot={slot} /> : <DayList classes={o.sched} slot={slot} day={day} setDay={setDay} />}
      <ul className="legend" aria-label="Subjects">
        {order.map((k) => <li key={k}><i style={{ background: slot(k).bd }} />{k}</li>)}
      </ul>
    </div>
  );
}
