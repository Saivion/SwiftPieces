// What the studio draws with: plain shapes, the symbol library, and the Home Screen's wallpapers.
// Symbols load on demand from /icon-studio/glyphs.json (Phosphor Icons, Fill weight, MIT). The styles
// that build an icon are in styles.ts.
import type { IconDoc, MarkSource, ShapeId } from "./model";

/** Every shape and glyph is a path in a 256 box, turning about its centre. */
export const BOX = 256;

export const SHAPES: Record<ShapeId, { name: string; d: string }> = {
  circle: { name: "Circle", d: "M128,16a112,112,0,1,1,0,224a112,112,0,1,1,0-224Z" },
  squircle: { name: "Squircle", d: "M128,16C212,16,240,44,240,128S212,240,128,240,16,212,16,128,44,16,128,16Z" },
  plate: { name: "Plate", d: "M64,44H192a44,44,0,0,1,44,44v80a44,44,0,0,1-44,44H64a44,44,0,0,1-44-44V88A44,44,0,0,1,64,44Z" },
  petal: { name: "Petal", d: "M128,132C84,104,82,44,128,10C174,44,172,104,128,132Z" },
  ring: { name: "Ring", d: "M128,16a112,112,0,1,1,0,224a112,112,0,1,1,0-224ZM128,60a68,68,0,1,0,0,136a68,68,0,1,0,0-136Z" },
  pill: { name: "Pill", d: "M72,76H184a52,52,0,0,1,0,104H72a52,52,0,0,1,0-104Z" },
  dot: { name: "Dot", d: "M128,72a56,56,0,1,1,0,112a56,56,0,1,1,0-112Z" },
  blob: { name: "Blob", d: "M130,18C192,12,240,60,238,124C236,192,186,240,122,238C58,236,14,186,18,122C22,62,70,24,130,18Z" },
};

/** The path a source draws, when it is one (uploads and monograms are drawn another way). */
export const pathOf = (s: MarkSource): string | null => (s.kind === "glyph" ? s.d : s.kind === "shape" ? SHAPES[s.id].d : null);

export const SPARKLE: MarkSource = { kind: "glyph", id: "star-four", d: "M240,128a15.79,15.79,0,0,1-10.5,15l-63.44,23.07L143,229.5a16,16,0,0,1-30,0L89.94,166.06,26.5,143a16,16,0,0,1,0-30L89.94,89.94,113,26.5a16,16,0,0,1,30,0l23.07,63.44L229.5,113A15.79,15.79,0,0,1,240,128Z" };

export type Glyph = { id: string; name: string; group: string; tags: string; d: string };
export const GLYPH_GROUPS = ["Shapes", "Symbols", "Objects", "Nature", "Travel"] as const;

let glyphs: Promise<Glyph[]> | null = null;
/** The glyph library, fetched once. */
export function loadGlyphs(): Promise<Glyph[]> {
  glyphs ??= fetch("/icon-studio/glyphs.json").then((r) => (r.ok ? r.json() : { glyphs: [] })).then((j) => (j as { glyphs: Glyph[] }).glyphs).catch(() => { glyphs = null; return []; });
  return glyphs;
}

/** The mark the document is built around: its first mark layer's source. */
export function markOf(doc: IconDoc): MarkSource {
  for (let i = doc.groups.length - 1; i >= 0; i--) for (const l of doc.groups[i].layers) if (l.role === "mark") return l.source;
  return SPARKLE;
}

/** Wallpapers for the Home Screen view, as CSS backgrounds: none of them a photo. */
export const WALLPAPERS: Array<{ id: string; name: string; css: string; dark: boolean }> = [
  { id: "dusk", name: "Dusk", dark: true, css: "radial-gradient(120% 80% at 20% 0%, #ff9d6c 0%, transparent 55%), radial-gradient(100% 70% at 90% 20%, #7a5cff 0%, transparent 60%), linear-gradient(180deg, #35205f, #141228)" },
  { id: "shore", name: "Shore", dark: false, css: "radial-gradient(110% 70% at 80% 0%, #fff3c9 0%, transparent 55%), linear-gradient(180deg, #8fd3ff, #d7f1ea 55%, #f6e8cf)" },
  { id: "moss", name: "Moss", dark: true, css: "radial-gradient(90% 60% at 15% 15%, #b7e07a 0%, transparent 60%), linear-gradient(160deg, #1f5a3c, #0b241c)" },
  { id: "paper", name: "Paper", dark: false, css: "linear-gradient(180deg, #f4f2ee, #e3dfd6)" },
  { id: "ink", name: "Ink", dark: true, css: "linear-gradient(180deg, #17181c, #050506)" },
];
export const wallpaperById = (id: string) => WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
