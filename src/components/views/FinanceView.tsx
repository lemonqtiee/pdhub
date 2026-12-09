"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ACCOUNTS, balance, buildTxn, peso } from "@/lib/finance";
import type { AccountId, Txn, TxnType } from "@/lib/types";
import { useApp } from "../context";
import { Icon } from "../Icon";
import { Empty, Field, Seg } from "../ui";

const Big = ({ n }: { n: number }) => {
  const [a, b] = Math.abs(n).toFixed(2).split(".");
  return <>{n < 0 ? "−" : ""}₱{Number(a).toLocaleString("en-PH")}<small>.{b}</small></>;
};

const Pill = ({ id }: { id: AccountId }) => {
  const a = ACCOUNTS.find((x) => x.id === id)!;
  return <span className="pill" style={{ background: a.bg, color: a.fg }}>{a.name}</span>;
};

export function FinanceView() {
  const { role, txns, addTxn, toast } = useApp();
  // Admins can look at the books. Only the finance role records entries.
  const canRecord = role === "finance";
  const [filter, setFilter] = useState<AccountId | "all">("all");
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TxnType>("in");
  const [acct, setAcct] = useState<AccountId>("bank");
  const [from, setFrom] = useState<AccountId>("bank");
  const [to, setTo] = useState<AccountId>("gcash");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Finance numbers are shown to finance and admins. In the real system the database enforces this too.
  if (role !== "finance" && role !== "admin") {
    return (
      <div className="page enter">
        <header className="ph"><div><h2>Finance</h2><p>The organization’s money, kept apart from everything else.</p></div></header>
        <section className="card lock">
          <span className="ring"><Icon name="lock" size={26} stroke={1.8} /></span>
          <h3>Only the finance team can open this</h3>
          <p className="mut">Balances and transactions are visible to the finance team and admins.</p>
        </section>
      </div>
    );
  }

  const tin = txns.filter((t) => t.type === "in").reduce((a, t) => a + t.amt, 0);
  const tout = txns.filter((t) => t.type === "out").reduce((a, t) => a + t.amt, 0);
  const total = ACCOUNTS.reduce((n, a) => n + balance(txns, a.id), 0);

  const list = [...txns].reverse().filter((t) => filter === "all" || t.acct === filter || t.from === filter || t.to === filter);
  const groups: { k: string; rows: Txn[] }[] = [];
  list.forEach((t) => {
    const k = new Date(t.date).toLocaleString("en-US", { month: "long", year: "numeric" });
    let g = groups.find((x) => x.k === k);
    if (!g) groups.push((g = { k, rows: [] }));
    g.rows.push(t);
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = buildTxn(txns, { type, desc, amount, acct, from, to }, new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
    if ("error" in r) { setErr(r.error); return; }
    setBusy(true);
    const failed = await addTxn(r.txn);
    setBusy(false);
    if (failed) { setErr(failed); return; }
    toast(type === "transfer" ? "Transfer recorded" : type === "in" ? "Money in recorded" : "Money out recorded");
    setDesc(""); setAmount(""); setErr(""); setOpen(false);
  };

  const select = (id: string, value: AccountId, set: (a: AccountId) => void) => (
    <select id={id} className="inp" value={value} onChange={(e) => set(e.target.value as AccountId)}>
      {ACCOUNTS.map((a) => <option key={a.id} value={a.id}>{a.name} ({peso(balance(txns, a.id))})</option>)}
    </select>
  );

  return (
    <div className="page enter">
      <header className="ph">
        <div><h2>Finance</h2><p>Where the organization’s money is kept: cash, bank and GCash.</p></div>
        <div className="tools">{canRecord ? <button className="btn pri" onClick={() => { setErr(""); setOpen(true); }}><Icon name="plus" size={18} stroke={2} />Record entry</button> : <span className="tag">View only</span>}</div>
      </header>

      <section className="card">
        <div className="total">
          <div>
            <div className="fnt" style={{ fontWeight: 600, color: "var(--ink2)", marginBottom: 8 }}>Total funds</div>
            <div className="amt"><Big n={total} /></div>
            <div className="split" role="img" aria-label="Share of funds by account">
              {ACCOUNTS.map((a) => <span key={a.id} style={{ flex: Math.max(balance(txns, a.id), 1), background: a.bg }} />)}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", fontSize: 13, color: "var(--ink2)" }}>
              {ACCOUNTS.map((a) => (
                <span key={a.id}><i className="dot" style={{ display: "inline-block", background: a.bg, marginRight: 7 }} />{a.name} {total ? Math.round((balance(txns, a.id) / total) * 100) : 0}%</span>
              ))}
            </div>
          </div>
          <div className="flows">
            <div><span className="mut">Money in</span><b style={{ color: "var(--g2)" }}>{peso(tin)}</b></div>
            <div><span className="mut">Money out</span><b style={{ color: "var(--amb)" }}>{peso(tout)}</b></div>
            <p className="fnt">Moves between your own accounts are not counted as money in or out.</p>
          </div>
        </div>
      </section>

      <div className="accts">
        {ACCOUNTS.map((a) => (
          <button key={a.id} className="acct" aria-pressed={filter === a.id} onClick={() => setFilter(filter === a.id ? "all" : a.id)}>
            <span className="t"><span className="sw" style={{ background: a.bg, color: a.fg }}><Icon name={a.id} size={18} /></span>{a.name}</span>
            <span className="v"><Big n={balance(txns, a.id)} /></span>
          </button>
        ))}
      </div>

      <section className="card">
        <div className="ch">
          <h3>Ledger</h3>
          <Seg label="Filter by account" value={filter} onChange={setFilter}
            items={[{ id: "all", label: "All accounts" }, ...ACCOUNTS.map((a) => ({ id: a.id, label: a.name }))]} />
        </div>
        <div className="scroll"><div style={{ minWidth: 520 }}>
          {groups.length === 0 && <Empty title="No entries yet">{canRecord ? "Record the first one with the button above." : "The finance team has not recorded any entries."}</Empty>}
          {groups.map((g) => {
            const net = g.rows.reduce((n, t) => (t.type === "in" ? n + t.amt : t.type === "out" ? n - t.amt : n), 0);
            return (
              <div key={g.k}>
                <div className="mh"><b>{g.k}</b><span>Net {net < 0 ? "−" : "+"}{peso(Math.abs(net))}</span></div>
                {g.rows.map((t, i) => (
                  <div className="led" key={i}>
                    <span className="fnt">{t.date.replace(/, \d{4}/, "")}</span>
                    <span>{t.desc}</span>
                    <span>
                      {t.type === "transfer" ? (
                        <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}><Pill id={t.from!} /><Icon name="arrow" size={14} stroke={2} /><Pill id={t.to!} /></span>
                      ) : <Pill id={t.acct!} />}
                    </span>
                    <span className="am" style={{ color: t.type === "in" ? "var(--g2)" : t.type === "out" ? "var(--amb)" : "var(--ink2)" }}>
                      {t.type === "in" ? "+" : t.type === "out" ? "−" : ""}{peso(t.amt)}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div></div>
      </section>

      {open && canRecord && (
        <div className="scrim right" onClick={() => setOpen(false)}>
          <form className="drawer" role="dialog" aria-modal="true" aria-labelledby="dt" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
            <div className="dh"><h3 id="dt">Record an entry</h3><button type="button" className="ib" aria-label="Close" onClick={() => setOpen(false)}><Icon name="x" size={18} stroke={2} /></button></div>
            <Seg<TxnType> label="Entry type" value={type} onChange={(v) => { setType(v); setErr(""); }}
              items={[{ id: "in", label: "Money in" }, { id: "out", label: "Money out" }, { id: "transfer", label: "Transfer" }]} />
            {type === "transfer" ? (
              <>
                <Field id="ff" label="Move from">{select("ff", from, setFrom)}</Field>
                <Field id="ft" label="Move to">{select("ft", to, setTo)}</Field>
              </>
            ) : (
              <Field id="fc" label={type === "in" ? "Received into" : "Paid from"}>{select("fc", acct, setAcct)}</Field>
            )}
            <Field id="fd" label="Description">
              <input id="fd" className="inp" autoFocus autoComplete="off" placeholder={type === "transfer" ? "Cash deposited to bank" : "Tarpaulin printing"} value={desc} onChange={(e) => setDesc(e.target.value)} />
            </Field>
            <Field id="fa" label="Amount in pesos">
              <input id="fa" className="inp" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            {err && <p role="alert" className="note warn" style={{ margin: 0 }}>{err}</p>}
            <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
              <button type="submit" className="btn pri" style={{ flex: 1 }} disabled={busy}>{type === "transfer" ? "Record transfer" : type === "in" ? "Add money in" : "Add money out"}</button>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
