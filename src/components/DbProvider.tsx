"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { windowLabel } from "@/lib/time";
import type { AccountId, ClassMeeting, Deployment, Officer, SessionUser, Txn } from "@/lib/types";
import { Ctx, type NewOfficer, type OfficerDetails } from "./context";
import { useSampleFiles } from "./useSampleFiles";
import { useToast } from "./useToast";

interface OfficerRow { id: number; name: string; role_title: string; program: string; section: string; cor_file: string | null }
interface MeetingRow { officer_id: number; day: number; start_min: number; end_min: number; subject: string }
interface DeployRow { id: number; event_name: string; day: number; start_hour: number; end_hour: number; officer_id: number }
interface TxnRow { entry_date: string; description: string; type: Txn["type"]; account: AccountId | null; from_account: AccountId | null; to_account: AccountId | null; amount: number | string }

const pad = (n: number) => String(n).padStart(2, "0");
/** "Dec 6, 2026" (what the screens use) to "2026-12-06" (what the database stores). */
const toIso = (display: string) => { const d = new Date(display); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
/** "2026-12-06" to "Dec 6, 2026", read as a local date so it never shifts a day. */
const toDisplay = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };

/** Live data layer: reads and writes Supabase as the signed-in person. Row-level security decides what comes back. */
export function DbProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  const sb = supabaseBrowser();
  const { role } = user;
  const files = useSampleFiles();
  const { toast, toastMsg } = useToast();
  const [ready, setReady] = useState(false);
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [roster, setRoster] = useState<Deployment[]>([]);

  const load = useCallback(async () => {
    if (role === "admin") {
      const [o, c, d] = await Promise.all([
        sb.from("officers").select("id,name,role_title,program,section,cor_file").order("name"),
        sb.from("class_meetings").select("officer_id,day,start_min,end_min,subject"),
        sb.from("deployments").select("id,event_name,day,start_hour,end_hour,officer_id").order("id"),
      ]);
      const err = o.error ?? c.error ?? d.error;
      if (err) { toast(`Could not load data: ${err.message}`); return; }
      const list: Officer[] = (o.data as OfficerRow[]).map((r) => ({
        id: r.id, name: r.name, role: r.role_title, program: r.program, section: r.section, cor: r.cor_file,
        sched: (c.data as MeetingRow[]).filter((m) => m.officer_id === r.id).map((m) => ({ d: m.day, s: m.start_min, e: m.end_min, c: m.subject })),
      }));
      setOfficers(list);
      setRoster((d.data as DeployRow[]).flatMap((r) => {
        const off = list.find((x) => x.id === r.officer_id);
        return off ? [{ id: r.id, oid: r.officer_id, name: off.name, w: windowLabel(r.day, r.start_hour, r.end_hour), ev: r.event_name, day: r.day, st: r.start_hour, en: r.end_hour }] : [];
      }));
    }
    if (role === "finance" || role === "admin") {
      const t = await sb.from("txns").select("entry_date,description,type,account,from_account,to_account,amount").order("entry_date").order("id");
      if (t.error) { toast(`Could not load data: ${t.error.message}`); return; }
      setTxns((t.data as TxnRow[]).map((r) => ({
        date: toDisplay(r.entry_date), desc: r.description, type: r.type, amt: Number(r.amount),
        ...(r.type === "transfer" ? { from: r.from_account!, to: r.to_account! } : { acct: r.account! }),
      })));
    }
  }, [sb, role, toast]);

  useEffect(() => {
    let live = true;
    // Loads from the database once on mount; state is set after the requests return.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().finally(() => live && setReady(true));
    return () => { live = false; };
  }, [load]);

  const addOfficer = async (o: NewOfficer) => {
    const { data, error } = await sb.from("officers").insert({ name: o.name, role_title: o.role, program: o.program, section: o.section }).select("id").single();
    if (error) return error.message;
    setOfficers((cur) => [...cur, { id: data.id, name: o.name, role: o.role, program: o.program, section: o.section, cor: null, sched: [] }].sort((a, b) => a.name.localeCompare(b.name)));
    return null;
  };

  const saveSchedule = async (officerId: number, label: string, classes: ClassMeeting[], details?: OfficerDetails) => {
    const clean = classes.filter((c) => c.c.trim()).map((c) => ({ ...c }));
    const { error } = await sb.rpc("replace_schedule", { p_officer: officerId, p_cor: label, p_classes: clean, p_details: details ?? null });
    if (error) return error.message;
    setOfficers((cur) => cur.map((o) => (o.id === officerId ? { ...o, ...details, cor: label, sched: clean } : o)));
    return null;
  };

  const importOfficer = async (o: NewOfficer, label: string, classes: ClassMeeting[]) => {
    const { data, error } = await sb.from("officers").insert({ name: o.name, role_title: o.role, program: o.program, section: o.section }).select("id").single();
    if (error) return error.message;
    const clean = classes.filter((c) => c.c.trim()).map((c) => ({ ...c }));
    const res = await sb.rpc("replace_schedule", { p_officer: data.id, p_cor: label, p_classes: clean, p_details: null });
    if (res.error) {
      await sb.from("officers").delete().eq("id", data.id); // do not leave an officer with no schedule behind
      return res.error.message;
    }
    setOfficers((cur) => [...cur, { id: data.id, name: o.name, role: o.role, program: o.program, section: o.section, cor: label, sched: clean }].sort((a, b) => a.name.localeCompare(b.name)));
    return null;
  };

  const updateOfficer = async (id: number, o: NewOfficer) => {
    const { error } = await sb.from("officers").update({ name: o.name, role_title: o.role, program: o.program, section: o.section }).eq("id", id);
    if (error) return error.message;
    setOfficers((cur) => cur.map((x) => (x.id === id ? { ...x, ...o } : x)).sort((a, b) => a.name.localeCompare(b.name)));
    setRoster((cur) => cur.map((r) => (r.oid === id ? { ...r, name: o.name } : r)));
    return null;
  };
  const deleteOfficer = async (id: number) => {
    const { error } = await sb.from("officers").delete().eq("id", id);
    if (error) return error.message;
    setOfficers((cur) => cur.filter((o) => o.id !== id));
    setRoster((cur) => cur.filter((r) => r.oid !== id));
    return null;
  };

  const addTxn = async (t: Txn) => {
    const { error } = await sb.from("txns").insert({
      entry_date: toIso(t.date), description: t.desc, type: t.type, amount: t.amt,
      account: t.type === "transfer" ? null : t.acct, from_account: t.type === "transfer" ? t.from : null, to_account: t.type === "transfer" ? t.to : null,
    });
    if (error) return error.message;
    setTxns((cur) => [...cur, t]);
    return null;
  };

  const toggleDeploy = (d: Deployment) => {
    const same = (r: Deployment) => r.oid === d.oid && r.w === d.w && r.ev === d.ev;
    const existing = roster.find(same);
    if (existing) {
      setRoster((cur) => cur.filter((r) => !same(r)));
      if (existing.id) void dropDeployment(existing.id);
      return false;
    }
    setRoster((cur) => [...cur, d]);
    void (async () => {
      const { data, error } = await sb.from("deployments")
        .insert({ event_name: d.ev, day: d.day, start_hour: d.st, end_hour: d.en, officer_id: d.oid }).select("id").single();
      if (error) { toast(error.message); load(); return; }
      setRoster((cur) => cur.map((r) => (same(r) && !r.id ? { ...r, id: data.id } : r)));
    })();
    return true;
  };

  /** Removes the saved row. If that fails, the screen reloads so it shows what is really stored. */
  const dropDeployment = async (id: number) => {
    const { error } = await sb.from("deployments").delete().eq("id", id);
    if (error) { toast(error.message); load(); }
  };

  const removeDeploy = (index: number) => {
    const r = roster[index];
    if (!r) return;
    setRoster((cur) => cur.filter((_, i) => i !== index));
    if (r.id) void dropDeployment(r.id);
  };

  const signOut = async () => {
    await sb.auth.signOut();
    // Full page load on purpose, so the server sees the changed session cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  };

  return (
    <Ctx.Provider value={{
      mode: "live", ready, user: { name: user.name, email: user.email }, role, setRole: () => {}, signOut, toast, toastMsg,
      ...files, officers, addOfficer, importOfficer, updateOfficer, deleteOfficer, saveSchedule, txns, addTxn, roster, toggleDeploy, removeDeploy,
    }}>
      {children}
    </Ctx.Provider>
  );
}
