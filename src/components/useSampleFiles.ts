"use client";

import { useRef, useState } from "react";
import { sizeText } from "@/lib/driveMap";
import { SEED_ITEMS } from "@/lib/seed";
import type { DriveItem } from "@/lib/types";

/** In-memory sample files for Resources, used whenever Google Drive is not connected. */
export function useSampleFiles() {
  const [items, setItems] = useState<DriveItem[]>(SEED_ITEMS);
  const nextId = useRef(100);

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

  const renameItem = (id: string, name: string) => setItems((cur) => cur.map((i) => (i.id === id ? { ...i, name } : i)));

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

  return { items, addFiles, addFolder, renameItem, deleteItem };
}
