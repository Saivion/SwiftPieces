"use client";
// The export: every chosen language and size of a set, drawn by the same renderer as the canvas at
// the exact pixels App Store Connect asks for, into one zip laid out the way fastlane deliver reads
// (screenshots/<locale>/…). One file downloads as itself.
import { download, encodeJpeg, encodePng, zip } from "./files";
import { copyOf, layoutById, sizeById, type Project } from "./model";
import { renderShot, type Drawable } from "./render";

export type ExportOptions = {
  sizes: string[];
  locales: string[];
  format: "png" | "jpeg";
  /** Free exports carry the SwiftPieces mark. */
  mark: Drawable | null;
  /** The image for a shot on a device class. */
  image: (shotIndex: number, device: "iphone" | "ipad") => Drawable | null;
  onProgress?: (done: number, total: number) => void;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "screenshots";

export async function exportProject(p: Project, o: ExportOptions) {
  const total = o.sizes.length * o.locales.length * p.shots.length;
  const files: Array<{ path: string; blob: Blob }> = [];
  const canvas = document.createElement("canvas");
  let done = 0;
  for (const locale of o.locales) {
    for (const sizeId of o.sizes) {
      const size = sizeById(sizeId);
      canvas.width = size.w;
      canvas.height = size.h;
      const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
      if (!ctx) throw new Error("This browser can't draw the export.");
      for (let i = 0; i < p.shots.length; i++) {
        const shot = p.shots[i];
        // A panorama's second half shows the device it shares with the shot before it.
        const from = shot.layout === "pan-left" && i > 0 ? i - 1 : i;
        renderShot(ctx, { w: size.w, h: size.h, device: size.device, layout: layoutById(shot.layout).id, style: p.style, background: shot.background, copy: copyOf(p, shot.id, locale), locale, image: o.image(from, size.device), mark: o.mark, seed: p.shots[from].id });
        const blob = o.format === "png" ? await encodePng(canvas) : await encodeJpeg(canvas);
        const ext = o.format === "png" ? "png" : "jpg";
        files.push({ path: `screenshots/${locale}/${size.folder}-${String(i + 1).padStart(2, "0")}.${ext}`, blob });
        o.onProgress?.(++done, total);
        // Let the page breathe between frames.
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  }
  if (files.length === 1) download(files[0].blob, `${slug(p.name)}-${files[0].path.split("/").pop()}`);
  else download(await zip(files), `${slug(p.name)}-app-store-screenshots.zip`);
  return files.length;
}
