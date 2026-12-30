"use client";
// The export: every chosen language and size of a set, drawn by the same renderer as the canvas at
// the exact pixels App Store Connect asks for, into one zip laid out the way fastlane deliver reads
// (screenshots/<locale>/…): fastlane tells the devices apart by their pixels, and keeps each one's
// shots in filename order. A landscape set exports every size turned. One file downloads as itself.
import { download, encodeJpeg, encodePng, zip } from "./files";
import { orientationOf, sizeById, turned, type Project } from "./model";
import { renderShot, shotInput, type Drawable } from "./render";

export type ExportOptions = {
  sizes: string[];
  locales: string[];
  format: "png" | "jpeg";
  /** The image for a shot on a device class. */
  image: (shotIndex: number, device: "iphone" | "ipad") => Drawable | null;
  /** The image for a picture overlay. */
  picture?: (id: string) => Drawable | null;
  onProgress?: (done: number, total: number) => void;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "screenshots";

export async function exportProject(p: Project, o: ExportOptions) {
  const total = o.sizes.length * o.locales.length * p.shots.length;
  const files: Array<{ path: string; blob: Blob }> = [];
  const canvas = document.createElement("canvas");
  const grain = { canvas: document.createElement("canvas") };
  let done = 0;
  try {
    // All translations of a shot share its background. Keep export pixels out of the editor cache.
    for (const [sizeIndex, sizeId] of o.sizes.entries()) {
      const size = turned(sizeById(sizeId), orientationOf(p));
      canvas.width = size.w;
      canvas.height = size.h;
      const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
      if (!ctx) throw new Error("This browser can't draw the export.");
      for (let i = 0; i < p.shots.length; i++) {
        for (const [localeIndex, locale] of o.locales.entries()) {
          renderShot(ctx, { ...shotInput(p, i, size.device, locale, o.image, o.picture), w: size.w, h: size.h }, grain);
          const blob = o.format === "png" ? await encodePng(canvas) : await encodeJpeg(canvas);
          const ext = o.format === "png" ? "png" : "jpg";
          // Preserve the ZIP's locale → size → shot order independently of render order.
          const index = (localeIndex * o.sizes.length + sizeIndex) * p.shots.length + i;
          files[index] = { path: `screenshots/${locale}/${size.folder}-${String(i + 1).padStart(2, "0")}.${ext}`, blob };
          o.onProgress?.(++done, total);
          // Let the page breathe between frames.
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    }
  } finally {
    grain.canvas.width = 0;
    canvas.width = 0;
  }
  if (files.length === 1) download(files[0].blob, `${slug(p.name)}-${files[0].path.split("/").pop()}`);
  else download(await zip(files), `${slug(p.name)}-app-store-screenshots.zip`);
  return files.length;
}
