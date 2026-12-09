import test from "node:test";
import assert from "node:assert/strict";
import { isFree, overlaps } from "./availability.ts";
import type { Officer } from "./types.ts";

const H = (h: number) => h * 60;
const o = (cor: string | null, sched: Officer["sched"]): Officer => ({
  id: 1, name: "A", role: "r", program: "p", section: "", cor, sched,
});

test("a class overlapping the window blocks the officer", () => {
  assert.equal(isFree(o("x", [{ d: 1, s: H(9), e: H(12), c: "CS" }]), 1, H(10), H(11)), false);
});
test("a class ending exactly when the window starts does not overlap", () => {
  assert.equal(overlaps({ d: 1, s: H(8), e: H(10), c: "CS" }, 1, H(10), H(12)), false);
});
test("a class on another day does not block", () => {
  assert.equal(isFree(o("x", [{ d: 0, s: H(9), e: H(12), c: "CS" }]), 1, H(9), H(11)), true);
});
test("no COR means availability unknown, never free", () => {
  assert.equal(isFree(o(null, []), 1, H(9), H(11)), false);
});
test("half-hour classes are respected", () => {
  const sched = [{ d: 1, s: 13 * 60, e: 14 * 60 + 30, c: "CP 1" }, { d: 1, s: 14 * 60 + 30, e: 16 * 60, c: "CC5" }];
  assert.equal(isFree(o("x", sched), 1, H(14), H(15)), false);   // inside both
  assert.equal(isFree(o("x", sched), 1, H(16), H(17)), true);    // after both
  assert.equal(isFree(o("x", [sched[0]]), 1, 14 * 60 + 30, H(15)), true); // starts exactly when the class ends
});
