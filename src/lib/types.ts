export type Role = "admin" | "officer" | "finance";

export interface SessionUser { id: string; email: string; name: string; role: Role }
export type AccountId = "cash" | "bank" | "gcash";

/** A class meeting read from a COR. d = 0..5 (Mon..Sat). s and e are minutes after midnight (1:30 PM = 810). */
export interface ClassMeeting {
  d: number;
  s: number;
  e: number;
  c: string;
  /** Room, e.g. "ITB 305". Empty when unknown. */
  room?: string;
}

export interface Officer {
  id: number;
  name: string;
  role: string;
  program: string;
  /** Class section from the COR, e.g. "WMA-3A". */
  section: string;
  /** What the schedule was read from (the term on the COR, or the file name), or null when none is on file. */
  cor: string | null;
  sched: ClassMeeting[];
}

export interface DriveItem {
  id: string;
  parent: string | null;
  type: "folder" | "file";
  name: string;
  ext?: string;
  size?: string;
  tint?: string;
  ink?: string;
  img?: string | null;
  /** Opens the item in Google Drive (live mode only). */
  link?: string;
  date: string;
}

export type TxnType = "in" | "out" | "transfer";

export interface Txn {
  date: string;
  desc: string;
  type: TxnType;
  acct?: AccountId;
  from?: AccountId;
  to?: AccountId;
  amt: number;
}

export interface Deployment {
  /** Database id, present once saved. */
  id?: number;
  oid: number;
  name: string;
  /** Human label of the window, e.g. "Tue 9 AM to 11 AM". */
  w: string;
  ev: string;
  day: number;
  /** Start and end hour of the window. */
  st: number;
  en: number;
}
