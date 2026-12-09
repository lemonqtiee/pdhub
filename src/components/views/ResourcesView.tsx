"use client";

import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import type { DriveItem } from "@/lib/types";
import { Icon } from "../Icon";
import { Empty, Field, PageHeader } from "../ui";
import { useResources } from "./useResources";

const FolderGlyph = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
    <path d="M2.5 6.5a2 2 0 0 1 2-2h4.2l2 2.2h8.8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#01604A" />
    <path d="M2.5 10a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#01DA6F" />
  </svg>
);

const thumbBg = (i: DriveItem) => ({
  background: `linear-gradient(150deg,${i.tint},color-mix(in srgb,${i.tint} 60%,#fff))`,
  color: i.ink,
});

/** Thumbnails served by Google reject requests that carry a referrer. */
const Img = ({ src, alt = "" }: { src: string; alt?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} referrerPolicy="no-referrer" />
);

export function ResourcesView() {
  const r = useResources();
  const [q, setQ] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [preview, setPreview] = useState<DriveItem | null>(null);
  const [over, setOver] = useState(false);
  const live = r.mode === "drive";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPreview(null); setRenaming(null); setDeleting(null); setNewFolder(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const query = q.trim();
  const list = r.visible(q);
  const sub = (i: DriveItem) => {
    if (query && !live) return r.pathOf(i);
    if (i.type === "file") return `${i.ext}, ${i.size}`;
    const n = r.childCount(i.id);
    return n === null ? "Folder" : `${n} ${n === 1 ? "item" : "items"}`;
  };

  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); r.upload([...e.dataTransfer.files]); };
  const submitFolder = (e: FormEvent) => {
    e.preventDefault();
    if (newFolder?.trim()) r.createFolder(newFolder.trim());
    setNewFolder(null);
  };
  const submitRename = (e: FormEvent) => {
    e.preventDefault();
    if (renaming?.name.trim()) r.rename(renaming.id, renaming.name.trim());
    setRenaming(null);
  };
  const go = (fn: () => void) => { fn(); setQ(""); };

  const rename = (
    <form className="rnf" onSubmit={submitRename}>
      <input className="inp" aria-label="New name" autoFocus value={renaming?.name ?? ""}
        onChange={(e) => setRenaming((x) => x && { ...x, name: e.target.value })} />
      <button className="btn pri sm">Save</button>
    </form>
  );

  const actions = (i: DriveItem) => {
    if (deleting === i.id) {
      const n = r.countIn(i.id);
      const text = live ? (i.type === "folder" ? "Move folder and its contents to trash?" : "Move to trash?") : `Delete${n ? ` with ${n} inside` : ""}?`;
      return (
        <div className="confirm">
          <span>{text}</span>
          <button className="btn sm warn" onClick={() => { r.remove(i.id); setDeleting(null); }}>{live ? "Move to trash" : "Delete"}</button>
          <button className="btn sm" onClick={() => setDeleting(null)}>Keep</button>
        </div>
      );
    }
    return (
      <span className="acts">
        <button className="ib" aria-label={`Rename ${i.name}`} onClick={() => { setRenaming({ id: i.id, name: i.name }); setDeleting(null); }}><Icon name="edit" size={17} /></button>
        <button className="ib bad" aria-label={`Delete ${i.name}`} onClick={() => { setDeleting(i.id); setRenaming(null); }}><Icon name="trash" size={17} /></button>
      </span>
    );
  };

  const folderCard = (i: DriveItem) => (
    <div className="fo" key={i.id}>
      {renaming?.id === i.id ? rename : deleting === i.id ? actions(i) : (
        <>
          <button className="open" aria-label={`Open ${i.name}`} onClick={() => go(() => r.open(i))}>
            <FolderGlyph size={36} />
            <span><b>{i.name}</b><span>{sub(i)}</span></span>
          </button>
          {actions(i)}
        </>
      )}
    </div>
  );

  const fileCard = (i: DriveItem) => (
    <article className="file" key={i.id}>
      <button className="thumb" aria-label={`Preview ${i.name}`} style={thumbBg(i)} onClick={() => setPreview(i)}>
        {i.img ? <Img src={i.img} /> : <Icon name="doc" size={34} stroke={1.4} />}
        <span className="ext">{i.ext}</span>
      </button>
      {renaming?.id === i.id ? rename : deleting === i.id ? actions(i) : (
        <div className="meta"><div><b>{i.name}</b><span>{sub(i)}</span></div>{actions(i)}</div>
      )}
    </article>
  );

  const row = (i: DriveItem) => (
    <div className="row" key={i.id}>
      <div className="nm">
        {i.type === "folder" ? (
          <button className="ib" aria-label={`Open ${i.name}`} style={{ width: 40 }} onClick={() => go(() => r.open(i))}><FolderGlyph size={30} /></button>
        ) : (
          <button className="sm2" aria-label={`Preview ${i.name}`} style={thumbBg(i)} onClick={() => setPreview(i)}>
            {i.img ? <Img src={i.img} /> : i.ext}
          </button>
        )}
        {renaming?.id === i.id ? rename : <span style={{ minWidth: 0 }}><b style={{ display: "block" }}>{i.name}</b><span className="fnt">{sub(i)}</span></span>}
      </div>
      <span className="fnt">{i.type === "folder" ? "" : i.size}</span>
      <span className="fnt">{i.date}</span>
      <span style={{ display: "flex", justifyContent: "flex-end" }}>{renaming?.id === i.id ? null : actions(i)}</span>
    </div>
  );

  const folders = list.filter((i) => i.type === "folder");
  const files = list.filter((i) => i.type === "file");

  return (
    <div className="page enter">
      <PageHeader title="Resources" sub="Logos, event photos and pubmat templates for the multimedia team.">
        {r.mode !== "loading" && <span className={`tag ${live ? "ok" : ""}`}><i className="dot" />{live ? "Live from Google Drive" : "Sample data"}</span>}
        <button className="btn" onClick={() => setNewFolder("")}><Icon name="plus" size={18} stroke={2} />New folder</button>
        <label className="btn pri" style={{ cursor: "pointer" }}>
          <Icon name="up" size={18} stroke={2} />Upload files
          <input className="sr" type="file" multiple onChange={(e) => { r.upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </label>
      </PageHeader>

      {r.error && (
        <div className="note warn" role="alert" style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <span>{r.error}</span><button className="btn sm" onClick={r.dismissError}>Dismiss</button>
        </div>
      )}
      {r.uploading && <div className="note" role="status" style={{ margin: 0 }}>{r.uploading}…</div>}

      {newFolder !== null && (
        <form className="card" onSubmit={submitFolder} style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end", padding: "14px 16px" }}>
          <div style={{ flex: "1 1 240px" }}>
            <Field id="nfn" label="Folder name">
              <input id="nfn" className="inp" autoFocus placeholder="Christmas Party 2026" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
            </Field>
          </div>
          <button className="btn pri">Create folder</button>
          <button type="button" className="btn" onClick={() => setNewFolder(null)}>Cancel</button>
        </form>
      )}

      <div className="bar">
        <nav className="crumbs" aria-label="Folder path">
          <button aria-current={!r.trail.length ? "page" : undefined} onClick={() => go(r.goRoot)}>My Drive</button>
          {r.trail.map((c, k) => (
            <span key={c.id} style={{ display: "contents" }}>
              <Icon name="chev" size={14} stroke={2} />
              <button aria-current={k === r.trail.length - 1 ? "page" : undefined} onClick={() => go(() => r.goTo(k))}>{c.name}</button>
            </span>
          ))}
        </nav>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, flex: "1 1 320px", justifyContent: "flex-end" }}>
          <div className="sbox">
            <label htmlFor="q" className="sr">{live ? "Search this folder" : "Search all files and folders"}</label>
            <Icon name="search" size={18} />
            <input id="q" className="inp" type="search" placeholder={live ? "Search this folder" : "Search all folders"} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="seg" role="group" aria-label="Layout">
            <button aria-pressed={layout === "grid"} aria-label="Grid view" onClick={() => setLayout("grid")}><Icon name="grid" size={16} /></button>
            <button aria-pressed={layout === "list"} aria-label="List view" onClick={() => setLayout("list")}><Icon name="list" size={16} stroke={2} /></button>
          </div>
        </div>
      </div>

      <div className={`drop${over ? " over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
        onDrop={onDrop}>
        {r.loading ? (
          <div className="card"><Empty title={live ? "Loading from Google Drive" : "Loading"} /></div>
        ) : !list.length ? (
          <div className="card">
            <Empty title={query ? `Nothing matches “${query}”` : "This folder is empty"}>
              {query ? "Check the spelling or try a shorter word." : "Upload files or create a folder to get started."}
            </Empty>
          </div>
        ) : layout === "list" ? (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div className="scroll"><div style={{ minWidth: 600 }}>
              <div className="row lh"><span>Name</span><span>Size</span><span>Modified</span><span /></div>
              <div className="sep">{list.map(row)}</div>
            </div></div>
          </div>
        ) : (
          <>
            {folders.length > 0 && <section className="sect"><h3>Folders</h3><div className="folders">{folders.map(folderCard)}</div></section>}
            {files.length > 0 && <section className="sect"><h3>Files</h3><div className="files">{files.map(fileCard)}</div></section>}
          </>
        )}
      </div>
      <p className="fnt" style={{ marginTop: -8 }}>You can also drag files onto this page to upload them into the open folder.</p>

      {preview && (
        <div className="scrim mid" onClick={() => setPreview(null)}>
          <div className="pv" role="dialog" aria-modal="true" aria-labelledby="pvt" onClick={(e) => e.stopPropagation()}>
            <div className="pic" style={thumbBg(preview)}>
              {preview.img ? <Img src={preview.img} alt={preview.name} /> : <span className="ext">{preview.ext}</span>}
            </div>
            <div className="info">
              <div><b id="pvt">{preview.name}</b><div className="fnt">{preview.ext}, {preview.size}{!live && `. ${r.pathOf(preview)}`}</div></div>
              <div style={{ display: "flex", gap: 8 }}>
                {preview.link && <a className="btn" href={preview.link} target="_blank" rel="noreferrer">Open in Drive</a>}
                <button className="btn" autoFocus onClick={() => setPreview(null)}><Icon name="x" size={18} stroke={2} />Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
