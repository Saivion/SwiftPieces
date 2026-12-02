"use client";
// The export: what the sheet's choices write, as one zip (or straight into a folder, where the
// browser can), with a plain-words report of how every effect left the studio.
import { download, zip } from "@/lib/screenshots/files";
import type { Images } from "../glass/raster";
import { STUDIO_ROUTE, needsNewestXcode, slug, studioInUse, type IconDoc, type StudioKey } from "../model";
import { appIconSet, bakedFits, iconBundle, renditionPng, renditionSet, variantDoc, type OutFile } from "./bundle";
import { familyNames, familyReadme, swiftPicker } from "./family";

export type ExportChoice = {
  /** The AppIcon.icon: Apple's own effects only, with the studio's baked in as image layers, or not written. */
  icon: "native" | "baked" | "none";
  /** AppIcon.appiconset: flat Default, Dark and Tinted PNGs. */
  flat: boolean;
  /** Six renditions at three sizes. */
  renditions: boolean;
  /** One set per alternate icon, with the SwiftUI picker. */
  family: boolean;
};

export type EffectRow = { key: StudioKey; name: string; inUse: boolean; outcome: "Written" | "Baked" | "Dropped" | "Drawn in" | "Not used" };
const NAMES: Record<StudioKey, string> = { dispersion: "Dispersion", glow: "Glow", highlight: "Highlight width and strength", grain: "Grain" };

/** What happens to each studio effect in a given kind of export. */
export function effectRows(doc: IconDoc, mode: "native" | "baked" | "flat"): EffectRow[] {
  const use = studioInUse(doc);
  return (Object.keys(STUDIO_ROUTE) as StudioKey[]).map((key) => ({
    key,
    name: NAMES[key],
    inUse: use[key],
    outcome: !use[key] ? "Not used" : mode === "flat" ? "Drawn in" : mode === "baked" && STUDIO_ROUTE[key] === "bake" ? "Baked" : "Dropped",
  }));
}

function report(doc: IconDoc, c: ExportChoice): string {
  const lines = [`${doc.name || "App"}: export notes`, "", "Made with SwiftPieces App Icon Studio. The studio's preview is close to the system's drawing, not identical: build and check on a device.", ""];
  if (c.icon !== "none") {
    lines.push(`AppIcon.icon (${c.icon === "baked" ? "with baked layers" : "native"})`, "  Drag it into Xcode's Project navigator and pick it under App Icons and Launch Screen.");
    for (const r of effectRows(doc, c.icon)) if (r.inUse) lines.push(`  ${r.name}: ${r.outcome.toLowerCase()}${r.outcome === "Baked" ? " into an image layer (glass off). It is static: the system adds its own light on top." : r.outcome === "Dropped" ? ". Apple's format has no key for it." : ""}`);
    if (needsNewestXcode(doc)) lines.push("  Uses refraction or Inside/Outside highlights: needs the newest Xcode and Icon Composer. Older versions ignore them.");
    lines.push("");
  }
  if (c.flat) lines.push("AppIcon.appiconset", "  Default, Dark and Tinted at 1024 px, no alpha channel, every effect drawn in. Use it for iOS 18 and earlier,", "  or when the picture must match the preview exactly. A flat icon has no live system glass.", "");
  if (c.renditions) lines.push("Renditions", "  The six looks at 1024, 512 and 256 px with the tile's shape cut out, for docs and marketing. Not for Xcode.", "");
  if (c.family) lines.push("Family", "  See Family/README.txt.", "");
  lines.push("Which to use", "  Xcode 26 or later: AppIcon.icon.", "  App Store Connect and marketing art: the 1024 Default PNG (no alpha).", "  Xcode 16 or iOS 18 and earlier: AppIcon.appiconset.");
  return lines.join("\n") + "\n";
}

/** Writes files into a folder the person picks (Chromium). Returns false when they cancel. */
async function saveToFolder(files: OutFile[]): Promise<boolean> {
  const pick = (window as unknown as { showDirectoryPicker?: (o: { mode: string }) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
  if (!pick) return false;
  let root: FileSystemDirectoryHandle;
  try {
    root = await pick({ mode: "readwrite" });
  } catch {
    return false;
  }
  for (const f of files) {
    const parts = f.path.split("/");
    let dir = root;
    for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p, { create: true });
    const w = await (await dir.getFileHandle(parts[parts.length - 1], { create: true })).createWritable();
    await w.write(f.blob);
    await w.close();
  }
  return true;
}
export const canSaveToFolder = () => typeof window !== "undefined" && "showDirectoryPicker" in window;

/** Builds everything the choices ask for. `onProgress` counts steps done of the total. */
export async function buildExport(doc: IconDoc, images: Images, c: ExportChoice, onProgress?: (done: number, total: number) => void): Promise<OutFile[]> {
  const family = c.family && doc.variants.length > 0;
  const members = family ? familyNames(doc) : [];
  const total = (c.icon !== "none" ? 1 : 0) + (c.flat ? 1 : 0) + (c.renditions ? 6 : 0) + members.length + 1;
  let done = 0;
  const step = () => onProgress?.(++done, total);
  const main = variantDoc(doc, null);
  const files: OutFile[] = [];
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  if (c.icon !== "none") {
    files.push(...(await iconBundle(main, images, { baked: c.icon === "baked" && bakedFits(main) })));
    step();
    await breathe();
  }
  if (c.flat) {
    files.push(...(await appIconSet(main, images)));
    step();
    await breathe();
  }
  if (c.renditions) files.push(...(await renditionSet(main, images, step)));
  if (family) {
    for (const m of members) {
      const d = variantDoc(doc, doc.variants.find((v) => v.id === m.id) ?? null);
      const set = [
        ...(c.icon !== "none" || !c.flat ? await iconBundle(d, images, { baked: c.icon === "baked" && bakedFits(d), name: m.asset }) : []),
        ...(c.flat ? await appIconSet(d, images, m.asset) : []),
        { path: `${m.asset}-Preview.png`, blob: await renditionPng(d, "default", images, { size: 180, opaque: true }) },
      ];
      files.push(...set.map((f) => ({ path: `Family/${f.path}`, blob: f.blob })));
      step();
      await breathe();
    }
    files.push({ path: "Family/AppIconPicker.swift", blob: new Blob([swiftPicker(doc)], { type: "text/plain" }) }, { path: "Family/README.txt", blob: new Blob([familyReadme(doc)], { type: "text/plain" }) });
  }
  files.push({ path: `${slug(doc.name)}-1024.png`, blob: await renditionPng(main, "default", images, { opaque: true }) });
  files.push({ path: "EXPORT.txt", blob: new Blob([report(doc, c)], { type: "text/plain" }) });
  step();
  return files;
}

/** Runs an export and hands it over: into a folder when asked and possible, else as one zip. */
export async function runExport(doc: IconDoc, images: Images, c: ExportChoice, o: { folder?: boolean; onProgress?: (done: number, total: number) => void } = {}): Promise<number> {
  const files = await buildExport(doc, images, c, o.onProgress);
  const root = `${slug(doc.name)}-app-icon`;
  if (o.folder && (await saveToFolder(files))) return files.length;
  download(await zip(files.map((f) => ({ path: `${root}/${f.path}`, blob: f.blob }))), `${root}.zip`);
  return files.length;
}

/** The one export that is free: the 1024 Default PNG, full-bleed, no alpha, no mark of ours. */
export async function exportFreePng(doc: IconDoc, images: Images) {
  download(await renditionPng(variantDoc(doc, null), "default", images, { opaque: true }), `${slug(doc.name)}-1024.png`);
}
