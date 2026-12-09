import type { ClassMeeting, Officer } from "./types";

/** Two time ranges overlap when each starts before the other ends. All times are minutes after midnight. */
export const overlaps = (c: ClassMeeting, day: number, start: number, end: number) =>
  c.d === day && c.s < end && c.e > start;

/** The class that clashes with a window, if any. */
export const clash = (o: Officer, day: number, start: number, end: number) =>
  o.cor ? o.sched.find((c) => overlaps(c, day, start, end)) ?? null : null;

/** Free = has a COR on file and no class overlapping the window. */
export const isFree = (o: Officer, day: number, start: number, end: number) =>
  !!o.cor && !o.sched.some((c) => overlaps(c, day, start, end));

/** Sort order for the deployment board: free, then busy, then unknown. */
export const rank = (o: Officer, day: number, start: number, end: number) =>
  isFree(o, day, start, end) ? 0 : o.cor ? 1 : 2;
