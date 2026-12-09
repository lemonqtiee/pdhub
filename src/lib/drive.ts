// Server-only Google Drive access. Never import this from a client component.
import { FOLDER_MIME, isDriveId, toItem, type GoogleFile } from "./driveMap";
import { getSessionUser } from "./session";
import { authConfigured } from "./supabase/env";
import type { DriveItem } from "./types";

const API = "https://www.googleapis.com/drive/v3";
const FIELDS = "id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink";

export class DriveError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const env = () => ({
  id: process.env.GOOGLE_CLIENT_ID,
  secret: process.env.GOOGLE_CLIENT_SECRET,
  refresh: process.env.GOOGLE_REFRESH_TOKEN,
  root: process.env.GOOGLE_DRIVE_FOLDER_ID,
});

/**
 * Who may use Drive. With real logins (Supabase configured), any signed-in person may.
 * Without logins the app is a prototype: Drive works locally, and on the deployed site only when DRIVE_ENABLED=true.
 */
export async function driveAllowed(): Promise<boolean> {
  if (authConfigured()) return !!(await getSessionUser());
  return process.env.NODE_ENV !== "production" || process.env.DRIVE_ENABLED === "true";
}

/** Who may run the one-time Google sign-in that connects Drive: admins, or anyone locally in prototype mode. */
export async function canConnect(): Promise<boolean> {
  if (authConfigured()) return (await getSessionUser())?.role === "admin";
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_DRIVE_CONNECT === "true";
}

export const driveConfigured = () => {
  const e = env();
  return !!(e.id && e.secret && e.refresh && e.root);
};
export const rootId = () => env().root!;

let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const e = env();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: e.id!, client_secret: e.secret!, refresh_token: e.refresh!, grant_type: "refresh_token" }),
  });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new DriveError(502, `Google sign-in failed: ${j.error_description ?? j.error ?? r.status}`);
  cached = { token: j.access_token, expires: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return cached.token;
}

async function g<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(API + path, { ...init, headers: { authorization: `Bearer ${await accessToken()}`, ...init.headers } });
  if (r.status === 204) return null as T;
  const text = await r.text();
  if (!r.ok) {
    let msg = text;
    try { msg = JSON.parse(text).error?.message ?? text; } catch {}
    throw new DriveError(r.status, msg);
  }
  return JSON.parse(text) as T;
}

/** True when `id` is the managed folder or sits somewhere beneath it. Stops the app touching the rest of the account. */
export async function isInsideRoot(id: string): Promise<boolean> {
  const root = rootId();
  let cur = id;
  for (let depth = 0; depth < 20; depth++) {
    if (cur === root) return true;
    const f = await g<{ parents?: string[] }>(`/files/${cur}?fields=parents`);
    const p = f.parents?.[0];
    if (!p) return false;
    cur = p;
  }
  return false;
}

async function requireInside(id: unknown): Promise<string> {
  if (!isDriveId(id)) throw new DriveError(400, "Invalid id.");
  if (!(await isInsideRoot(id))) throw new DriveError(403, "That item is outside the organization folder.");
  return id;
}

export async function listChildren(parent: string | null): Promise<{ parent: string; items: DriveItem[] }> {
  const pid = await requireInside(parent ?? rootId());
  const items: DriveItem[] = [];
  let pageToken = "";
  do {
    const q = encodeURIComponent(`'${pid}' in parents and trashed=false`);
    const res = await g<{ files: GoogleFile[]; nextPageToken?: string }>(
      `/files?q=${q}&pageSize=200&orderBy=folder,name&fields=nextPageToken,files(${FIELDS})&supportsAllDrives=true&includeItemsFromAllDrives=true${pageToken ? `&pageToken=${pageToken}` : ""}`,
    );
    res.files.forEach((f) => items.push(toItem(f, pid)));
    pageToken = res.nextPageToken ?? "";
  } while (pageToken && items.length < 1000);
  return { parent: pid, items };
}

export async function folderName(id: string): Promise<string> {
  return (await g<{ name: string }>(`/files/${await requireInside(id)}?fields=name`)).name;
}

export async function createFolder(name: string, parent: string | null): Promise<DriveItem> {
  const pid = await requireInside(parent ?? rootId());
  const f = await g<GoogleFile>(`/files?fields=${FIELDS}&supportsAllDrives=true`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [pid] }),
  });
  return toItem(f, pid);
}

export async function renameFile(id: string, name: string): Promise<void> {
  await g(`/files/${await requireInside(id)}?supportsAllDrives=true`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }),
  });
}

/** Moves to the Drive trash, so a mistake can be undone from Drive for 30 days. */
export async function trashFile(id: string): Promise<void> {
  const safe = await requireInside(id);
  if (safe === rootId()) throw new DriveError(403, "The organization folder itself cannot be deleted.");
  await g(`/files/${safe}?supportsAllDrives=true`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ trashed: true }),
  });
}

/**
 * Starts a resumable upload and returns the address the browser sends the file to.
 * Files go straight from the browser to Google, because the site's own servers cap request size at a few MB.
 */
export async function startUpload(opts: { name: string; parent: string | null; mimeType: string; size: number; origin: string }): Promise<string> {
  const pid = await requireInside(opts.parent ?? rootId());
  const r = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id", {
    method: "POST",
    headers: {
      authorization: `Bearer ${await accessToken()}`,
      "content-type": "application/json; charset=UTF-8",
      "x-upload-content-type": opts.mimeType || "application/octet-stream",
      "x-upload-content-length": String(opts.size),
      origin: opts.origin,
    },
    body: JSON.stringify({ name: opts.name, parents: [pid] }),
  });
  const url = r.headers.get("location");
  if (!r.ok || !url) throw new DriveError(r.status || 502, `Could not start the upload: ${await r.text()}`);
  return url;
}
