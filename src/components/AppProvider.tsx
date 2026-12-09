"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { ClassMeeting, Deployment, DriveItem, Officer, Role, Txn } from "@/lib/types";
import { SEED_ITEMS, SEED_OFFICERS, SEED_TXNS } from "@/lib/seed";

/**
 * Prototype data layer: everything lives in memory and resets on refresh.
 * When the database is added, these actions become calls to the server and
 * the components do not need to change.
 */
interface AppState {
  role: Role;
  setRole: (r: Role) => void;
  toast: (msg: string) => void;
  toastMsg: string | null;

  items: DriveItem[];
  addFiles: (files: File[], parent: string | null) => void;
  addFolder: (name: string, parent: string | null) => void;
  renameItem: (id: string, name: string) => void;
  deleteItem: (id: string) => void;

  officers: Officer[];
  saveSchedule: (officerId: number, file: string, classes: ClassMeeting[]) => void;

  txns: Txn[];
  addTxn: (t: Txn) => void;

  roster: Deployment[];
  toggleDeploy: (d: Deployment) => boolean;
  removeDeploy: (index: number) => void;
}

const Ctx = createContext<AppState | null>(null);
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
};

const sizeText = (b: number) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`);

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("admin");
  const [items, setItems] = useState<DriveItem[]>(SEED_ITEMS);
  const [officers, setOfficers] = useState<Officer[]>(SEED_OFFICERS);
  const [txns, setTxns] = useState<Txn[]>(SEED_TXNS);
  const [roster, setRoster] = useState<Deployment[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const nextId = useRef(100);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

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

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const addFiles = (files: File[], parent: string | null) =>
    setItems((cur) => [
      ...cur,
      ...files.map<DriveItem>((f) => ({
        id: String(++nextId.current), parent, type: "file", name: f.name,
        ext: (f.name.includes(".") ? f.name.split(".").pop()! : "FILE").toUpperCase().slice(0, 5),
        size: sizeText(f.size), tint: "#E6EAE5", ink: "#1A211D",
        img: f.type.startsWith("image/") ? URL.createObjectURL(f) : null, date: "Dec 2026",
      })),
    ]);

  const addFolder = (name: string, parent: string | null) =>
    setItems((cur) => [...cur, { id: String(++nextId.current), parent, type: "folder", name, date: "Dec 2026" }]);

  const renameItem = (id: string, name: string) =>
    setItems((cur) => cur.map((i) => (i.id === id ? { ...i, name } : i)));

  const deleteItem = (id: string) =>
    setItems((cur) => {
      const gone = new Set([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const i of cur) if (i.parent !== null && gone.has(i.parent) && !gone.has(i.id)) { gone.add(i.id); grew = true; }
      }
      return cur.filter((i) => !gone.has(i.id));
    });

  const saveSchedule = (officerId: number, file: string, classes: ClassMeeting[]) =>
    setOfficers((cur) =>
      cur.map((o) => (o.id === officerId ? { ...o, cor: file, sched: classes.filter((c) => c.c.trim()).map((c) => ({ ...c })) } : o)),
    );

  const addTxn = (t: Txn) => setTxns((cur) => [...cur, t]);

  /** Returns true when the officer is now deployed, false when they were removed. */
  const toggleDeploy = (d: Deployment) => {
    const exists = roster.some((r) => r.oid === d.oid && r.w === d.w && r.ev === d.ev);
    setRoster((cur) => (exists ? cur.filter((r) => !(r.oid === d.oid && r.w === d.w && r.ev === d.ev)) : [...cur, d]));
    return !exists;
  };
  const removeDeploy = (index: number) => setRoster((cur) => cur.filter((_, i) => i !== index));

  return (
    <Ctx.Provider value={{
      role, setRole, toast, toastMsg, items, addFiles, addFolder, renameItem, deleteItem,
      officers, saveSchedule, txns, addTxn, roster, toggleDeploy, removeDeploy,
    }}>
      {children}
    </Ctx.Provider>
  );
}
