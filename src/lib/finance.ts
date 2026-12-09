import type { AccountId, Txn } from "./types";

export const ACCOUNTS: { id: AccountId; name: string; bg: string; fg: string }[] = [
  { id: "cash", name: "Cash on hand", bg: "#46524B", fg: "#fff" },
  { id: "bank", name: "Bank account", bg: "#01DA6F", fg: "#0E1511" },
  { id: "gcash", name: "GCash", bg: "#01604A", fg: "#fff" },
];

export const accountName = (id: AccountId) => ACCOUNTS.find((a) => a.id === id)!.name;

/** Balance = money in minus money out, plus and minus transfers. */
export const balance = (txns: Txn[], id: AccountId) =>
  txns.reduce((n, t) => {
    if (t.type === "in" && t.acct === id) return n + t.amt;
    if (t.type === "out" && t.acct === id) return n - t.amt;
    if (t.type === "transfer") return t.to === id ? n + t.amt : t.from === id ? n - t.amt : n;
    return n;
  }, 0);

export const peso = (n: number) =>
  "₱" + n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export interface EntryInput {
  type: Txn["type"];
  desc: string;
  amount: string;
  acct: AccountId;
  from: AccountId;
  to: AccountId;
}

/** Returns an error message, or the transaction to record. */
export function buildTxn(txns: Txn[], f: EntryInput, date: string): { error: string } | { txn: Txn } {
  const amt = parseFloat(f.amount);
  if (!f.desc.trim()) return { error: "Add a short description." };
  if (!(amt > 0)) return { error: "Enter an amount greater than zero." };
  if (f.type === "transfer") {
    if (f.from === f.to) return { error: "Choose two different accounts." };
    if (amt > balance(txns, f.from))
      return { error: `Not enough in ${accountName(f.from)} (${peso(balance(txns, f.from))}).` };
    return { txn: { date, desc: f.desc.trim(), type: "transfer", from: f.from, to: f.to, amt } };
  }
  if (f.type === "out" && amt > balance(txns, f.acct))
    return { error: `Not enough in ${accountName(f.acct)} (${peso(balance(txns, f.acct))}).` };
  return { txn: { date, desc: f.desc.trim(), type: f.type, acct: f.acct, amt } };
}
