// Draws layers' art onto a plain canvas: the picture the glass renderer lights, the shape its
// distance field is read from, and what a click on the canvas is tested against. Every layer is
// placed here (offset, size, turn), so what an export writes is exactly what was drawn.
import { fontById } from "@/lib/screenshots/model";
import { BOX, pathOf } from "../library";
import { ART_BOX, type Fill, type MarkSource, type Place, type RLayer } from "../model";

export type Drawable = HTMLImageElement | HTMLCanvasElement | ImageBitmap;
export type Images = Map<string, Drawable>;

export const fontCss = (id: string) => fontById(id).css;

function paint(ctx: CanvasRenderingContext2D, fill: Fill, x0: number, y0: number, w: number, h: number): string | CanvasGradient {
  if (fill.kind === "solid") return fill.color;
  const a = (fill.angle * Math.PI) / 180;
  const vx = Math.sin(a), vy = -Math.cos(a);
  const cx = x0 + w / 2, cy = y0 + h / 2;
  const g = ctx.createLinearGradient(cx - (vx * w) / 2, cy - (vy * h) / 2, cx + (vx * w) / 2, cy + (vy * h) / 2);
  g.addColorStop(0, fill.from);
  g.addColorStop(1, fill.to);
  return g;
}

/** The largest monogram size (in box units) that keeps the text inside the art box. */
function fitText(ctx: CanvasRenderingContext2D, text: string, font: string, weight: number): number {
  ctx.font = `${weight} 100px ${fontCss(font)}`;
  const m = ctx.measureText(text || " ");
  const w = Math.max(1, m.width);
  const h = Math.max(1, (m.actualBoundingBoxAscent || 72) + (m.actualBoundingBoxDescent || 0));
  return Math.min((BOX * 0.96 * 100) / w, (BOX * 0.86 * 100) / h);
}

let scratch: HTMLCanvasElement | null = null;

/** One layer's art in the 256 box, centred on the origin's box. `fill` "artwork" keeps an upload's own colours. */
function drawSource(ctx: CanvasRenderingContext2D, source: MarkSource, fill: Fill | "artwork", images: Images) {
  const d = pathOf(source);
  if (d) {
    ctx.fillStyle = fill === "artwork" ? "#808080" : paint(ctx, fill, 0, 0, BOX, BOX);
    ctx.fill(new Path2D(d));
    return;
  }
  if (source.kind === "monogram") {
    const size = fitText(ctx, source.text, source.font, source.weight);
    ctx.font = `${source.weight} ${size}px ${fontCss(source.font)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText(source.text || " ");
    const asc = m.actualBoundingBoxAscent || size * 0.72, desc = m.actualBoundingBoxDescent || 0;
    ctx.fillStyle = fill === "artwork" ? "#808080" : paint(ctx, fill, 0, 0, BOX, BOX);
    ctx.fillText(source.text, BOX / 2, BOX / 2 + (asc - desc) / 2);
    return;
  }
  if (source.kind !== "upload") return;
  const img = images.get(source.asset);
  if (!img) return;
  const iw = "naturalWidth" in img ? img.naturalWidth || img.width : img.width;
  const ih = "naturalHeight" in img ? img.naturalHeight || img.height : img.height;
  if (!iw || !ih) return;
  const k = Math.min(BOX / iw, BOX / ih);
  const w = iw * k, h = ih * k, x = (BOX - w) / 2, y = (BOX - h) / 2;
  if (fill === "artwork") {
    ctx.drawImage(img, x, y, w, h);
    return;
  }
  // A fill over an upload keeps its shape and replaces its colours.
  scratch ??= document.createElement("canvas");
  const t = ctx.getTransform();
  const px = Math.max(8, Math.min(2048, Math.ceil(BOX * Math.hypot(t.a, t.b))));
  scratch.width = px;
  scratch.height = px;
  const s = scratch.getContext("2d")!;
  s.clearRect(0, 0, px, px);
  s.drawImage(img, (x / BOX) * px, (y / BOX) * px, (w / BOX) * px, (h / BOX) * px);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = paint(s, fill, 0, 0, px, px);
  s.fillRect(0, 0, px, px);
  s.globalCompositeOperation = "source-over";
  ctx.drawImage(scratch, 0, 0, BOX, BOX);
}

/** Moves the context so the 256 box lands where a layer sits on a canvas `size` wide. */
export function place(ctx: CanvasRenderingContext2D, p: Place, size: number) {
  const box = ART_BOX * size * p.scale;
  ctx.translate((0.5 + p.x) * size, (0.5 + p.y) * size);
  if (p.rotate) ctx.rotate((p.rotate * Math.PI) / 180);
  ctx.scale(box / BOX, box / BOX);
  ctx.translate(-BOX / 2, -BOX / 2);
}

/** Draws layers, back to front, onto a transparent canvas `size` wide. */
export function drawLayers(ctx: CanvasRenderingContext2D, layers: RLayer[], size: number, images: Images, opts: { opacity?: boolean } = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  for (const l of layers) {
    ctx.save();
    if (opts.opacity !== false) ctx.globalAlpha = l.opacity;
    place(ctx, l.position, size);
    drawSource(ctx, l.source, l.fill, images);
    ctx.restore();
  }
}

/** A string that changes whenever the drawn shape would (not its colours). */
export const shapeKey = (layers: RLayer[], size: number) =>
  `${size}|` + layers.map((l) => `${l.source.kind === "glyph" ? l.source.d.length + l.source.d.slice(0, 48) + l.source.id : JSON.stringify(l.source)}@${l.position.x},${l.position.y},${l.position.scale},${l.position.rotate ?? 0}`).join(";");
export const colourKey = (layers: RLayer[], size: number) => shapeKey(layers, size) + "|" + layers.map((l) => `${JSON.stringify(l.fill)}${l.opacity}`).join(";");

let probe: CanvasRenderingContext2D | null = null;

/** Whether a point (as a share of the canvas, 0 to 1) is on a layer's art. Uploads and monograms answer by their box. */
export function hitLayer(source: MarkSource, p: Place, x: number, y: number): boolean {
  if (typeof document === "undefined") return false;
  probe ??= document.createElement("canvas").getContext("2d");
  if (!probe) return false;
  probe.save();
  probe.setTransform(1, 0, 0, 1, 0, 0);
  place(probe, p, 1000);
  const d = pathOf(source);
  const path = new Path2D(d ?? `M0,0H${BOX}V${BOX}H0Z`);
  const hit = probe.isPointInPath(path, x * 1000, y * 1000);
  probe.restore();
  return hit;
}

export { boundsOf } from "./bounds";
