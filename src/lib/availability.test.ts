import test from "node:test";
import assert from "node:assert/strict";
import { isFree, overlaps } from "./availability.ts";
import type { Officer } from "./types.ts";

const o = (cor: string | null, sched: Officer["sched"]): Officer => ({
  id: 1, name: "A", role: "r", program: "p", cor, sched,
});

test("a class overlapping the window blocks the officer", () => {
  assert.equal(isFree(o("x.pdf", [{ d: 1, s: 9, e: 12, c: "CS" }]), 1, 10, 11), false);
});
test("a class ending exactly when the window starts does not overlap", () => {
  assert.equal(overlaps({ d: 1, s: 8, e: 10, c: "CS" }, 1, 10, 12), false);
});
test("a class on another day does not block", () => {
  assert.equal(isFree(o("x.pdf", [{ d: 0, s: 9, e: 12, c: "CS" }]), 1, 9, 11), true);
});
test("no COR means availability unknown, never free", () => {
  assert.equal(isFree(o(null, []), 1, 9, 11), false);
});
