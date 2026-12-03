// App Icon Studio's document: one icon, kept close to Apple's icon.json (groups of layers, each
// property able to differ in the Dark and Mono annotations), plus what the studio adds on top:
// effects past Apple's format, a family of variants, and preview-only settings.

/** A value with optional Dark and Mono versions: icon.json's `<prop>-specializations`. */
export type Vary<T> = { base: T; dark?: T; mono?: T };
export type Appearance = "base" | "dark" | "mono";
export const pick = <T,>(v: Vary<T>, a: Appearance): T => (a === "base" ? v.base : v[a] ?? v.base);
export const vary = <T,>(base: T): Vary<T> => ({ base });

/** The six ways the system draws an icon. Clear and Tinted are drawn from the Mono annotation. */
export type Rendition = "default" | "dark" | "clear-light" | "clear-dark" | "tinted-light" | "tinted-dark";
export const RENDITIONS: Array<{ id: Rendition; name: string; short: string; appearance: Appearance }> = [
  { id: "default", name: "Default", short: "Default", appearance: "base" },
  { id: "dark", name: "Dark", short: "Dark", appearance: "dark" },
  { id: "clear-light", name: "Clear, light", short: "Clear", appearance: "mono" },
  { id: "clear-dark", name: "Clear, dark", short: "Clear dark", appearance: "mono" },
  { id: "tinted-light", name: "Tinted, light", short: "Tinted", appearance: "mono" },
  { id: "tinted-dark", name: "Tinted, dark", short: "Tinted dark", appearance: "mono" },
];
export const appearanceOf = (r: Rendition): Appearance => RENDITIONS.find((x) => x.id === r)!.appearance;

export type Fill = { kind: "solid"; color: string } | { kind: "linear"; from: string; to: string; angle: number };
export const solid = (color: string): Fill => ({ kind: "solid", color });
export const linear = (from: string, to: string, angle = 180): Fill => ({ kind: "linear", from, to, angle });

/** Where a layer's art comes from. A glyph carries its own path, so a document draws without the library. */
export type MarkSource =
  | { kind: "upload"; asset: string; mime: "image/svg+xml" | "image/png" | "image/jpeg" | "image/webp" }
  | { kind: "glyph"; id: string; d: string }
  | { kind: "shape"; id: ShapeId }
  | { kind: "monogram"; text: string; font: string; weight: number };

export type ShapeId = "circle" | "squircle" | "plate" | "petal" | "ring" | "pill" | "dot" | "blob";

/** What a layer is to its arrangement: the mark follows the Mark tab; the rest are the arrangement's own parts. */
export type Role = "mark" | "part";

export type Place = { x: number; y: number; scale: number; rotate?: number };

export type Layer = {
  id: string;
  name: string;
  role: Role;
  source: MarkSource;
  /** "artwork" keeps an upload's own colours. */
  fill: Vary<Fill | "artwork">;
  opacity: Vary<number>;
  blend?: "normal" | "plus-lighter" | "multiply" | "screen";
  /** Whether the system draws this layer as Liquid Glass. */
  glass: boolean;
  /** Offset from the centre as a share of the canvas, and size (1 fills Apple's inner grid box). */
  position: Place;
  hidden?: Vary<boolean>;
};

export type Specular = "off" | "automatic" | "inside" | "outside";

export type Group = {
  id: string;
  name: string;
  /** Back to front. */
  layers: Layer[];
  lighting: "individual" | "combined";
  specular: Vary<Specular>;
  blur: Vary<number>;
  refraction: Vary<{ on: boolean; strength: number; height: number }>;
  translucency: Vary<{ on: boolean; value: number }>;
  shadow: Vary<{ kind: "none" | "neutral" | "chromatic"; opacity: number }>;
  opacity: Vary<number>;
};

/** Effects past Apple's format. Each leaves the studio its own way (STUDIO_ROUTE). */
export type Studio = {
  dispersion: Vary<number>;
  glow: Vary<{ amount: number; color?: string }>;
  highlight: Vary<{ width: number; strength: number }>;
  grain: Vary<number>;
};
/** How a studio effect reaches an export: baked into a plain PNG layer inside the .icon, or only drawn into flat images. */
export const STUDIO_ROUTE = { dispersion: "bake", glow: "bake", highlight: "bake", grain: "flat" } as const;
export type StudioKey = keyof typeof STUDIO_ROUTE;

/** An alternate icon: the same layers with some colours, or the mark, changed. */
export type Variant = {
  id: string;
  name: string;
  background?: Vary<Fill>;
  /** Layer id → its fill in this variant. */
  fills?: Record<string, Fill>;
  /** A different mark for every mark layer. */
  mark?: MarkSource;
};

export type Platform = "ios" | "watchos";

export type IconDoc = {
  v: 1;
  name: string;
  background: Vary<Fill>;
  /** Back to front. Apple's format holds at most MAX_GROUPS. */
  groups: Group[];
  studio: Studio;
  variants: Variant[];
  arrangement?: ArrangementId;
  look?: string;
  /** What the studio built this icon from (lib/icon-studio/styles.ts). Older icons have none. */
  recipe?: import("./styles").Recipe;
  /** Square for iPhone, iPad and Mac; a circle for Apple Watch. */
  platforms: { squares: boolean; circles: boolean };
  /** Preview only: never written to an export. */
  preview: { tint: string; wallpaper: string; os: 26 | 27 };
};

export type ArrangementId = "centered" | "offset-pair" | "stack" | "lens" | "petals" | "plate" | "badge";

export const MAX_GROUPS = 4;
export const CANVAS = 1024;
/** Apple Watch icons are drawn on a 1088 canvas under a circular mask. */
export const WATCH_CANVAS = 1088;
/** A layer at scale 1 fits this share of the canvas: the grid's inner box. */
export const ART_BOX = 0.52;

export const newId = () => Math.random().toString(36).slice(2, 10);

export const DEFAULT_STUDIO: Studio = { dispersion: vary(0), glow: vary({ amount: 0 }), highlight: vary({ width: 1, strength: 1 }), grain: vary(0) };

export function newGroup(name: string, layers: Layer[], over: Partial<Group> = {}): Group {
  return {
    id: newId(), name, layers, lighting: "individual",
    specular: vary<Specular>("automatic"), blur: vary(0.5), refraction: vary({ on: false, strength: 0.5, height: 0.5 }),
    translucency: vary({ on: true, value: 0.4 }), shadow: vary({ kind: "neutral" as const, opacity: 0.5 }), opacity: vary(1),
    ...over,
  };
}

export function newLayer(name: string, source: MarkSource, fill: Fill | "artwork", over: Partial<Layer> = {}): Layer {
  return { id: newId(), name, role: "mark", source, fill: vary(fill), opacity: vary(1), glass: true, position: { x: 0, y: 0, scale: 1 }, ...over };
}

/* ---------- colour ---------- */

export function rgbOf(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return Number.isFinite(n) ? [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] : [0, 0, 0];
}
export const hexOf = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("")}`;
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** Relative luminance, 0 to 1. */
export const luminance = (hex: string) => {
  const [r, g, b] = rgbOf(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
/** WCAG contrast between two colours, 1 to 21. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
export function mix(a: string, b: string, t: number) {
  const x = rgbOf(a), y = rgbOf(b);
  return hexOf(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}
export const fillColors = (f: Fill): [string, string] => (f.kind === "solid" ? [f.color, f.color] : [f.from, f.to]);
/** One colour standing for a fill: its middle. */
export const fillMid = (f: Fill | "artwork") => (f === "artwork" ? "#808080" : f.kind === "solid" ? f.color : mix(f.from, f.to, 0.5));
const mapFill = (f: Fill, fn: (c: string) => string): Fill => (f.kind === "solid" ? solid(fn(f.color)) : { ...f, from: fn(f.from), to: fn(f.to) });

/** The Dark background the system would reach on its own: the same hue, pulled down toward black. */
export const autoDark = (f: Fill): Fill => mapFill(f, (c) => mix(mix(c, "#000000", 0.78), "#101114", 0.35));

/** icon.json's colour string: display-p3 components. (Edited as sRGB; the gamut mapping is the identity for in-gamut colours' appearance within a rounding step, so the hex is converted, not reinterpreted.) */
export function p3(hex: string, alpha = 1): string {
  const [r, g, b] = rgbOf(hex).map(lin);
  // Linear sRGB → linear Display P3.
  const m = [
    0.8224621 * r + 0.177538 * g + 0 * b,
    0.0331941 * r + 0.9668058 * g + 0 * b,
    0.0170827 * r + 0.0723974 * g + 0.9105199 * b,
  ];
  const enc = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  return `display-p3:${m.map((c) => enc(Math.max(0, Math.min(1, c))).toFixed(5)).join(",")},${alpha.toFixed(5)}`;
}

/* ---------- resolving a document for one rendition ---------- */

export type RLayer = { id: string; source: MarkSource; fill: Fill | "artwork"; opacity: number; blend: NonNullable<Layer["blend"]>; glass: boolean; position: Place };
export type RGroup = {
  id: string; layers: RLayer[]; lighting: Group["lighting"]; specular: Specular; blur: number;
  refraction: { on: boolean; strength: number; height: number }; translucency: { on: boolean; value: number };
  shadow: { kind: "none" | "neutral" | "chromatic"; opacity: number }; opacity: number;
};
export type Resolved = {
  rendition: Rendition;
  /** What sits behind the layers. Clear renditions let what is behind the icon through. */
  background: { from: string; to: string; angle: number; alpha: number };
  groups: RGroup[];
  studio: { dispersion: number; glow: number; glowColor: string | null; hlWidth: number; hlStrength: number; grain: number };
  /** Layers are drawn as greys (Mono), then mapped: `ink` over the background. */
  mono: null | { ink: string };
  os: 26 | 27;
};

export type Fidelity = "studio" | "native";

/** Applies a variant's changes: the same document with its colours, or its mark, swapped. */
export function applyVariant(doc: IconDoc, variant: Variant | null | undefined): IconDoc {
  if (!variant) return doc;
  return {
    ...doc,
    background: variant.background ?? doc.background,
    groups: doc.groups.map((g) => ({
      ...g,
      layers: g.layers.map((l) => {
        const fill = variant.fills?.[l.id];
        const source = variant.mark && l.role === "mark" ? variant.mark : l.source;
        return fill || source !== l.source ? { ...l, source, fill: fill ? { ...l.fill, base: fill } : l.fill } : l;
      }),
    })),
  };
}

/** The grey a layer is in Mono when it has no Mono fill of its own: the front layer white, each one behind it a clear step darker. */
export function autoMono(fill: Fill | "artwork", depth: number, count: number): Fill {
  // Evenly spaced, so overlapping layers never share a grey; never below a visible one.
  const back = count - 1 - depth;
  const v = count <= 1 ? 1 : Math.max(0.42, 1 - back * Math.min(0.22, 0.58 / (count - 1)));
  return solid(hexOf(v, v, v));
}

export function resolve(doc: IconDoc, rendition: Rendition, fidelity: Fidelity = "studio"): Resolved {
  const a = appearanceOf(rendition);
  const bgFill = a === "dark" ? doc.background.dark ?? autoDark(doc.background.base) : doc.background.base;
  const tint = doc.preview.tint;
  let background: Resolved["background"];
  let mono: Resolved["mono"] = null;
  if (a !== "mono") {
    const [from, to] = fillColors(bgFill);
    background = { from, to, angle: bgFill.kind === "linear" ? bgFill.angle : 180, alpha: 1 };
  } else if (rendition === "clear-light") {
    background = { from: "#ffffff", to: "#eef0f4", angle: 180, alpha: 0.34 };
    mono = { ink: "#ffffff" };
  } else if (rendition === "clear-dark") {
    background = { from: "#30323a", to: "#101116", angle: 180, alpha: 0.52 };
    mono = { ink: "#f4f5f8" };
  } else if (rendition === "tinted-light") {
    background = { from: mix(tint, "#ffffff", 0.3), to: mix(tint, "#000000", 0.12), angle: 180, alpha: 0.9 };
    mono = { ink: "#ffffff" };
  } else {
    background = { from: "#2c2d33", to: "#0b0b0e", angle: 180, alpha: 1 };
    mono = { ink: mix(tint, "#ffffff", 0.18) };
  }
  const all = doc.groups.flatMap((g) => g.layers);
  const groups: RGroup[] = doc.groups.map((g) => ({
    id: g.id,
    lighting: g.lighting,
    specular: pick(g.specular, a),
    blur: pick(g.blur, a),
    refraction: doc.preview.os === 26 ? { ...pick(g.refraction, a), on: false } : pick(g.refraction, a),
    translucency: pick(g.translucency, a),
    shadow: pick(g.shadow, a),
    opacity: pick(g.opacity, a),
    layers: g.layers
      .filter((l) => !(l.hidden ? pick(l.hidden, a) : false))
      .map((l) => ({
        id: l.id,
        source: l.source,
        fill: a === "mono" ? l.fill.mono ?? autoMono(l.fill.base, all.indexOf(l), all.length) : a === "dark" ? l.fill.dark ?? l.fill.base : l.fill.base,
        opacity: pick(l.opacity, a),
        blend: l.blend ?? "normal",
        glass: l.glass,
        position: l.position,
      })),
  }));
  const s = doc.studio;
  const native = fidelity === "native";
  // In Mono, coloured fringes and glows are left out: the annotation is luminance only.
  const colourless = a === "mono";
  return {
    rendition,
    background,
    groups,
    mono,
    os: doc.preview.os,
    studio: {
      dispersion: native || colourless ? 0 : pick(s.dispersion, a),
      glow: native || colourless ? 0 : pick(s.glow, a).amount,
      glowColor: pick(s.glow, a).color ?? null,
      hlWidth: native ? 1 : pick(s.highlight, a).width,
      hlStrength: native ? 1 : pick(s.highlight, a).strength,
      grain: native ? 0 : pick(s.grain, a),
    },
  };
}

/** Whether a studio effect is doing anything in the document. */
export const studioInUse = (doc: IconDoc): Record<StudioKey, boolean> => ({
  dispersion: doc.studio.dispersion.base > 0.01,
  glow: doc.studio.glow.base.amount > 0.01,
  highlight: Math.abs(doc.studio.highlight.base.width - 1) > 0.02 || Math.abs(doc.studio.highlight.base.strength - 1) > 0.02,
  grain: doc.studio.grain.base > 0.01,
});

/** Whether the icon uses what only the newest Xcode writes (refraction, Inside/Outside highlights). */
export const needsNewestXcode = (doc: IconDoc) => doc.groups.some((g) => g.refraction.base.on || g.specular.base === "inside" || g.specular.base === "outside");

/** Every upload the document (and its variants) names. */
export function assetsOf(doc: IconDoc): string[] {
  const ids = new Set<string>();
  for (const g of doc.groups) for (const l of g.layers) if (l.source.kind === "upload") ids.add(l.source.asset);
  for (const v of doc.variants) if (v.mark?.kind === "upload") ids.add(v.mark.asset);
  return [...ids];
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app-icon";
/** A Swift-safe asset name: "My App" → "MyApp". */
export const assetName = (s: string) => s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : "")).replace(/^[^A-Za-z]+/, "").replace(/^./, (c) => c.toUpperCase()) || "Icon";
