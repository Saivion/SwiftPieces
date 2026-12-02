"use client";
// Saving an icon to the account, and opening it again, on any device. The icon's JSON goes to the
// Pro site's Saved (/api/saved, through lib/pro-bridge.ts), uploaded art once each by content hash
// (/api/saved/images), and three small stills (Default, Dark, Tinted) for the account's Saved grid.
// Editing still happens here in the browser; only Save sends anything.
import { proFetch } from "@/lib/pro-bridge";
import type { Images } from "./glass/raster";
import { renderIcon } from "./glass/renderer";
import { assetsOf, resolve, type IconDoc, type Rendition } from "./model";
import { getArt, isDoc, putArt } from "./store";

const SAVED_KEY = "sp:iconstudio:saved:v1";
const THUMB = 360;

/** The account item this browser's icon was last saved as, and what it looked like then. */
export type SavedLink = { id: string; at: number; snapshot: string };

export function loadLink(): SavedLink | null {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const link = raw ? (JSON.parse(raw) as SavedLink) : null;
    return link && /^sv_[a-z0-9]{8,32}$/.test(link.id) ? link : null;
  } catch {
    return null;
  }
}
export function storeLink(link: SavedLink | null) {
  try {
    if (link) localStorage.setItem(SAVED_KEY, JSON.stringify(link));
    else localStorage.removeItem(SAVED_KEY);
  } catch {}
}

export const snapshotOf = (doc: IconDoc) => JSON.stringify(doc);

class SaveError extends Error {
  constructor(message: string, readonly status = 0) {
    super(message);
  }
}

async function readError(res: Response, fallback: string): Promise<never> {
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (res.status === 401) throw new SaveError("Sign in to save to your account.", 401);
  throw new SaveError(body.error && body.error.length < 200 && !body.error.includes("_") ? body.error : fallback, res.status);
}

/** Hashes already uploaded in this page's life, by local art id (an id's bytes never change). */
const uploaded = new Map<string, string>();

async function upload(blob: Blob): Promise<string> {
  const type = blob.type && blob.type.startsWith("image/") ? blob.type : "image/png";
  if (type === "image/svg+xml" && blob.size > 512 * 1024) throw new SaveError("That SVG is too large to save (512 KB at most).");
  const res = await proFetch("/api/saved/images", { method: "POST", headers: { "content-type": type }, body: blob });
  if (!res.ok) await readError(res, "An image didn't upload. Try again.");
  return ((await res.json()) as { hash: string }).hash;
}

/** Default, Dark and Tinted drawn small, as the account's Saved grid shows them. */
async function stills(doc: IconDoc, images: Images): Promise<Blob[]> {
  const out: Blob[] = [];
  const canvas = document.createElement("canvas");
  for (const r of ["default", "dark", "tinted-dark"] as Rendition[]) {
    renderIcon(canvas, resolve(doc, r, "studio"), { size: THUMB, mask: "none", images });
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.9));
    if (blob) out.push(blob);
  }
  return out;
}

/** Saves the icon to the account: new, or over `id` when it is the account's. Returns the item's id. */
export async function saveToAccount(doc: IconDoc, opts: { id?: string; images: Images }): Promise<string> {
  const assets: Record<string, string> = {};
  for (const id of assetsOf(doc)) {
    let hash = uploaded.get(id);
    if (!hash) {
      const blob = await getArt(id);
      if (!blob) throw new SaveError("A piece of art in this icon is missing from this browser. Add it again, then save.");
      // The account stores pictures; an SVG mark is sent as it is and kept as text.
      hash = await upload(blob);
      uploaded.set(id, hash);
    }
    assets[id] = hash;
  }
  const thumbs: string[] = [];
  for (const blob of await stills(doc, opts.images)) thumbs.push(await upload(blob));
  const res = await proFetch("/api/saved", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: opts.id, kind: "iconstudio", name: doc.name.trim() || "Untitled", data: doc, assets, thumbs, meta: { count: doc.variants.length + 1 } }),
  });
  if (!res.ok) await readError(res, "Couldn't save. Try again.");
  return ((await res.json()) as { id: string }).id;
}

/** A saved icon from the account, its art put back in this browser's store under the ids it names. */
export async function openFromAccount(id: string): Promise<IconDoc> {
  const res = await proFetch(`/api/saved/${id}`);
  if (!res.ok) await readError(res, "Couldn't open that icon.");
  const item = (await res.json()) as { kind: string; data: unknown; assets: Record<string, string> };
  if (item.kind !== "iconstudio" || !isDoc(item.data)) throw new SaveError("That isn't an app icon.");
  const mimes = new Map<string, string>();
  for (const g of item.data.groups) for (const l of g.layers) if (l.source.kind === "upload") mimes.set(l.source.asset, l.source.mime);
  for (const v of item.data.variants) if (v.mark?.kind === "upload") mimes.set(v.mark.asset, v.mark.mime);
  await Promise.all(
    Object.entries(item.assets ?? {}).map(async ([localId, hash]) => {
      uploaded.set(localId, hash);
      if (await getArt(localId)) return;
      const img = await proFetch(`/api/saved/images/${hash}`);
      if (!img.ok) return;
      // An SVG mark is kept by the account as plain text; it gets its own type back here.
      const mime = mimes.get(localId);
      const blob = await img.blob();
      await putArt(localId, mime ? new Blob([blob], { type: mime }) : blob);
    }),
  );
  return item.data;
}

export const errorMessage = (e: unknown) => (e instanceof SaveError ? e.message : "Couldn't reach your account. Check your connection and try again.");
export const isSignedOutError = (e: unknown) => e instanceof SaveError && e.status === 401;
