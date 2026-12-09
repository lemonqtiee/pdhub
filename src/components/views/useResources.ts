"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { DriveItem } from "@/lib/types";
import { useApp } from "../AppProvider";

export type Mode = "loading" | "demo" | "drive";
export interface Crumb { id: string; name: string }
const NONE: DriveItem[] = [];

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `Request failed (${r.status})`);
  return j as T;
}

/**
 * One interface for the Resources screen, backed either by the sample data in memory
 * or by the real Google Drive folder, depending on what the server reports.
 */
export function useResources() {
  const app = useApp();
  const [mode, setMode] = useState<Mode>("loading");
  const [trail, setTrail] = useState<Crumb[]>([]);
  const [listing, setListing] = useState<{ key: string | null; items: DriveItem[] } | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const cwd = trail.length ? trail[trail.length - 1].id : null;

  useEffect(() => {
    let live = true;
    fetch("/api/drive/status").then((r) => r.json()).then((j) => live && setMode(j.live ? "drive" : "demo")).catch(() => live && setMode("demo"));
    return () => { live = false; };
  }, []);

  // Live mode: fetch the open folder whenever it changes or something was edited.
  useEffect(() => {
    if (mode !== "drive") return;
    let live = true;
    api<{ items: DriveItem[] }>(`/api/drive/files${cwd ? `?parent=${cwd}` : ""}`)
      .then((j) => { if (live) { setListing({ key: cwd, items: j.items }); setError(null); } })
      .catch((e: Error) => { if (live) { setListing({ key: cwd, items: [] }); setError(e.message); } });
    return () => { live = false; };
  }, [mode, cwd, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const loading = mode === "loading" || (mode === "drive" && (!listing || listing.key !== cwd));

  const all = mode === "demo" ? app.items : NONE;
  const byId = useMemo(() => new Map(all.map((i) => [i.id, i])), [all]);

  const pathOf = (i: DriveItem) => {
    const names: string[] = [];
    let id = i.parent;
    while (id) { const f = byId.get(id); if (!f) break; names.unshift(f.name); id = f.parent; }
    return "My Drive" + (names.length ? " / " + names.join(" / ") : "");
  };

  /** What the screen shows. Searching looks everywhere in sample mode, and inside the open folder in live mode. */
  const visible = (q: string): DriveItem[] => {
    const query = q.trim().toLowerCase();
    const base = mode === "demo" ? (query ? all : all.filter((i) => i.parent === cwd)) : listing?.key === cwd ? listing.items : [];
    const hit = query ? base.filter((i) => i.name.toLowerCase().includes(query)) : base;
    return [...hit].sort((a, b) => (a.type === b.type ? 0 : a.type === "folder" ? -1 : 1) || a.name.localeCompare(b.name));
  };

  /** Number of items inside a folder, when it is known without another request. */
  const countIn = (id: string): number | null => {
    if (mode !== "demo") return null;
    let n = 0;
    const walk = (p: string) => all.filter((i) => i.parent === p).forEach((i) => { n++; if (i.type === "folder") walk(i.id); });
    walk(id);
    return n;
  };
  const childCount = (id: string) => (mode === "demo" ? all.filter((i) => i.parent === id).length : null);

  const guarded = async (fn: () => Promise<void>) => {
    try { setError(null); await fn(); } catch (e) { setError((e as Error).message); }
  };

  const open = (i: DriveItem) => setTrail((t) => [...t, { id: i.id, name: i.name }]);
  const goRoot = () => setTrail([]);
  const goTo = (index: number) => setTrail((t) => t.slice(0, index + 1));

  const createFolder = (name: string) => guarded(async () => {
    if (mode === "demo") app.addFolder(name, cwd);
    else { await api("/api/drive/files", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, parent: cwd }) }); refresh(); }
    app.toast("Folder created");
  });

  const rename = (id: string, name: string) => guarded(async () => {
    if (mode === "demo") app.renameItem(id, name);
    else { await api(`/api/drive/files/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) }); refresh(); }
    setTrail((t) => t.map((c) => (c.id === id ? { ...c, name } : c)));
    app.toast("Renamed");
  });

  const remove = (id: string) => guarded(async () => {
    if (mode === "demo") app.deleteItem(id);
    else { await api(`/api/drive/files/${id}`, { method: "DELETE" }); refresh(); }
    app.toast(mode === "drive" ? "Moved to Drive trash" : "Deleted");
  });

  const upload = (files: File[]) => guarded(async () => {
    if (!files.length) return;
    if (mode === "demo") { app.addFiles(files, cwd); app.toast(`${files.length} ${files.length === 1 ? "file" : "files"} uploaded`); return; }
    let done = 0;
    try {
      for (const f of files) {
        setUploading(`Uploading ${f.name} (${done + 1} of ${files.length})`);
        const { uploadUrl } = await api<{ uploadUrl: string }>("/api/drive/upload", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: f.name, parent: cwd, mimeType: f.type, size: f.size }),
        });
        // Straight to Google, so the file size is not limited by the website's servers.
        const put = await fetch(uploadUrl, { method: "PUT", body: f });
        if (!put.ok) throw new Error(`Google rejected ${f.name} (${put.status}).`);
        done++;
      }
      app.toast(`${done} ${done === 1 ? "file" : "files"} uploaded`);
    } finally {
      setUploading(null);
      refresh();
    }
  });

  return { mode, loading, error, uploading, trail, cwd, visible, pathOf, countIn, childCount, open, goRoot, goTo, createFolder, rename, remove, upload, dismissError: () => setError(null) };
}
