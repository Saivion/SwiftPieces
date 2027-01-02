// What the studio is made of now: a recipe. You bring a mark, pick one finished style and one colour,
// and the studio builds the whole icon document from those (lib/icon-studio/model.ts), the same way
// every time. Nothing is placed or layered by hand, so every icon a person can reach is one we tuned,
// and every style stays inside what Apple's Icon Composer format holds: what is on screen is what
// the export writes.
import { SPARKLE } from "./library";
import {
  DEFAULT_STUDIO, hexOf, linear, newGroup, newLayer, rgbOf, solid, vary,
  type Fill, type Group, type IconDoc, type Layer, type MarkSource, type ShapeId, type Specular, type Vary,
} from "./model";

/* ---------- colour, in OKLCH: steps in lightness look even whatever the hue ---------- */

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function oklch(hex: string): [number, number, number] {
  const [r, g, b] = rgbOf(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}

function fromOklch(L: number, C: number, h: number): string {
  const rad = (h * Math.PI) / 180;
  // Outside sRGB the colour keeps its lightness and hue and gives up chroma until it fits.
  for (let c = C; ; c *= 0.94) {
    const A = c * Math.cos(rad), B = c * Math.sin(rad);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c < 0.004 || rgb.every((v) => v >= -0.001 && v <= 1.001)) return hexOf(toSrgb(Math.max(0, rgb[0])), toSrgb(Math.max(0, rgb[1])), toSrgb(Math.max(0, rgb[2])));
  }
}

/** A colour moved in lightness (`l`, added), chroma (`c`, multiplied) and hue (`h`, degrees added). */
export function tone(hex: string, by: { l?: number; c?: number; h?: number; to?: number }): string {
  const [L, C, H] = oklch(hex);
  return fromOklch(Math.max(0.04, Math.min(0.985, by.to ?? L + (by.l ?? 0))), C * (by.c ?? 1), H + (by.h ?? 0));
}

/** Which way a hue turns as it falls into shadow: warm colours toward red, cool ones toward blue. Light turns it the other way. */
function turn(hex: string, deg: number): number {
  const h = ((oklch(hex)[2] % 360) + 360) % 360;
  const target = h > 115 && h < 330 ? 268 : h >= 330 ? 380 : 20;
  const d = target - h;
  return Math.sign(d) * Math.min(Math.abs(d), deg);
}
/** The colour in shadow: darker by `l`, its hue turned a little the way shadows turn it. */
export const deep = (hex: string, l: number, deg = 9) => tone(hex, { l: -l, h: turn(hex, deg) });
/** The colour in light: lighter by `l`, its hue turned the other way. */
export const lit = (hex: string, l: number, deg = 7) => tone(hex, { l, h: -turn(hex, deg) });

/* ---------- the recipe ---------- */

export type StyleId = "bold" | "soft" | "night" | "plate" | "disc" | "echo" | "clear" | "duo" | "stack" | "pop" | "tilt" | "halo";

export type Tune = {
  /** The mark's size, 1 as the style draws it. */
  size: number;
  /** How see-through the glass is, 0.5 as the style draws it. */
  glass: number;
  /** How deep the shadows are, 0.5 as the style draws it. */
  shadow: number;
};
export const DEFAULT_TUNE: Tune = { size: 1, glass: 0.5, shadow: 0.5 };

export type Recipe = {
  mark: MarkSource;
  /** An upload drawn in its own colours, not the style's. */
  keepColours?: boolean;
  style: StyleId;
  colour: string;
  tune: Tune;
};

export const COLOURS: Array<{ name: string; hex: string }> = [
  { name: "Blue", hex: "#2f7dff" },
  { name: "Sky", hex: "#19a8f0" },
  { name: "Teal", hex: "#10b5a4" },
  { name: "Green", hex: "#2ebd59" },
  { name: "Lime", hex: "#86c926" },
  { name: "Yellow", hex: "#ffc014" },
  { name: "Orange", hex: "#ff8719" },
  { name: "Red", hex: "#ff4438" },
  { name: "Pink", hex: "#ff3d80" },
  { name: "Purple", hex: "#9b5cff" },
  { name: "Indigo", hex: "#5a5ef5" },
  { name: "Graphite", hex: "#59606e" },
];

export const DEFAULT_RECIPE: Recipe = { mark: SPARKLE, style: "bold", colour: COLOURS[0].hex, tune: DEFAULT_TUNE };

/* ---------- building blocks ---------- */

type GlassOf = Partial<Pick<Group, "specular" | "blur" | "translucency" | "shadow" | "lighting">>;
const glass = (transl: number, blur: number, shadow: "none" | "neutral" | "chromatic", shadowOpacity: number, specular: Specular = "automatic"): GlassOf => ({
  specular: vary(specular), blur: vary(blur), translucency: vary({ on: transl > 0, value: transl }), shadow: vary({ kind: shadow, opacity: shadowOpacity }),
});
/** Flat: drawn as it is, with a shadow at most. */
const flat = (shadow = 0): GlassOf => ({ specular: vary<Specular>("off"), blur: vary(0), translucency: vary({ on: false, value: 0 }), shadow: vary({ kind: shadow ? ("neutral" as const) : ("none" as const), opacity: shadow }) });

/** The tile's ground in the colour: a little lighter and cooler at the top, deeper at the bottom. */
const wash = (c: string): Vary<Fill> => ({ base: linear(lit(c, 0.075), deep(c, 0.075)), dark: linear(tone(c, { to: 0.31, c: 0.5 }), tone(c, { to: 0.15, c: 0.42 })) });
/** A near-white ground carrying a breath of the colour; near-black in Dark. */
const paper = (c: string): Vary<Fill> => ({ base: linear("#ffffff", tone(c, { to: 0.93, c: 0.22 })), dark: linear(tone(c, { to: 0.27, c: 0.16 }), tone(c, { to: 0.13, c: 0.14 })) });
const ink = (c: string): Fill => linear(lit(c, 0.07), deep(c, 0.06));
/** The colour as it holds up on a light tile: a pale one (yellow, lime) is brought down until it reads. */
const onLight = (c: string) => (oklch(c)[0] > 0.74 ? tone(c, { to: 0.74 }) : c);
const WHITE = solid("#ffffff");

type Build = (m: Ctx) => { background: Vary<Fill>; groups: Group[] };
type Ctx = {
  c: string;
  /** The mark, placed; `fill` is replaced by the upload's own colours when they are kept. */
  mark: (fill: Vary<Fill>, scale: number, x?: number, y?: number, over?: Partial<Layer>) => Layer;
  part: (name: string, id: ShapeId, fill: Vary<Fill>, scale: number, x?: number, y?: number, rotate?: number, over?: Partial<Layer>) => Layer;
};

export type Style = { id: StyleId; name: string; hint: string; build: Build };

export const STYLES: Style[] = [
  {
    id: "bold", name: "Bold", hint: "A white glass mark on your colour.",
    build: ({ c, mark }) => ({
      background: wash(c),
      groups: [newGroup("Mark", [mark(vary(WHITE), 1.1)], glass(0.1, 0.5, "neutral", 0.42))],
    }),
  },
  {
    id: "soft", name: "Soft", hint: "Your colour on a quiet light tile.",
    build: ({ c, mark }) => ({
      background: paper(c),
      groups: [newGroup("Mark", [mark({ base: ink(onLight(c)), dark: ink(tone(c, { l: 0.06 })) }, 1.1)], glass(0.06, 0.4, "chromatic", 0.5))],
    }),
  },
  {
    id: "night", name: "Night", hint: "Your colour lit on black.",
    build: ({ c, mark }) => ({
      background: vary(linear(tone(c, { to: 0.24, c: 0.22 }), tone(c, { to: 0.1, c: 0.2 }))),
      groups: [newGroup("Mark", [mark(vary(linear(lit(c, 0.13), deep(c, 0.02))), 1.1)], glass(0.08, 0.4, "chromatic", 0.6))],
    }),
  },
  {
    id: "plate", name: "Plate", hint: "The mark on a frosted glass plate.",
    build: ({ c, mark, part }) => ({
      background: wash(c),
      groups: [
        newGroup("Plate", [part("Plate", "squircle", vary(WHITE), 1.42)], glass(0.62, 0.8, "neutral", 0.4)),
        newGroup("Mark", [mark(vary(WHITE), 0.74)], glass(0.04, 0.3, "neutral", 0.3)),
      ],
    }),
  },
  {
    id: "disc", name: "Disc", hint: "A colour disc on a light tile.",
    build: ({ c, mark, part }) => ({
      background: paper(c),
      groups: [
        newGroup("Disc", [part("Disc", "circle", { base: ink(onLight(c)), dark: ink(c) }, 1.5)], glass(0.05, 0.4, "chromatic", 0.5)),
        newGroup("Mark", [mark(vary(WHITE), 0.72)], glass(0.06, 0.3, "neutral", 0.3)),
      ],
    }),
  },
  {
    id: "echo", name: "Echo", hint: "The mark over a soft copy of itself.",
    build: ({ c, mark }) => ({
      background: wash(c),
      groups: [
        newGroup("Echo", [mark(vary(WHITE), 1.02, -0.052, -0.052, { name: "Echo" })], glass(0.72, 0.5, "none", 0)),
        newGroup("Mark", [mark(vary(WHITE), 1.02, 0.045, 0.045)], glass(0.1, 0.5, "neutral", 0.42)),
      ],
    }),
  },
  {
    id: "clear", name: "Clear", hint: "Clear glass, tone on tone.",
    build: ({ c, mark }) => ({
      background: wash(c),
      groups: [newGroup("Mark", [mark(vary(solid(tone(c, { l: 0.2, c: 0.55 }))), 1.12)], glass(0.66, 0.35, "chromatic", 0.55, "inside"))],
    }),
  },
  {
    id: "duo", name: "Duo", hint: "Two colours meeting on the diagonal.",
    build: ({ c, mark }) => ({
      background: { base: linear(tone(c, { l: 0.07, h: -34 }), tone(c, { l: -0.01, h: 22 }), 145), dark: linear(tone(c, { to: 0.33, c: 0.55, h: -34 }), tone(c, { to: 0.16, c: 0.5, h: 22 }), 145) },
      groups: [newGroup("Mark", [mark(vary(WHITE), 1.1)], glass(0.1, 0.5, "chromatic", 0.45))],
    }),
  },
  {
    id: "stack", name: "Stack", hint: "Three glass plates, the mark on the front one.",
    build: ({ c, mark, part }) => ({
      background: wash(c),
      groups: [
        newGroup("Plates", [part("Back plate", "plate", vary(WHITE), 1.1, -0.0, -0.215), part("Middle plate", "plate", vary(WHITE), 1.29, 0, -0.075), part("Front plate", "plate", vary(WHITE), 1.5, 0, 0.085)], glass(0.74, 0.75, "neutral", 0.36)),
        newGroup("Mark", [mark(vary(WHITE), 0.66, 0, 0.085)], glass(0.04, 0.3, "neutral", 0.28)),
      ],
    }),
  },
  {
    id: "pop", name: "Pop", hint: "A flat print with an offset shadow.",
    build: ({ c, mark }) => ({
      background: { base: solid(tone(c, { to: 0.955, c: 0.26, h: 40 })), dark: solid(tone(c, { to: 0.2, c: 0.25 })) },
      groups: [
        newGroup("Shadow", [mark({ base: solid(deep(onLight(c), 0.26, 16)), dark: solid(tone(c, { to: 0.34, c: 0.7 })) }, 1.04, 0.036, 0.036, { name: "Shadow", glass: false })], flat()),
        newGroup("Mark", [mark({ base: solid(onLight(c)), dark: solid(c) }, 1.04, -0.02, -0.02, { glass: false })], flat()),
      ],
    }),
  },
  {
    id: "tilt", name: "Tilt", hint: "A turned card under the mark.",
    build: ({ c, mark, part }) => ({
      background: wash(c),
      groups: [
        newGroup("Card", [part("Card", "squircle", { base: solid(deep(c, 0.17, 14)), dark: solid(c) }, 1.3, 0.015, 0.02, -12)], glass(0.12, 0.4, "neutral", 0.34)),
        newGroup("Mark", [mark(vary(WHITE), 0.78)], glass(0.06, 0.3, "neutral", 0.36)),
      ],
    }),
  },
  {
    id: "halo", name: "Halo", hint: "A ring of glass around the mark.",
    build: ({ c, mark, part }) => ({
      background: wash(c),
      groups: [
        newGroup("Halo", [part("Halo", "ring", vary(WHITE), 1.62)], glass(0.7, 0.6, "neutral", 0.3)),
        newGroup("Mark", [mark(vary(WHITE), 0.66)], glass(0.08, 0.4, "neutral", 0.36)),
      ],
    }),
  },
];
export const styleById = (id: string | undefined) => STYLES.find((s) => s.id === id) ?? STYLES[0];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const isHex = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);

/** A recipe read back from storage, with anything missing or out of range put right. */
export function cleanRecipe(r: Partial<Recipe> | null | undefined, mark?: MarkSource): Recipe {
  const t = r?.tune;
  return {
    mark: r?.mark ?? mark ?? SPARKLE,
    keepColours: !!r?.keepColours,
    style: styleById(r?.style).id,
    colour: isHex(r?.colour) ? r.colour.toLowerCase() : DEFAULT_RECIPE.colour,
    tune: { size: clamp(Number(t?.size) || 1, 0.6, 1.4), glass: clamp(Number.isFinite(Number(t?.glass)) ? Number(t?.glass) : 0.5, 0, 1), shadow: clamp(Number.isFinite(Number(t?.shadow)) ? Number(t?.shadow) : 0.5, 0, 1) },
  };
}

/** The whole icon, built from its recipe. The same recipe always builds the same document, ids included. */
export function buildIcon(name: string, recipe: Recipe, preview?: IconDoc["preview"]): IconDoc & { recipe: Recipe } {
  const r = cleanRecipe(recipe);
  const kept = r.keepColours && r.mark.kind === "upload";
  const ctx: Ctx = {
    c: r.colour,
    mark: (fill, scale, x = 0, y = 0, over = {}) => newLayer("Mark", r.mark, "artwork", { role: "mark", fill: kept && over.name === undefined ? { base: "artwork" } : fill, position: { x, y, scale: scale * r.tune.size }, ...over }),
    part: (label, id, fill, scale, x = 0, y = 0, rotate = 0, over = {}) => newLayer(label, { kind: "shape", id }, "artwork", { role: "part", fill, position: { x, y, scale, rotate }, ...over }),
  };
  const built = styleById(r.style).build(ctx);
  const kg = r.tune.glass * 2, ks = r.tune.shadow * 2;
  let n = 0;
  const groups = built.groups.map((g, gi) => ({
    ...g,
    id: `g${gi + 1}`,
    translucency: vary({ ...g.translucency.base, value: clamp(g.translucency.base.value * kg, 0, 0.95) }),
    shadow: vary({ ...g.shadow.base, opacity: clamp(g.shadow.base.opacity * ks, 0, 1) }),
    layers: g.layers.map((l) => ({ ...l, id: `l${++n}` })),
  }));
  return {
    v: 1, name, background: built.background, groups, studio: DEFAULT_STUDIO, variants: [],
    platforms: { squares: true, circles: false },
    preview: preview ?? { tint: "#3d8bff", wallpaper: "dusk", os: 26 },
    look: r.style,
    recipe: r,
  };
}

/** A sentence for a colour the palette has no name for. */
export const colourName = (hex: string) => COLOURS.find((c) => c.hex === hex.toLowerCase())?.name ?? "Custom";
