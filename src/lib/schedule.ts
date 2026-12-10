import { DAY_END_MIN, DAY_START_MIN } from "./time.ts";
import type { ClassMeeting } from "./types.ts";

/** "WMA 1 LEC" and "WMA 1 LAB" are one subject, so they share a colour. */
export const subjectKey = (name: string) => name.replace(/\s+(LEC|LAB|LECTURE|LABORATORY)\.?$/i, "").trim().toUpperCase();

/** Stable colour slot for a subject: the same subject is always the same colour. */
export function colorSlot(key: string, slots: number) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % slots;
}

/** Distinct subjects in the order they first appear, so colours can be assigned without clashes. */
export function subjectOrder(classes: ClassMeeting[]) {
  const seen: string[] = [];
  for (const c of [...classes].sort((a, b) => a.d - b.d || a.s - b.s)) {
    const k = subjectKey(c.c);
    if (!seen.includes(k)) seen.push(k);
  }
  return seen;
}

export interface Gap { s: number; e: number }

/** Free stretches of the day (at least `min` minutes) between 7 AM and 7 PM, around the given classes. */
export function freeGaps(day: ClassMeeting[], min = 30): Gap[] {
  const sorted = [...day].sort((a, b) => a.s - b.s);
  const out: Gap[] = [];
  let cursor = DAY_START_MIN;
  for (const c of sorted) {
    if (c.s - cursor >= min) out.push({ s: cursor, e: c.s });
    cursor = Math.max(cursor, c.e);
  }
  if (DAY_END_MIN - cursor >= min) out.push({ s: cursor, e: DAY_END_MIN });
  return out;
}

export function weekSummary(classes: ClassMeeting[]) {
  const minutes = classes.reduce((n, c) => n + (c.e - c.s), 0);
  const perDay = new Map<number, number>();
  for (const c of classes) perDay.set(c.d, (perDay.get(c.d) ?? 0) + (c.e - c.s));
  let busiest: number | null = null;
  for (const [d, m] of perDay) if (busiest === null || m > perDay.get(busiest)!) busiest = d;
  return { count: classes.length, hours: Math.round((minutes / 60) * 10) / 10, days: perDay.size, busiest };
}
