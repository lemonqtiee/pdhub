import assert from "node:assert/strict";
import { test } from "node:test";
import { colorSlot, freeGaps, subjectKey, subjectOrder, weekSummary } from "./schedule.ts";

const cls = (d: number, s: number, e: number, c = "X") => ({ d, s, e, c });

test("lecture and lab of one subject share a key", () => {
  assert.equal(subjectKey("WMA 1 LEC"), "WMA 1");
  assert.equal(subjectKey("wma 1 lab"), "WMA 1");
  assert.equal(subjectKey("CP 1"), "CP 1");
});

test("colour slot is stable and in range", () => {
  assert.equal(colorSlot("CP 1", 7), colorSlot("CP 1", 7));
  assert.ok(colorSlot("ANYTHING", 7) < 7);
});

test("subjects are listed once, in order of first class", () => {
  assert.deepEqual(subjectOrder([cls(1, 780, 840, "B LEC"), cls(0, 420, 480, "A"), cls(2, 420, 480, "B LAB")]), ["A", "B"]);
});

test("free gaps sit between classes and around them", () => {
  const gaps = freeGaps([cls(0, 540, 600), cls(0, 780, 840)]);
  assert.deepEqual(gaps, [{ s: 420, e: 540 }, { s: 600, e: 780 }, { s: 840, e: 1140 }]);
});

test("back-to-back classes leave no gap, and a free day is one gap", () => {
  assert.deepEqual(freeGaps([cls(0, 420, 600), cls(0, 600, 1140)]), []);
  assert.deepEqual(freeGaps([]), [{ s: 420, e: 1140 }]);
});

test("a gap shorter than the minimum is ignored", () => {
  assert.deepEqual(freeGaps([cls(0, 450, 600)], 45), [{ s: 600, e: 1140 }]);
});

test("week summary counts hours and finds the busiest day", () => {
  const s = weekSummary([cls(0, 420, 540), cls(0, 600, 660), cls(2, 420, 480)]);
  assert.equal(s.count, 3);
  assert.equal(s.hours, 4);
  assert.equal(s.days, 2);
  assert.equal(s.busiest, 0);
});
