"use client";
// Where a project lives: in this browser only. The project (words, layouts, style) is a small JSON
// in localStorage; the screenshots themselves are blobs in IndexedDB. Nothing is uploaded until the
// person presses Save, which keeps a copy in their account (cloud.ts).
import { sampleProject, type Project } from "./model";

const KEY = "sp:screenshots:v1";
const DB = "sp-screenshots";
const STORE = "images";

export function loadProject(): Project {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Project;
      if (p?.v === 1 && Array.isArray(p.shots) && p.shots.length && p.locales?.length) return p;
    }
  } catch {}
  return sampleProject();
}

export function saveProject(p: Project) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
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

/**
 * Pictures put this visit, kept in memory too: Safari's Private Browsing (and a full or blocked
 * IndexedDB) refuses to store Blobs, and the studio must still show what was just dropped in. They
 * last until the tab closes; with storage working, IndexedDB keeps them across visits.
 */
const memory = new Map<string, Blob>();

export const putImage = (id: string, blob: Blob) => {
  memory.set(id, blob);
  return tx("readwrite", (s) => s.put(blob, id)).then(() => undefined).catch(() => undefined);
};
export const getImage = (id: string) => tx<Blob | undefined>("readonly", (s) => s.get(id)).catch(() => undefined).then((b) => b ?? memory.get(id));
export const deleteImage = (id: string) => {
  memory.delete(id);
  return tx("readwrite", (s) => s.delete(id)).then(() => undefined).catch(() => undefined);
};
export const imageKeys = () => tx<IDBValidKey[]>("readonly", (s) => s.getAllKeys()).then((k) => k.map(String)).catch(() => [] as string[]).then((k) => [...new Set([...k, ...memory.keys()])]);
