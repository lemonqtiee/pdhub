"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ClassMeeting, Deployment, Officer, Role, Txn } from "@/lib/types";
import { SEED_OFFICERS, SEED_TXNS } from "@/lib/seed";
import { Ctx, type NewOfficer, type OfficerDetails } from "./context";
import { useSampleFiles } from "./useSampleFiles";
import { useToast } from "./useToast";

/**
 * Prototype data layer: everything lives in memory and resets on refresh.
 * Used when Supabase is not configured.
 */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("admin");
  const [officers, setOfficers] = useState<Officer[]>(SEED_OFFICERS);
  const [txns, setTxns] = useState<Txn[]>(SEED_TXNS);
  const [roster, setRoster] = useState<Deployment[]>([]);
  const files = useSampleFiles();
  const { toast, toastMsg } = useToast();
  const nextOfficer = useRef(100);

  // Remember the previewed role between visits (prototype only).
  useEffect(() => {
    try {
      const saved = localStorage.getItem("pd-role");
      // Runs once after hydration so server and client first render match.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "admin" || saved === "officer" || saved === "finance") setRoleState(saved);
    } catch {}
  }, []);
  const setRole = useCallback((r: Role) => {
    setRoleState(r);
    try { localStorage.setItem("pd-role", r); } catch {}
  }, []);

  const addOfficer = async (o: NewOfficer) => {
    setOfficers((cur) => [...cur, { id: ++nextOfficer.current, name: o.name, role: o.role, program: o.program, section: o.section, cor: null, sched: [] }]);
    return null;
  };
  const importOfficer = async (o: NewOfficer, label: string, classes: ClassMeeting[]) => {
    const clean = classes.filter((c) => c.c.trim()).map((c) => ({ ...c }));
    setOfficers((cur) => [...cur, { id: ++nextOfficer.current, name: o.name, role: o.role, program: o.program, section: o.section, cor: label, sched: clean }]);
    return null;
  };
  const updateOfficer = async (id: number, o: NewOfficer) => {
    setOfficers((cur) => cur.map((x) => (x.id === id ? { ...x, ...o } : x)));
    setRoster((cur) => cur.map((r) => (r.oid === id ? { ...r, name: o.name } : r)));
    return null;
  };
  const deleteOfficer = async (id: number) => {
    setOfficers((cur) => cur.filter((o) => o.id !== id));
    setRoster((cur) => cur.filter((r) => r.oid !== id));
    return null;
  };
  const saveSchedule = async (officerId: number, label: string, classes: ClassMeeting[], details?: OfficerDetails) => {
    setOfficers((cur) => cur.map((o) => (o.id === officerId ? { ...o, ...details, cor: label, sched: classes.filter((c) => c.c.trim()).map((c) => ({ ...c })) } : o)));
    return null;
  };
  const addTxn = async (t: Txn) => { setTxns((cur) => [...cur, t]); return null; };

  const toggleDeploy = (d: Deployment) => {
    const same = (r: Deployment) => r.oid === d.oid && r.w === d.w && r.ev === d.ev;
    const exists = roster.some(same);
    setRoster((cur) => (exists ? cur.filter((r) => !same(r)) : [...cur, d]));
    return !exists;
  };
  const removeDeploy = (index: number) => setRoster((cur) => cur.filter((_, i) => i !== index));

  return (
    <Ctx.Provider value={{
      mode: "demo", ready: true, user: null, role, setRole, signOut: async () => {}, toast, toastMsg,
      ...files, officers, addOfficer, importOfficer, updateOfficer, deleteOfficer, saveSchedule, txns, addTxn, roster, toggleDeploy, removeDeploy,
    }}>
      {children}
    </Ctx.Provider>
  );
}
