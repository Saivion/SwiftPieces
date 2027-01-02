"use client";
// Where an icon lives while you work: in this browser only. The document is a small JSON in
// localStorage; uploaded art is blobs in IndexedDB, kept in memory too for browsers that refuse to
// store them (Safari's Private Browsing). Nothing is uploaded until Save (cloud.ts).
import type { IconDoc } from "./model";
import { DEFAULT_RECIPE, buildIcon } from "./styles";

const KEY = "sp:iconstudio:v1";
const DB = "sp-iconstudio";
const STORE = "art";

export const isDoc = (p: unknown): p is IconDoc => {
  const d = p as IconDoc | null;
  return !!d && d.v === 1 && Array.isArray(d.groups) && !!d.background?.base && !!d.studio && Array.isArray(d.variants) && !!d.preview;
};

export function loadDoc(): IconDoc {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as unknown;
      if (isDoc(p)) return p;
    }
  } catch {}
  return buildIcon("My App", DEFAULT_RECIPE);
}

export function saveDoc(doc: IconDoc) {
  try {
    localStorage.setItem(KEY, JSON.stringify(doc));
  } catch {}
}

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise<T>((resolve, reject) => {
    const req = run(d.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const memory = new Map<string, Blob>();

export const putArt = (id: string, blob: Blob) => {
  memory.set(id, blob);
  return tx("readwrite", (s) => s.put(blob, id)).then(() => undefined).catch(() => undefined);
};
export const getArt = (id: string) => tx<Blob | undefined>("readonly", (s) => s.get(id)).catch(() => undefined).then((b) => b ?? memory.get(id));
export const deleteArt = (id: string) => {
  memory.delete(id);
  return tx("readwrite", (s) => s.delete(id)).then(() => undefined).catch(() => undefined);
};
export const artKeys = () => tx<IDBValidKey[]>("readonly", (s) => s.getAllKeys()).then((k) => k.map(String)).catch(() => [] as string[]).then((k) => [...new Set([...k, ...memory.keys()])]);
