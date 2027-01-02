"use client";
// The export: what the Export step's choices write, as one zip, with a short note on which file goes where.
import { download, zip } from "@/lib/screenshots/files";
import type { Images } from "../glass/raster";
import { slug, type IconDoc } from "../model";
import { appIconSet, iconBundle, renditionPng, renditionSet, type OutFile } from "./bundle";

export type ExportChoice = {
  /** AppIcon.icon, for Icon Composer and Xcode 26 or later. */
  icon: boolean;
  /** AppIcon.appiconset: flat Default, Dark and Tinted PNGs. */
  flat: boolean;
  /** Six renditions at three sizes. */
  renditions: boolean;
};

function report(doc: IconDoc, c: ExportChoice): string {
  const lines = [`${doc.name || "App"}: export notes`, "", "Made with SwiftPieces App Icon Studio. The studio's preview is close to the system's drawing, not identical: build and check on a device.", ""];
  if (c.icon) lines.push("AppIcon.icon", "  Drag it into Xcode's Project navigator and pick it under App Icons and Launch Screen.", "  The system draws the glass, and makes Dark, Clear and Tinted from the same file.", "");
  if (c.flat) lines.push("AppIcon.appiconset", "  Default, Dark and Tinted at 1024 px, no alpha channel. Use it for iOS 18 and earlier.", "  A flat icon has no live system glass.", "");
  if (c.renditions) lines.push("Renditions", "  The six appearances at 1024, 512 and 256 px with the tile's shape cut out, for your site and store page. Not for Xcode.", "");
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
  const total = (c.icon ? 1 : 0) + (c.flat ? 1 : 0) + (c.renditions ? 6 : 0) + 1;
  let done = 0;
  const step = () => onProgress?.(++done, total);
  const files: OutFile[] = [];
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  if (c.icon) {
    files.push(...(await iconBundle(doc, images, { baked: false })));
    step();
    await breathe();
  }
  if (c.flat) {
    files.push(...(await appIconSet(doc, images)));
    step();
    await breathe();
  }
  if (c.renditions) files.push(...(await renditionSet(doc, images, step)));
  files.push({ path: `${slug(doc.name)}-1024.png`, blob: await renditionPng(doc, "default", images, { opaque: true }) });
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
  download(await renditionPng(doc, "default", images, { opaque: true }), `${slug(doc.name)}-1024.png`);
}
