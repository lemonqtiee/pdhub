import type { ClassMeeting, DriveItem, Officer, Txn } from "./types";

const m = (rows: [number, number, number, string, string?][]): ClassMeeting[] =>
  rows.map(([d, s, e, c, room]) => ({ d, s: s * 60, e: e * 60, c, room: room ?? "" }));

/** Sample schedules standing in for what the COR reader will extract. */
export const SAMPLE_SCHEDULES: ClassMeeting[][] = [
  m([[0, 8, 10, "MATH 101", "SB 204"], [0, 13, 15, "PE 2", "Gym"], [2, 8, 10, "MATH 101", "SB 204"], [2, 10, 12, "ENG 102", "HB 112"], [4, 9, 12, "BIO 110 Lab", "Sci Lab 2"]]),
  m([[1, 9, 12, "CS 120"], [1, 14, 16, "FIL 101"], [3, 9, 12, "CS 120"], [3, 13, 15, "STAT 201"], [5, 8, 11, "NSTP"]]),
  m([[0, 10, 13, "ACCT 101"], [1, 13, 16, "ECON 102"], [3, 13, 16, "ECON 102"], [4, 7, 10, "LAW 100"], [2, 15, 18, "ACCT 101"]]),
  m([[0, 7, 9, "ART 110"], [0, 9, 12, "DSGN 130"], [2, 9, 12, "DSGN 130"], [3, 14, 17, "HIST 101"], [4, 13, 15, "PE 2"]]),
];

const off = (id: number, name: string, role: string, program: string, tpl: number, cor: string | null): Officer => ({
  id, name, role, program, section: "", cor, sched: cor ? SAMPLE_SCHEDULES[tpl].map((c) => ({ ...c })) : [],
});

export const SEED_OFFICERS: Officer[] = [
  off(1, "Ana Reyes", "President", "BS Biology, 3rd year", 0, "COR_Reyes_1stSem.pdf"),
  off(2, "Marco Dela Cruz", "Vice President", "BS Information Tech, 2nd year", 1, "COR_DelaCruz.pdf"),
  off(3, "Jia Santos", "Secretary", "BS Accountancy, 3rd year", 2, "COR_Santos.pdf"),
  off(4, "Paolo Garcia", "Auditor", "BS Business Admin, 4th year", 1, null),
  off(5, "Lea Mendoza", "Creatives Head", "BS Multimedia Arts, 2nd year", 3, "COR_Mendoza.pdf"),
  off(6, "Ken Villanueva", "Logistics Head", "BS Education, 3rd year", 1, "COR_Villanueva.pdf"),
  off(7, "Trisha Lim", "Treasurer", "BS Accountancy, 2nd year", 2, "COR_Lim.pdf"),
  off(8, "Dan Ocampo", "Events Head", "BS Civil Engineering, 4th year", 0, null),
];

const fd = (id: number, parent: number | null, name: string): DriveItem => ({ id: String(id), parent: parent === null ? null : String(parent), type: "folder", name, date: "Nov 2026" });
const fl = (id: number, parent: number, name: string, ext: string, size: string, tint: string, ink: string): DriveItem =>
  ({ id: String(id), parent: String(parent), type: "file", name, ext, size, tint, ink, img: null, date: "Nov 2026" });

export const SEED_ITEMS: DriveItem[] = [
  fd(1, null, "Logos"), fd(2, null, "Event Photos"), fd(3, null, "Pubmat Templates"), fd(4, null, "Brand & Fonts"),
  fd(5, 2, "Foundation Week 2026"), fd(6, 2, "General Assembly"),
  fl(10, 1, "Org logo (primary).png", "PNG", "1.2 MB", "#E4F8EC", "#01604A"),
  fl(11, 1, "Org logo (white).png", "PNG", "0.9 MB", "#17201B", "#FFFFFF"),
  fl(12, 5, "Group photo.jpg", "JPG", "4.8 MB", "#BFE8A6", "#2D5A12"),
  fl(13, 5, "Booth setup.jpg", "JPG", "3.1 MB", "#BFE3D8", "#01604A"),
  fl(14, 6, "Stage.jpg", "JPG", "3.6 MB", "#C9E4D2", "#01604A"),
  fl(15, 3, "Announcement template.psd", "PSD", "18 MB", "#E8E6DF", "#1A211D"),
  fl(16, 3, "Event poster template.psd", "PSD", "22 MB", "#D3F1DF", "#01604A"),
  fl(17, 3, "Facebook cover template.psd", "PSD", "9 MB", "#EAEECB", "#4A5200"),
  fl(18, 4, "Brand colors and fonts guide.pdf", "PDF", "1.6 MB", "#E6EAE5", "#1A211D"),
];

export const SEED_TXNS: Txn[] = [
  { date: "Aug 1, 2026", desc: "Opening balance", type: "in", acct: "bank", amt: 10000 },
  { date: "Aug 1, 2026", desc: "Opening balance", type: "in", acct: "cash", amt: 2000 },
  { date: "Aug 1, 2026", desc: "Opening balance", type: "in", acct: "gcash", amt: 1500 },
  { date: "Oct 3, 2026", desc: "Membership fees (1st sem)", type: "in", acct: "gcash", amt: 18000 },
  { date: "Oct 14, 2026", desc: "Student council allocation", type: "in", acct: "bank", amt: 15000 },
  { date: "Nov 9, 2026", desc: "Foundation Week supplies", type: "out", acct: "bank", amt: 6350 },
  { date: "Nov 21, 2026", desc: "Bake sale proceeds", type: "in", acct: "cash", amt: 4250 },
  { date: "Nov 28, 2026", desc: "Tarpaulin printing", type: "out", acct: "gcash", amt: 2800 },
  { date: "Dec 2, 2026", desc: "Pubmat printing", type: "out", acct: "cash", amt: 1200 },
];
