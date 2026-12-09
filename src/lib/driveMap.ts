import type { DriveItem } from "./types";

/** The fields we ask Google for on every file. */
export interface GoogleFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
}

export const FOLDER_MIME = "application/vnd.google-apps.folder";

const GOOGLE_APPS: Record<string, string> = {
  "application/vnd.google-apps.document": "DOC",
  "application/vnd.google-apps.spreadsheet": "SHEET",
  "application/vnd.google-apps.presentation": "SLIDES",
  "application/vnd.google-apps.form": "FORM",
  "application/vnd.google-apps.drawing": "DRAW",
};

const TINTS: Record<string, [string, string]> = {
  PNG: ["#E4F8EC", "#01604A"], JPG: ["#BFE8A6", "#2D5A12"], JPEG: ["#BFE8A6", "#2D5A12"], GIF: ["#BFE3D8", "#01604A"],
  WEBP: ["#BFE3D8", "#01604A"], SVG: ["#E4F8EC", "#01604A"], PSD: ["#D3F1DF", "#01604A"], AI: ["#EAEECB", "#4A5200"],
  PDF: ["#E6EAE5", "#1A211D"], DOC: ["#CBE6DE", "#014A3A"], DOCX: ["#CBE6DE", "#014A3A"], SHEET: ["#C9E8B2", "#2D5A12"],
  XLSX: ["#C9E8B2", "#2D5A12"], SLIDES: ["#EAEECB", "#4A5200"], PPTX: ["#EAEECB", "#4A5200"], MP4: ["#DDE2DC", "#1A211D"],
};

export const sizeText = (b: number) =>
  b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1073741824).toFixed(1)} GB`;

const dateText = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";

/** Turn a Google file record into the item the Resources screen shows. */
export function toItem(f: GoogleFile, parent: string): DriveItem {
  if (f.mimeType === FOLDER_MIME) return { id: f.id, parent, type: "folder", name: f.name, date: dateText(f.modifiedTime) };
  const ext = (GOOGLE_APPS[f.mimeType] ?? (f.name.includes(".") ? f.name.split(".").pop()! : "FILE")).toUpperCase().slice(0, 6);
  const [tint, ink] = TINTS[ext] ?? ["#E6EAE5", "#1A211D"];
  return {
    id: f.id, parent, type: "file", name: f.name, ext, tint, ink, date: dateText(f.modifiedTime),
    size: f.size ? sizeText(Number(f.size)) : "Google file",
    // Drive thumbnails come back small; ask for a larger one.
    img: f.thumbnailLink ? f.thumbnailLink.replace(/=s\d+$/, "=s640") : null,
    link: f.webViewLink,
  };
}

/** Folder and file ids are letters, digits, "-" and "_". Anything else must never reach a Drive query. */
export const isDriveId = (s: unknown): s is string => typeof s === "string" && /^[A-Za-z0-9_-]{10,80}$/.test(s);
