export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
/** First hour of each slot shown on schedules: 7 AM to 7 PM. */
export const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
export const DAY_START = 7;
export const DAY_END = 19;

const h12 = (h: number) => (h % 12 === 0 ? 12 : h % 12);
/** 9 -> "9:00 AM" */
export const fmt = (h: number) => `${h12(h)}:00 ${h < 12 ? "AM" : "PM"}`;
/** 9 -> "9 AM" */
export const fs = (h: number) => `${h12(h)} ${h < 12 ? "AM" : "PM"}`;
/** 9 -> "9a" */
export const fa = (h: number) => `${h12(h)}${h < 12 ? "a" : "p"}`;

export const windowLabel = (day: number, st: number, en: number) =>
  `${DAYS[day]} ${fs(st)} to ${fs(en)}`;

/** Class times are stored as minutes after midnight, so 1:30 PM is 810. */
export const DAY_START_MIN = DAY_START * 60;
export const DAY_END_MIN = DAY_END * 60;
const mm = (m: number) => String(m % 60).padStart(2, "0");
/** 810 -> "1:30 PM" */
export const fmtMin = (m: number) => `${h12(Math.floor(m / 60))}:${mm(m)} ${m < 720 || m >= 1440 ? "AM" : "PM"}`;
/** 810 -> "1:30p", 840 -> "2p" */
export const faMin = (m: number) => `${h12(Math.floor(m / 60))}${m % 60 ? ":" + mm(m) : ""}${m < 720 || m >= 1440 ? "a" : "p"}`;
/** Whole-hour selector values for half-hour steps between two hours, e.g. 6 to 22. */
export const halfHours = (fromHour: number, toHour: number) => {
  const out: number[] = [];
  for (let m = fromHour * 60; m <= toHour * 60; m += 30) out.push(m);
  return out;
};
