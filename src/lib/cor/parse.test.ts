import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCor, parseSchedule, sameName, tidyName, tidyProgram, type TextItem } from "./parse.ts";

// A sanitized copy of a real COR layout: invented student, no faculty or payment details.
const fixture: TextItem[] = JSON.parse(readFileSync(new URL("./fixture.json", import.meta.url), "utf8"));
const H = (h: number, m = 0) => h * 60 + m;

test("reads the student, program, section and term", () => {
  const r = parseCor(fixture)!;
  assert.equal(r.student.name, "Student Test Sample");
  assert.equal(r.student.printedName, "SAMPLE, STUDENT TEST");
  assert.equal(r.student.program, "BS Information Technology, 3rd year");
  assert.equal(r.student.section, "WMA-3A");
  assert.equal(r.student.term, "2026-2027 2nd semester");
  assert.deepEqual(r.warnings, []);
});

test("reads every meeting, including half-hour classes and double days", () => {
  const r = parseCor(fixture)!;
  assert.equal(r.classes.length, 10); // 8 subjects; the two TTh subjects count twice
  const cc5 = r.classes.filter((c) => c.c === "CC5");
  assert.deepEqual(cc5.map((c) => [c.d, c.s, c.e]), [[1, H(14, 30), H(16)], [3, H(14, 30), H(16)]]);
  const cp1 = r.classes.filter((c) => c.c === "CP 1");
  assert.deepEqual(cp1.map((c) => [c.d, c.s, c.e]), [[1, H(13), H(14, 30)], [3, H(13), H(14, 30)]]);
});

test("keeps the subject code, title, section and room", () => {
  const lab = parseCor(fixture)!.classes.find((c) => c.c === "WMA 1 LAB")!;
  assert.equal(lab.title, "DIGITAL IMAGING AND ANNIMATION");
  assert.equal(lab.section, "WMA-3A");
  assert.equal(lab.room, "C414");
  assert.deepEqual([lab.d, lab.s, lab.e], [1, H(9), H(12)]);
});

test("returns null for a PDF that is not a COR", () => {
  assert.equal(parseCor([{ str: "Invoice", x: 10, y: 10, w: 30 }]), null);
});

test("warns when the subjects table is missing", () => {
  const r = parseCor([{ str: "C E R T I F I C A T E   O F   R E G I S T R A T I O N", x: 10, y: 800, w: 100 }])!;
  assert.ok(r.warnings.some((w) => /subjects table/i.test(w)));
});

test("schedule text: days, noon and midnight edges, rooms", () => {
  assert.deepEqual(parseSchedule("MWF 08:00 AM - 09:00 AM/R1").meetings.map((m) => m.d), [0, 2, 4]);
  assert.deepEqual(parseSchedule("TTh 02:30 PM - 04:00 PM/R222").meetings.map((m) => [m.d, m.s, m.e, m.room]), [[1, 870, 960, "R222"], [3, 870, 960, "R222"]]);
  const noon = parseSchedule("S 12:00 PM - 01:30 PM").meetings[0];
  assert.deepEqual([noon.d, noon.s, noon.e], [5, 720, 810]);
  assert.equal(parseSchedule("Sa 07:30 AM - 10:30 AM").meetings[0].d, 5);
});

test("schedule text: two sets of days in one cell, and a Sunday is reported", () => {
  const two = parseSchedule("M 07:00 AM - 09:00 AM/C1 W 10:00 AM - 12:00 PM/C2");
  assert.deepEqual(two.meetings.map((m) => [m.d, m.s]), [[0, H(7)], [2, H(10)]]);
  assert.deepEqual(parseSchedule("Su 08:00 AM - 09:00 AM").unsupported, ["Sunday class"]);
  assert.equal(parseSchedule("TBA").meetings.length, 0);
});

test("names and programs are tidied", () => {
  assert.equal(tidyName("DELA CRUZ, MARCO ANTONIO"), "Marco Antonio Dela Cruz");
  assert.equal(tidyProgram("Bachelor of Science in Accountancy", "2nd Year"), "BS Accountancy, 2nd year");
});

test("name matching ignores order, case and middle names", () => {
  assert.equal(sameName("Marco Dela Cruz", "Marco Antonio Dela Cruz"), true);
  assert.equal(sameName("Ana Reyes", "REYES, ANA"), true);
  assert.equal(sameName("Ana Reyes", "Marco Dela Cruz"), false);
  assert.equal(sameName("", "Ana"), false);
});
