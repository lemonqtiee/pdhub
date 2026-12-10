"use client";

import { createContext, useContext } from "react";
import type { ClassMeeting, Deployment, DriveItem, Officer, Role, Txn } from "@/lib/types";

/** Result of a save: an error message to show, or null when it worked. */
export type Saved = Promise<string | null>;

export interface NewOfficer { name: string; role: string; program: string; section: string }
/** Details read from a COR that may update an existing officer. */
export interface OfficerDetails { name?: string; program?: string; section?: string }

/**
 * Everything the screens read and change. Two implementations exist:
 * DemoProvider (sample data in memory, role switcher) and DbProvider (Supabase, real logins).
 */
export interface AppState {
  /** "demo" = prototype with sample data. "live" = real database and logins. */
  mode: "demo" | "live";
  /** False while the first load from the database is in progress. */
  ready: boolean;
  user: { name: string; email: string } | null;
  role: Role;
  /** Demo mode only. In live mode the role comes from the account. */
  setRole: (r: Role) => void;
  signOut: () => Promise<void>;
  toast: (msg: string) => void;
  toastMsg: string | null;

  /** Sample files, used only when Google Drive is not connected. */
  items: DriveItem[];
  addFiles: (files: File[], parent: string | null) => void;
  addFolder: (name: string, parent: string | null) => void;
  renameItem: (id: string, name: string) => void;
  deleteItem: (id: string) => void;

  officers: Officer[];
  addOfficer: (o: NewOfficer) => Saved;
  /** Creates an officer and saves their schedule in one go (used when adding someone from their COR). */
  importOfficer: (o: NewOfficer, label: string, classes: ClassMeeting[]) => Saved;
  /** Corrects an officer's name, position, program or section. */
  updateOfficer: (id: number, o: NewOfficer) => Saved;
  deleteOfficer: (id: number) => Saved;
  saveSchedule: (officerId: number, label: string, classes: ClassMeeting[], details?: OfficerDetails) => Saved;

  txns: Txn[];
  addTxn: (t: Txn) => Saved;

  roster: Deployment[];
  /** Returns true when the officer is now deployed, false when they were removed. */
  toggleDeploy: (d: Deployment) => boolean;
  removeDeploy: (index: number) => void;
}

export const Ctx = createContext<AppState | null>(null);

export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside a provider");
  return v;
};
