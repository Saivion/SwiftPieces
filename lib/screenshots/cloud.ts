"use client";
// Saving a set to the account, and opening it again, on any device. The set's JSON goes to the Pro
// site's Saved (/api/saved, through lib/pro-bridge.ts), its own screenshots once each by content
// hash (/api/saved/images), and three small preview stills for the account's Saved grid. Editing
// still happens here in the browser; only Save sends anything.
import { proFetch } from "@/lib/pro-bridge";
import { canvasSize, isSample, orientationOf, type DeviceClass, type Project } from "./model";
import { renderShot, shotInput, type Drawable } from "./render";
import { getImage, putImage } from "./store";

const SAVED_KEY = "sp:screenshots:saved:v1";
const THUMB_H = 600;

/** The account item this browser's set was last saved as, and what it looked like then. */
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

/** The part of a set a save keeps, as one string: equal strings mean nothing changed since. */
export const snapshotOf = (p: Project) => JSON.stringify(p);

/** Image ids the set names that live in this browser (not the site's own samples). */
function storedImages(p: Project): string[] {
  const ids = new Set<string>();
  for (const s of p.shots) {
    for (const id of Object.values(s.image)) if (id && !isSample(id)) ids.add(id);
    for (const o of s.overlays ?? []) if (o.image && !isSample(o.image)) ids.add(o.image);
  }
  return [...ids];
}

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

/** Hashes already uploaded in this page's life, by local image id (an id's bytes never change). */
const uploaded = new Map<string, string>();

async function upload(blob: Blob): Promise<string> {
  const type = blob.type && blob.type.startsWith("image/") ? blob.type : "image/png";
  const res = await proFetch("/api/saved/images", { method: "POST", headers: { "content-type": type }, body: blob });
  if (!res.ok) await readError(res, "An image didn't upload. Try again.");
  return ((await res.json()) as { hash: string }).hash;
}

/** The first shots drawn small, as the account's Saved grid shows them. */
async function stills(p: Project, device: DeviceClass, image: (i: number, d: DeviceClass) => Drawable | null, picture: (id: string) => Drawable | null): Promise<Blob[]> {
  const size = canvasSize(device, orientationOf(p));
  const w = Math.round((size.w / size.h) * THUMB_H);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = THUMB_H;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return [];
  const out: Blob[] = [];
  for (let i = 0; i < Math.min(3, p.shots.length); i++) {
    // The renderer lays out in thousandths of the height, so a small shot is the same shot.
    renderShot(ctx, { ...shotInput(p, i, device, p.locales[0], image, picture), w, h: THUMB_H });
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
    if (blob) out.push(blob);
  }
  return out;
}

/**
 * Saves the set to the account: new, or over `id` when it is the account's. Returns the item's id.
 * `image` and `picture` are the studio's loaded images, for the preview stills.
 */
export async function saveToAccount(
  p: Project,
  opts: { id?: string; device: DeviceClass; image: (i: number, d: DeviceClass) => Drawable | null; picture: (id: string) => Drawable | null },
): Promise<string> {
  const assets: Record<string, string> = {};
  for (const id of storedImages(p)) {
    let hash = uploaded.get(id);
    if (!hash) {
      const blob = await getImage(id);
      if (!blob) throw new SaveError("A screenshot in this set is missing from this browser. Add it again, then save.");
      hash = await upload(blob);
      uploaded.set(id, hash);
    }
    assets[id] = hash;
  }
  const thumbs: string[] = [];
  for (const blob of await stills(p, opts.device, opts.image, opts.picture)) thumbs.push(await upload(blob));
  const devices = (["iphone", "ipad"] as DeviceClass[]).filter((d) => d === "iphone" || p.shots.some((s) => s.image.ipad));
  const res = await proFetch("/api/saved", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: opts.id, kind: "screenshots", name: p.name.trim() || "Untitled", data: p, assets, thumbs, meta: { count: p.shots.length, devices, locales: p.locales.length } }),
  });
  if (!res.ok) await readError(res, "Couldn't save. Try again.");
  return ((await res.json()) as { id: string }).id;
}

/**
 * A saved set from the account, its screenshots put back in this browser's store under the ids the
 * set names (fetched only when this browser doesn't already hold them).
 */
export async function openFromAccount(id: string): Promise<Project> {
  const res = await proFetch(`/api/saved/${id}`);
  if (!res.ok) await readError(res, "Couldn't open that set.");
  const item = (await res.json()) as { kind: string; data: Project; assets: Record<string, string> };
  if (item.kind !== "screenshots" || item.data?.v !== 1 || !Array.isArray(item.data.shots)) throw new SaveError("That isn't a screenshot set.");
  await Promise.all(
    Object.entries(item.assets ?? {}).map(async ([localId, hash]) => {
      uploaded.set(localId, hash);
      if (await getImage(localId)) return;
      const img = await proFetch(`/api/saved/images/${hash}`);
      if (img.ok) await putImage(localId, await img.blob());
    }),
  );
  return item.data;
}

export const errorMessage = (e: unknown) => (e instanceof SaveError ? e.message : "Couldn't reach your account. Check your connection and try again.");
export const isSignedOutError = (e: unknown) => e instanceof SaveError && e.status === 401;
