"use client";
// The files an export writes, drawn in the browser by the same renderer as the canvas: the art for
// an AppIcon.icon (each layer placed on a 1024 canvas, as SVG where it is a path and PNG otherwise),
// the studio effects baked into image layers, flat PNGs for an asset catalog, and rendition PNGs.
import { encodePng } from "@/lib/screenshots/files";
import { BOX, pathOf } from "../library";
import { drawLayers } from "../glass/raster";
import type { Images } from "../glass/raster";
import { renderIcon, type Mask } from "../glass/renderer";
import {
  ART_BOX, CANVAS, WATCH_CANVAS, applyVariant, resolve, slug, studioInUse,
  type Fill, type IconDoc, type Layer, type Rendition, type Resolved, type RLayer, type Variant,
} from "../model";
import { getArt } from "../store";
import { groupBudget, iconJson, type BakedLayer, type LayerAssets } from "./icon-json";

export type OutFile = { path: string; blob: Blob };

const canvasOf = (size: number) => {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
};
const toPng = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("This browser couldn't write the image."))), "image/png"));
const text = (s: string, type = "text/plain") => new Blob([s], { type });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** One rendition as a PNG. `opaque` writes no alpha channel (what App Store Connect and asset catalogs want). */
export async function renditionPng(doc: IconDoc, rendition: Rendition, images: Images, o: { size?: number; mask?: Mask; opaque?: boolean; tint?: string } = {}): Promise<Blob> {
  const size = o.size ?? CANVAS;
  const c = canvasOf(size);
  const d = o.tint ? { ...doc, preview: { ...doc.preview, tint: o.tint } } : doc;
  renderIcon(c, resolve(d, rendition, "studio"), { size, mask: o.mask ?? "none", images });
  return o.opaque ? encodePng(c) : toPng(c);
}

/* ---------- a layer's art, placed on the canvas ---------- */

const transformOf = (l: Layer) => {
  const k = (ART_BOX * CANVAS * l.position.scale) / BOX;
  const cx = (0.5 + l.position.x) * CANVAS, cy = (0.5 + l.position.y) * CANVAS;
  const n = (v: number) => Number(v.toFixed(3));
  return `translate(${n(cx)} ${n(cy)})${l.position.rotate ? ` rotate(${l.position.rotate})` : ""} scale(${n(k)}) translate(${-BOX / 2} ${-BOX / 2})`;
};

function svgFill(fill: Fill | "artwork"): { defs: string; paint: string } {
  if (fill === "artwork") return { defs: "", paint: "#808080" };
  if (fill.kind === "solid") return { defs: "", paint: fill.color };
  const a = (fill.angle * Math.PI) / 180;
  const vx = Math.sin(a) * (BOX / 2), vy = -Math.cos(a) * (BOX / 2);
  const n = (v: number) => Number(v.toFixed(2));
  return { defs: `<defs><linearGradient id="fill" gradientUnits="userSpaceOnUse" x1="${n(BOX / 2 - vx)}" y1="${n(BOX / 2 - vy)}" x2="${n(BOX / 2 + vx)}" y2="${n(BOX / 2 + vy)}"><stop offset="0" stop-color="${fill.from}"/><stop offset="1" stop-color="${fill.to}"/></linearGradient></defs>`, paint: "url(#fill)" };
}

const svgDoc = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS}" height="${CANVAS}" viewBox="0 0 ${CANVAS} ${CANVAS}">${inner}</svg>\n`;

/** An uploaded SVG set inside the 1024 canvas where its layer sits, its own markup untouched. */
function nestSvg(source: string, l: Layer): string | null {
  const m = /<svg\b([^>]*)>([\s\S]*)<\/svg\s*>/i.exec(source);
  if (!m) return null;
  const attrs = m[1];
  const attr = (name: string) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(attrs)?.[1];
  const w = parseFloat(attr("width") ?? ""), h = parseFloat(attr("height") ?? "");
  const viewBox = attr("viewBox") ?? (w > 0 && h > 0 ? `0 0 ${w} ${h}` : null);
  if (!viewBox) return null;
  const box = ART_BOX * CANVAS * l.position.scale;
  const x = (0.5 + l.position.x) * CANVAS - box / 2, y = (0.5 + l.position.y) * CANVAS - box / 2;
  const ns = [...attrs.matchAll(/\bxmlns:[\w-]+\s*=\s*["'][^"']*["']/g)].map((x) => x[0]).join(" ");
  return svgDoc(`<svg ${ns} x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${box.toFixed(2)}" height="${box.toFixed(2)}" viewBox="${esc(viewBox)}" preserveAspectRatio="xMidYMid meet">${m[2]}</svg>`);
}

async function layerPng(l: Layer, fill: Fill | "artwork", images: Images): Promise<Blob> {
  const c = canvasOf(CANVAS);
  const r: RLayer = { id: l.id, source: l.source, fill, opacity: 1, blend: "normal", glass: l.glass, position: l.position };
  drawLayers(c.getContext("2d")!, [r], CANVAS, images);
  return toPng(c);
}

/** Every layer's art as files for Assets/, and the names icon.json refers to them by. */
async function layerAssets(doc: IconDoc, images: Images): Promise<{ files: OutFile[]; names: Record<string, LayerAssets> }> {
  const files: OutFile[] = [];
  const names: Record<string, LayerAssets> = {};
  const used = new Set<string>();
  const unique = (base: string, ext: string) => {
    let name = `${base}.${ext}`;
    for (let n = 2; used.has(name); n++) name = `${base}-${n}.${ext}`;
    used.add(name);
    return name;
  };
  for (const g of doc.groups) {
    for (const l of g.layers) {
      const base = slug(l.name);
      const d = pathOf(l.source);
      const fill = l.fill.base;
      if (d) {
        const f = svgFill(fill);
        const name = unique(base, "svg");
        files.push({ path: name, blob: text(svgDoc(`${f.defs}<g transform="${transformOf(l)}"><path d="${d}" fill="${f.paint}"/></g>`), "image/svg+xml") });
        names[l.id] = { base: name };
        continue;
      }
      if (l.source.kind === "upload" && l.source.mime === "image/svg+xml" && fill === "artwork" && !l.position.rotate) {
        const src = await getArt(l.source.asset).then((b) => b?.text());
        const nested = src ? nestSvg(src, l) : null;
        if (nested) {
          const name = unique(base, "svg");
          files.push({ path: name, blob: text(nested, "image/svg+xml") });
          names[l.id] = { base: name };
          continue;
        }
      }
      // Monograms and pictures are written as images, one per appearance where the colour differs.
      const name = unique(base, "png");
      files.push({ path: name, blob: await layerPng(l, fill, images) });
      const out: LayerAssets = { base: name };
      for (const a of ["dark", "mono"] as const) {
        const own = l.fill[a];
        if (!own || JSON.stringify(own) === JSON.stringify(fill)) continue;
        const n = unique(`${base}-${a === "mono" ? "tinted" : a}`, "png");
        files.push({ path: n, blob: await layerPng(l, own, images) });
        out[a] = n;
      }
      names[l.id] = out;
    }
  }
  return { files, names };
}

/* ---------- baking the studio effects ---------- */

function pixels(scene: Resolved, images: Images): Uint8ClampedArray {
  const c = canvasOf(CANVAS);
  renderIcon(c, scene, { size: CANVAS, mask: "none", images });
  return c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, CANVAS, CANVAS).data;
}

/**
 * The studio effects as two images to lay over the native icon: the extra light (added, as
 * plus-lighter) and the glow and split colour (drawn over). Each is the difference between the
 * icon with the effect and without, so nothing is baked that the system will draw itself.
 */
export async function bake(doc: IconDoc, rendition: Rendition, images: Images): Promise<{ highlights: Blob | null; effects: Blob | null }> {
  const native = resolve(doc, rendition, "native");
  const studio = resolve(doc, rendition, "studio");
  const base = pixels(native, images);
  const lit = pixels({ ...native, studio: { ...native.studio, hlWidth: studio.studio.hlWidth, hlStrength: studio.studio.hlStrength } }, images);
  const fx = pixels({ ...native, studio: { ...native.studio, dispersion: studio.studio.dispersion, glow: studio.studio.glow, glowColor: studio.studio.glowColor } }, images);
  const n = CANVAS * CANVAS;
  const hi = new Uint8ClampedArray(n * 4), ef = new Uint8ClampedArray(n * 4);
  let hiSum = 0, efSum = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const r = lit[i] - base[i], g = lit[i + 1] - base[i + 1], b = lit[i + 2] - base[i + 2];
    const m = Math.max(r, g, b);
    if (m > 2) {
      hi[i] = (r / m) * 255; hi[i + 1] = (g / m) * 255; hi[i + 2] = (b / m) * 255; hi[i + 3] = m;
      hiSum += m;
    }
    const d = Math.max(Math.abs(fx[i] - base[i]), Math.abs(fx[i + 1] - base[i + 1]), Math.abs(fx[i + 2] - base[i + 2]));
    if (d > 3) {
      const a = Math.min(255, (d - 3) * 9);
      ef[i] = fx[i]; ef[i + 1] = fx[i + 1]; ef[i + 2] = fx[i + 2]; ef[i + 3] = a;
      efSum += a;
    }
  }
  const png = (data: Uint8ClampedArray) => {
    const c = canvasOf(CANVAS);
    c.getContext("2d")!.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, CANVAS, CANVAS), 0, 0);
    return toPng(c);
  };
  // An image with next to nothing in it is left out.
  return { highlights: hiSum > n * 0.02 ? await png(hi) : null, effects: efSum > n * 0.02 ? await png(ef) : null };
}

/* ---------- the bundles ---------- */

/** An AppIcon.icon as files (icon.json and Assets/), with the studio effects baked in when asked. */
export async function iconBundle(doc: IconDoc, images: Images, o: { baked: boolean; name?: string }): Promise<OutFile[]> {
  const root = `${o.name ?? "AppIcon"}.icon`;
  const { files, names } = await layerAssets(doc, images);
  const baked: BakedLayer[] = [];
  const use = studioInUse(doc);
  if (o.baked && (use.dispersion || use.glow || use.highlight)) {
    const light = await bake(doc, "default", images);
    const dark = await bake(doc, "dark", images);
    if (light.effects) {
      files.push({ path: "baked-effects.png", blob: light.effects });
      if (dark.effects) files.push({ path: "baked-effects-dark.png", blob: dark.effects });
      baked.push({ name: "Glow and dispersion", assets: { base: "baked-effects.png", ...(dark.effects ? { dark: "baked-effects-dark.png" } : {}) } });
    }
    if (light.highlights) {
      files.push({ path: "baked-highlights.png", blob: light.highlights });
      if (dark.highlights) files.push({ path: "baked-highlights-dark.png", blob: dark.highlights });
      baked.push({ name: "Highlights", blend: "plus-lighter", assets: { base: "baked-highlights.png", ...(dark.highlights ? { dark: "baked-highlights-dark.png" } : {}) } });
    }
  }
  const json = iconJson(doc, names, baked);
  return [{ path: `${root}/icon.json`, blob: text(JSON.stringify(json, null, 2) + "\n", "application/json") }, ...files.map((f) => ({ path: `${root}/Assets/${f.path}`, blob: f.blob }))];
}

/** Whether an .icon with the baked group still fits the format's four groups. */
export const bakedFits = (doc: IconDoc) => groupBudget(doc, true) <= 4;

/**
 * AppIcon.appiconset: Default, Dark and Tinted 1024 PNGs with their Contents.json, no alpha, every
 * effect drawn in. For iOS 18 and earlier, or when the picture must be exactly the preview. The
 * Tinted image is greys on a dark tile: the system adds the person's tint.
 */
export async function appIconSet(doc: IconDoc, images: Images, name = "AppIcon"): Promise<OutFile[]> {
  const root = `${name}.appiconset`;
  const entry = (file: string, appearance?: string) => ({ ...(appearance ? { appearances: [{ appearance: "luminosity", value: appearance }] } : {}), filename: file, idiom: "universal", platform: "ios", size: "1024x1024" });
  const files: OutFile[] = [
    { path: `${root}/${name}-Default.png`, blob: await renditionPng(doc, "default", images, { opaque: true }) },
    { path: `${root}/${name}-Dark.png`, blob: await renditionPng(doc, "dark", images, { opaque: true }) },
    { path: `${root}/${name}-Tinted.png`, blob: await renditionPng(doc, "tinted-dark", images, { opaque: true, tint: "#ffffff" }) },
  ];
  const contents: { images: unknown[]; info: { author: string; version: number } } = { images: [entry(`${name}-Default.png`), entry(`${name}-Dark.png`, "dark"), entry(`${name}-Tinted.png`, "tinted")], info: { author: "xcode", version: 1 } };
  if (doc.platforms.circles) {
    files.push({ path: `${root}/${name}-Watch.png`, blob: await renditionPng(doc, "default", images, { opaque: true, size: WATCH_CANVAS }) });
    contents.images.push({ filename: `${name}-Watch.png`, idiom: "universal", platform: "watchos", size: "1024x1024" });
  }
  files.push({ path: `${root}/Contents.json`, blob: text(JSON.stringify(contents, null, 2) + "\n", "application/json") });
  return files;
}

/** The six renditions at three sizes, cut to the tile's shape, for docs and marketing. */
export async function renditionSet(doc: IconDoc, images: Images, onStep?: () => void): Promise<OutFile[]> {
  const out: OutFile[] = [];
  const mask: Mask = doc.platforms.circles && !doc.platforms.squares ? "circle" : "squircle";
  for (const r of ["default", "dark", "clear-light", "clear-dark", "tinted-light", "tinted-dark"] as Rendition[]) {
    for (const size of [1024, 512, 256]) out.push({ path: `Renditions/${slug(doc.name)}-${r}-${size}.png`, blob: await renditionPng(doc, r, images, { size, mask }) });
    onStep?.();
    await new Promise((res) => setTimeout(res, 0));
  }
  return out;
}

export const variantDoc = (doc: IconDoc, v: Variant | null): IconDoc => ({ ...applyVariant(doc, v), variants: [] });
