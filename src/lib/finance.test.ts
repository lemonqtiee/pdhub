import test from "node:test";
import assert from "node:assert/strict";
import { balance, buildTxn } from "./finance.ts";
import type { Txn } from "./types.ts";

const txns: Txn[] = [
  { date: "d", desc: "open", type: "in", acct: "bank", amt: 1000 },
  { date: "d", desc: "print", type: "out", acct: "bank", amt: 250 },
  { date: "d", desc: "move", type: "transfer", from: "bank", to: "cash", amt: 300 },
];
const f = { type: "out" as const, desc: "x", amount: "1", acct: "bank" as const, from: "bank" as const, to: "gcash" as const };

test("balance counts in, out and transfers", () => {
  assert.equal(balance(txns, "bank"), 450);
  assert.equal(balance(txns, "cash"), 300);
});
test("blocks overdrafts", () => {
  assert.ok("error" in buildTxn(txns, { ...f, amount: "451" }, "d"));
  assert.ok("txn" in buildTxn(txns, { ...f, amount: "450" }, "d"));
});
test("blocks same-account transfers", () => {
  assert.ok("error" in buildTxn(txns, { ...f, type: "transfer", from: "bank", to: "bank" }, "d"));
});
