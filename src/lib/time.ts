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
