import type { ClassMeeting } from "../types";

/** One piece of text from the PDF with its position. y grows upward, as in PDF coordinates. */
export interface TextItem { str: string; x: number; y: number; w: number }

export interface CorStudent {
  /** As printed on the COR, e.g. "DELA CRUZ, MARCO ANTONIO". */
  printedName: string;
  /** Tidied for display, e.g. "Marco Antonio Dela Cruz". */
  name: string;
  /** e.g. "BS Information Technology, 3rd year". */
  program: string;
  /** e.g. "WMA-3A". */
  section: string;
  /** e.g. "2026-2027 2nd semester". */
  term: string;
}

export interface CorClass extends ClassMeeting {
  title: string;
  section: string;
  room: string;
}

export interface CorResult {
  student: CorStudent;
  classes: CorClass[];
  /** Things a person should look at before saving. */
  warnings: string[];
}

const DAY_TOKENS: Record<string, number> = { M: 0, T: 1, W: 2, Th: 3, F: 4, S: 5, Sa: 5 };
/** Days, then "07:00 AM - 09:00 AM", then an optional "/ROOM". Handles TTh, MWF, MW and so on. */
const SCHEDULE_RE = /((?:Th|Sa|Su|M|T|W|F|S)+)\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)(?:\s*\/\s*([^\s,]+))?/g;
const SECTION_RE = /^[A-Z0-9]{2,}-[A-Z0-9]+$/;
const LABELS = ["Student#", "College", "School Year", "Name", "Program", "Curriculum", "Gender", "Age", "Major", "Scholarship", "Yr.Level"];

const toMinutes = (h: string, m: string, ap: string) => (Number(h) % 12) * 60 + Number(m) + (ap === "PM" ? 720 : 0);

/** Splits "AM/C414"-style text into class meetings, one per day. Unknown days are reported, not guessed. */
export function parseSchedule(text: string): { meetings: { d: number; s: number; e: number; room: string }[]; unsupported: string[] } {
  const meetings: { d: number; s: number; e: number; room: string }[] = [];
  const unsupported: string[] = [];
  for (const m of text.matchAll(SCHEDULE_RE)) {
    const s = toMinutes(m[2], m[3], m[4]);
    const e = toMinutes(m[5], m[6], m[7]);
    if (e <= s) { unsupported.push(`${m[0]} (ends before it starts)`); continue; }
    for (const tok of m[1].match(/Th|Sa|Su|M|T|W|F|S/g) ?? []) {
      if (tok === "Su") { unsupported.push("Sunday class"); continue; }
      meetings.push({ d: DAY_TOKENS[tok], s, e, room: m[8] ?? "" });
    }
  }
  return { meetings, unsupported };
}

/** Groups items into lines from top to bottom, each sorted left to right. */
function toRows(items: TextItem[]): TextItem[][] {
  const sorted = [...items].filter((i) => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: TextItem[][] = [];
  let rowY = Infinity;
  for (const it of sorted) {
    if (!rows.length || Math.abs(it.y - rowY) > 2.5) { rows.push([it]); rowY = it.y; }
    else rows[rows.length - 1].push(it);
  }
  return rows.map((r) => r.sort((a, b) => a.x - b.x));
}

const rowText = (r: TextItem[]) => r.map((i) => i.str.trim()).join(" ").replace(/\s+/g, " ");

/** "Name: A  Program: B" -> { Name: "A", Program: "B" } */
function fields(text: string): Record<string, string> {
  const re = new RegExp(`(${LABELS.map((l) => l.replace(/[.#]/g, "\\$&")).join("|")}):\\s*`, "g");
  const marks = [...text.matchAll(re)];
  const out: Record<string, string> = {};
  marks.forEach((m, i) => {
    out[m[1]] = text.slice(m.index! + m[0].length, marks[i + 1]?.index ?? text.length).trim();
  });
  return out;
}

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s'-])([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase());

/** "DELA CRUZ, MARCO ANTONIO" -> "Marco Antonio Dela Cruz" */
export function tidyName(printed: string): string {
  const [last, ...rest] = printed.split(",");
  const first = rest.join(",").trim();
  return titleCase(first ? `${first} ${last.trim()}` : last.trim()).replace(/\s+/g, " ");
}

/** "Bachelor of Science in Information Technology" + "3rd Year" -> "BS Information Technology, 3rd year" */
export function tidyProgram(program: string, year: string): string {
  const short = program
    .replace(/^Bachelor of Science in\s+/i, "BS ")
    .replace(/^Bachelor of Arts in\s+/i, "BA ")
    .replace(/^Bachelor of\s+/i, "B ")
    .trim();
  return [short, year.trim().toLowerCase()].filter(Boolean).join(", ");
}

/** "2026-2027 2ND SEMESTER" -> "2026-2027 2nd semester" */
export function tidyTerm(sy: string): string {
  const flat = sy.replace(/\s+/g, " ").trim();
  // Keep "2026-2027 2ND SEMESTER" and drop anything that wrapped in after it.
  const m = flat.match(/^\d{4}-\d{4}\s+(?:\d+(?:ST|ND|RD|TH)\s+)?(?:SEMESTER|TERM|TRIMESTER|SUMMER|MIDYEAR)/i);
  return (m ? m[0] : flat).toLowerCase();
}

/** "3rd Year (CONTINUING)" -> "3rd Year" */
export const tidyYear = (y: string) => y.match(/\d+(?:st|nd|rd|th)\s+year/i)?.[0] ?? "";

/** Reads a Certificate of Registration from the positioned text of its PDF. Returns null when it does not look like one. */
export function parseCor(items: TextItem[]): CorResult | null {
  const rows = toRows(items);
  const all = rows.map(rowText).join(" ");
  // The title is often letter-spaced ("C E R T I F I C A T E"), so compare with all spacing removed.
  if (!all.replace(/\s+/g, "").toUpperCase().includes("CERTIFICATEOFREGISTRATION")) return null;

  const headerAt = rows.findIndex((r) => r.some((i) => i.str.trim() === "CODE") && r.some((i) => /SCHEDULE/i.test(i.str)));
  const warnings: string[] = [];

  // Student details sit above the table.
  const info: Record<string, string> = {};
  for (const r of rows.slice(0, headerAt < 0 ? rows.length : headerAt)) Object.assign(info, fields(rowText(r)));

  const classes: CorClass[] = [];
  if (headerAt < 0) {
    warnings.push("Could not find the subjects table on this COR.");
  } else {
    let last: { code: string; title: string; section: string } | null = null;
    for (const r of rows.slice(headerAt + 1)) {
      const first = r[0]?.str.trim() ?? "";
      if (/^(Note:|TOTAL)/i.test(first) || r.some((i) => /^TOTAL:?$/i.test(i.str.trim()))) break;

      const unitIdx = r.findIndex((i) => /^\d+\.\d$/.test(i.str.trim()));
      const rightText = rowText(unitIdx >= 0 ? r.slice(unitIdx) : r);
      const { meetings, unsupported } = parseSchedule(rightText);
      unsupported.forEach((u) => warnings.push(`${last?.code ?? "A subject"}: ${u} was skipped.`));

      let code: string = last?.code ?? "";
      let title: string = last?.title ?? "";
      let section: string = last?.section ?? "";
      if (unitIdx > 0) {
        // Subject row: code and title are the text before the units, split at the widest gap.
        const left = r.slice(0, unitIdx);
        let cut = 1, widest = -1;
        for (let k = 1; k < left.length; k++) {
          const gap = left[k].x - (left[k - 1].x + left[k - 1].w);
          if (gap > widest) { widest = gap; cut = k; }
        }
        code = left.length > 1 && widest > 8 ? rowText(left.slice(0, cut)) : rowText(left.slice(0, 1));
        title = left.length > 1 && widest > 8 ? rowText(left.slice(cut)) : rowText(left.slice(1));
        section = r.map((i) => i.str.trim()).find((s) => SECTION_RE.test(s)) ?? "";
        last = { code, title, section };
        if (!meetings.length) warnings.push(`${code}: no meeting time found (it may be listed as TBA).`);
      } else if (!meetings.length || !last) {
        continue; // a wrapped title, a "Regular Load" label or an empty line
      }
      for (const m of meetings) classes.push({ d: m.d, s: m.s, e: m.e, c: code, title, section, room: m.room });
    }
  }

  if (!classes.length) warnings.push("No class meetings were found on this COR.");

  // The officer's section is the one most of their classes belong to.
  const counts = new Map<string, number>();
  classes.forEach((c) => c.section && counts.set(c.section, (counts.get(c.section) ?? 0) + 1));
  const section = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

  const printedName = (info["Name"] ?? "").trim();
  if (!printedName) warnings.push("Could not read the student's name.");

  return {
    student: {
      printedName,
      name: printedName ? tidyName(printedName) : "",
      program: tidyProgram(info["Program"] ?? "", tidyYear(info["Yr.Level"] ?? "")),
      section,
      term: tidyTerm(info["School Year"] ?? ""),
    },
    classes,
    warnings,
  };
}

/** True when two names are probably the same person, ignoring order, case and middle names. */
export function sameName(a: string, b: string): boolean {
  const words = (s: string) => s.toLowerCase().replace(/[^a-zà-ÿ\s]/g, " ").split(/\s+/).filter(Boolean);
  const wa = words(a), wb = words(b);
  if (!wa.length || !wb.length) return false;
  const [short, long] = wa.length <= wb.length ? [wa, wb] : [wb, wa];
  return short.every((w) => long.includes(w));
}
