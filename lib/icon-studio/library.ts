// What the studio composes with: plain shapes, the arrangements that place a mark on Apple's grid,
// drawn multi-part scenes, the Looks that dress the layers, and the sample icon a first visit opens.
// Glyphs load on demand from /icon-studio/glyphs.json (Phosphor Icons, Fill weight, MIT).
import {
  DEFAULT_STUDIO, linear, newGroup, newId, newLayer, solid, vary,
  type ArrangementId, type Fill, type Group, type IconDoc, type Layer, type MarkSource, type ShapeId, type Specular, type Studio, type Vary,
} from "./model";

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

/* ---------- arrangements ---------- */

const shape = (id: ShapeId): MarkSource => ({ kind: "shape", id });
const part = (name: string, id: ShapeId, x: number, y: number, scale: number, rotate = 0, over: Partial<Layer> = {}) =>
  newLayer(name, shape(id), solid("#ffffff"), { role: "part", position: { x, y, scale, rotate }, ...over });
const markAt = (source: MarkSource, x: number, y: number, scale: number, over: Partial<Layer> = {}) =>
  newLayer("Mark", source, solid("#ffffff"), { role: "mark", position: { x, y, scale }, ...over });

export const ARRANGEMENTS: Array<{ id: ArrangementId; name: string; hint: string; build: (mark: MarkSource) => Group[] }> = [
  {
    id: "centered", name: "Centered", hint: "The mark alone, on the grid's centre.",
    build: (m) => [newGroup("Mark", [markAt(m, 0, 0, 1.08)])],
  },
  {
    id: "offset-pair", name: "Offset pair", hint: "The mark over a soft copy of itself, for depth.",
    build: (m) => [
      newGroup("Echo", [markAt(m, -0.055, -0.055, 1.02, { name: "Echo" })], { translucency: vary({ on: true, value: 0.75 }), shadow: vary({ kind: "none" as const, opacity: 0 }) }),
      newGroup("Mark", [markAt(m, 0.045, 0.045, 1.02)]),
    ],
  },
  {
    id: "stack", name: "Stack of three", hint: "Three plates fanned out, the mark on the front one.",
    build: (m) => [
      newGroup("Plates", [part("Back plate", "plate", -0.04, -0.2, 1.12), part("Middle plate", "plate", 0, -0.065, 1.3), part("Front plate", "plate", 0, 0.085, 1.5)], { translucency: vary({ on: true, value: 0.55 }) }),
      newGroup("Mark", [markAt(m, 0, 0.085, 0.7)]),
    ],
  },
  {
    id: "lens", name: "Lens", hint: "A glass disc that bends the mark behind it.",
    build: (m) => [
      newGroup("Mark", [markAt(m, 0, 0, 1.1, { glass: false })], { shadow: vary({ kind: "none" as const, opacity: 0 }), specular: vary<Specular>("off"), translucency: vary({ on: false, value: 0 }) }),
      newGroup("Lens", [part("Lens", "circle", 0.11, 0.1, 0.98)], { translucency: vary({ on: true, value: 0.92 }), blur: vary(0.12), refraction: vary({ on: true, strength: 0.9, height: 0.7 }), specular: vary<Specular>("inside") }),
    ],
  },
  {
    id: "petals", name: "Petals", hint: "Six petals turning about the centre. No mark needed.",
    build: () => [
      newGroup("Petals", [0, 1, 2, 3, 4, 5].map((i) => part(`Petal ${i + 1}`, "petal", 0, 0, 1.5, i * 60)), { translucency: vary({ on: true, value: 0.6 }), shadow: vary({ kind: "chromatic" as const, opacity: 0.45 }) }),
    ],
  },
  {
    id: "plate", name: "Plate", hint: "A glass plate carrying the mark or a monogram.",
    build: (m) => [
      newGroup("Plate", [part("Plate", "squircle", 0, 0, 1.36)], { translucency: vary({ on: true, value: 0.5 }) }),
      newGroup("Mark", [markAt(m, 0, 0, 0.7)]),
    ],
  },
  {
    id: "badge", name: "Corner badge", hint: "The mark with a small badge at its corner.",
    build: (m) => [
      newGroup("Mark", [markAt(m, -0.03, -0.03, 1.04)]),
      newGroup("Badge", [part("Badge", "dot", 0.2, 0.2, 0.92)], { translucency: vary({ on: true, value: 0.2 }) }),
    ],
  },
];
export const arrangementById = (id: ArrangementId | undefined) => ARRANGEMENTS.find((a) => a.id === id) ?? ARRANGEMENTS[0];

/* ---------- scenes: drawn multi-part marks ---------- */

type ScenePart = { name: string; d: string; x?: number; y?: number; scale?: number; rotate?: number; group?: number };
export type Scene = { id: string; name: string; parts: ScenePart[] };
const circle = (cx: number, cy: number, r: number) => `M${cx},${cy - r}a${r},${r},0,1,1,0,${r * 2}a${r},${r},0,1,1,0,${-r * 2}Z`;
const round = (x: number, y: number, w: number, h: number, r: number) => `M${x + r},${y}H${x + w - r}a${r},${r},0,0,1,${r},${r}V${y + h - r}a${r},${r},0,0,1,${-r},${r}H${x + r}a${r},${r},0,0,1,${-r},${-r}V${y + r}a${r},${r},0,0,1,${r},${-r}Z`;

/** Twelve scenes drawn for the studio: each part is its own layer, grouped back to front. */
export const SCENES: Scene[] = [
  { id: "sunrise", name: "Sunrise", parts: [{ name: "Sun", d: circle(128, 112, 60) }, { name: "Far hill", d: "M0,176C52,120,108,128,152,160C190,134,226,140,256,168V256H0Z", group: 1 }, { name: "Near hill", d: "M0,212C60,172,128,176,176,204C206,190,234,192,256,204V256H0Z", group: 2 }] },
  { id: "orbit", name: "Orbit", parts: [{ name: "Planet", d: circle(128, 128, 64) }, { name: "Ring", d: "M128,96C208,96,248,112,248,128S208,160,128,160,8,144,8,128,48,96,128,96ZM128,112C70,112,40,122,40,128S70,144,128,144,216,134,216,128,186,112,128,112Z", rotate: -18, group: 1 }, { name: "Moon", d: circle(206, 58, 20), group: 2 }] },
  { id: "peaks", name: "Peaks", parts: [{ name: "Moon", d: circle(186, 70, 26) }, { name: "Back peak", d: "M24,216,108,72a10,10,0,0,1,17,0L208,216Z", x: 0.06, group: 1 }, { name: "Front peak", d: "M8,224,74,116a10,10,0,0,1,17,0L156,224Z", group: 2 }] },
  { id: "waves", name: "Waves", parts: [{ name: "Far wave", d: "M0,96C40,64,88,64,128,96S216,128,256,96V256H0Z" }, { name: "Mid wave", d: "M0,144C40,112,88,112,128,144S216,176,256,144V256H0Z", group: 1 }, { name: "Near wave", d: "M0,192C40,160,88,160,128,192S216,224,256,192V256H0Z", group: 2 }] },
  { id: "bloom", name: "Bloom", parts: [...[0, 1, 2, 3, 4].map((i) => ({ name: `Petal ${i + 1}`, d: "M128,128C92,104,92,52,128,24C164,52,164,104,128,128Z", rotate: i * 72, scale: 1.25 })), { name: "Heart", d: circle(128, 128, 26), group: 1 }] },
  { id: "layers", name: "Layers", parts: [{ name: "Bottom sheet", d: "M128,132,232,180,128,228,24,180Z" }, { name: "Middle sheet", d: "M128,84,232,132,128,180,24,132Z", group: 1 }, { name: "Top sheet", d: "M128,36,232,84,128,132,24,84Z", group: 2 }] },
  { id: "talk", name: "Talk", parts: [{ name: "Back bubble", d: "M96,36H204a36,36,0,0,1,36,36v60a36,36,0,0,1-36,36H190l-8,26-34-26H96a36,36,0,0,1-36-36V72A36,36,0,0,1,96,36Z" }, { name: "Front bubble", d: "M52,92H148a36,36,0,0,1,36,36v48a36,36,0,0,1-36,36H100l-36,28,2-28H52a36,36,0,0,1-36-36V128A36,36,0,0,1,52,92Z", group: 1 }] },
  { id: "eclipse", name: "Eclipse", parts: [{ name: "Back disc", d: circle(104, 112, 76) }, { name: "Front disc", d: circle(156, 148, 68), group: 1 }, { name: "Star", d: "M204,36l7,19,19,7-19,7-7,19-7-19-19-7,19-7Z", group: 2 }] },
  { id: "rings", name: "Rings", parts: [{ name: "Left ring", d: `${circle(88, 104, 60)}${"M88,68a36,36,0,1,0,0,72a36,36,0,1,0,0-72Z"}` }, { name: "Right ring", d: `${circle(168, 104, 60)}${"M168,68a36,36,0,1,0,0,72a36,36,0,1,0,0-72Z"}`, group: 1 }, { name: "Lower ring", d: `${circle(128, 164, 60)}${"M128,128a36,36,0,1,0,0,72a36,36,0,1,0,0-72Z"}`, group: 2 }] },
  { id: "guard", name: "Guard", parts: [{ name: "Shield", d: "M128,20,220,52v68c0,58-38,98-92,118C74,218,36,178,36,120V52Z" }, { name: "Tick", d: "M92,128a12,12,0,0,1,17-17l14,14,34-36a12,12,0,0,1,17,17l-42,45a12,12,0,0,1-17,0Z", group: 1 }] },
  { id: "note", name: "Note", parts: [{ name: "Back card", d: round(60, 28, 152, 184, 28), rotate: 9 }, { name: "Front card", d: round(44, 44, 152, 184, 28), rotate: -5, group: 1 }, { name: "Lines", d: `${round(72, 88, 96, 16, 8)}${round(72, 124, 96, 16, 8)}${round(72, 160, 56, 16, 8)}`, rotate: -5, group: 2 }] },
  { id: "spark", name: "Spark", parts: [{ name: "Disc", d: circle(128, 128, 104) }, { name: "Bolt", d: "M150,40,76,140a6,6,0,0,0,5,10h40l-14,66,74-100a6,6,0,0,0-5-10H136Z", group: 1 }] },
];

/** A scene as groups: one per `group` index, at most four. */
export function buildScene(scene: Scene): Group[] {
  const groups: Group[] = [];
  for (const p of scene.parts) {
    const i = p.group ?? 0;
    groups[i] ??= newGroup(p.name, []);
    groups[i].layers.push(newLayer(p.name, { kind: "glyph", id: `scene:${scene.id}`, d: p.d }, solid("#ffffff"), { role: "part", position: { x: p.x ?? 0, y: p.y ?? 0, scale: p.scale ?? 1.5, rotate: p.rotate } }));
  }
  return groups.filter(Boolean).map((g) => (g.layers.length > 1 ? { ...g, name: g.layers[0].name.replace(/ \d+$/, "s") } : g));
}

/* ---------- looks ---------- */

type GlassPatch = Partial<Pick<Group, "specular" | "blur" | "refraction" | "translucency" | "shadow">>;
export type Look = {
  id: string;
  name: string;
  hint: string;
  background: Vary<Fill>;
  /** Layer fills, front to back; the last repeats for anything deeper. */
  inks: Fill[];
  /** The same in Dark, when the default would not hold up. */
  darkInks?: Fill[];
  /** Glass for the groups, front to back; the last repeats. */
  glass: GlassPatch[];
  studio: Studio;
};

const studio = (o: { dispersion?: number; glow?: number; width?: number; strength?: number; grain?: number } = {}): Studio => ({
  dispersion: vary(o.dispersion ?? 0), glow: vary({ amount: o.glow ?? 0 }), highlight: vary({ width: o.width ?? 1, strength: o.strength ?? 1 }), grain: vary(o.grain ?? 0),
});
const glass = (specular: Specular, blur: number, transl: number, shadow: "none" | "neutral" | "chromatic", shadowOpacity: number, refr?: [number, number]): GlassPatch => ({
  specular: vary(specular), blur: vary(blur), translucency: vary({ on: transl > 0, value: transl }), shadow: vary({ kind: shadow, opacity: shadowOpacity }),
  refraction: vary({ on: !!refr, strength: refr?.[0] ?? 0.5, height: refr?.[1] ?? 0.5 }),
});

export const LOOKS: Look[] = [
  {
    id: "frosted", name: "Frosted", hint: "Milky glass over a clear sky.",
    background: vary(linear("#5aa9ff", "#1f5cf0")),
    inks: [solid("#ffffff"), solid("#e3efff"), solid("#b9d5ff"), solid("#8fbaff")],
    glass: [glass("automatic", 0.7, 0.35, "neutral", 0.45), glass("automatic", 0.75, 0.6, "neutral", 0.4)],
    studio: studio({ grain: 0.18 }),
  },
  {
    id: "clear-stack", name: "Clear stack", hint: "Water-clear layers that bend what is under them.",
    background: { base: linear("#f6f7f9", "#d4d9e2"), dark: linear("#2b2e36", "#0e0f13") },
    inks: [solid("#16181d"), solid("#ffffff"), solid("#f1f3f7"), solid("#e2e6ee")],
    darkInks: [solid("#ffffff"), solid("#b9bfcc"), solid("#8d94a3"), solid("#6a7080")],
    glass: [glass("automatic", 0.2, 0.2, "neutral", 0.35), glass("inside", 0.25, 0.88, "neutral", 0.35, [0.6, 0.5])],
    studio: studio(),
  },
  {
    id: "lens", name: "Lens", hint: "Warm light through a thick lens.",
    background: vary(linear("#ffb45e", "#ff4f3a")),
    inks: [solid("#fff6ea"), solid("#ffe1c4"), solid("#ffc79a"), solid("#ffab7a")],
    glass: [glass("inside", 0.18, 0.8, "chromatic", 0.5, [0.9, 0.7]), glass("automatic", 0.3, 0.3, "neutral", 0.3)],
    studio: studio({ dispersion: 0.3, width: 1.3 }),
  },
  {
    id: "petals", name: "Petals", hint: "Bright overlapping colour, like stained glass.",
    background: { base: linear("#ffffff", "#eceaf6"), dark: linear("#22212b", "#0c0b11") },
    inks: [solid("#ff4f87"), solid("#ff9838"), solid("#ffd335"), solid("#35c98a"), solid("#2f9bff"), solid("#9164ff")],
    glass: [glass("automatic", 0.35, 0.62, "chromatic", 0.5)],
    studio: studio({ glow: 0.2 }),
  },
  {
    id: "ink", name: "Ink", hint: "Black lacquer with a hard highlight.",
    background: vary(linear("#1b1c20", "#000000")),
    inks: [solid("#ffffff"), solid("#9a9ca4"), solid("#56585f"), solid("#33353a")],
    glass: [glass("inside", 0.3, 0.12, "neutral", 0.7), glass("inside", 0.4, 0.3, "neutral", 0.6)],
    studio: studio({ strength: 1.25, width: 0.8 }),
  },
  {
    id: "chromatic", name: "Chromatic", hint: "Split light and a soft glow, past Apple's own controls.",
    background: vary(linear("#3b1a78", "#12092e")),
    inks: [solid("#ffffff"), solid("#ff7fdc"), solid("#74d4ff"), solid("#b79bff")],
    glass: [glass("outside", 0.3, 0.55, "chromatic", 0.7, [0.7, 0.6])],
    studio: studio({ dispersion: 0.8, glow: 0.55, width: 1.4, strength: 1.2 }),
  },
  {
    id: "solid", name: "Solid classic", hint: "A flat mark on a bold tile, glass kept quiet.",
    background: vary(linear("#3ad36b", "#0a9a41")),
    inks: [solid("#ffffff"), solid("#a9ebc0"), solid("#84dfa3"), solid("#62d189")],
    glass: [glass("automatic", 0, 0, "neutral", 0.3)],
    studio: studio(),
  },
  {
    id: "mono", name: "Monochrome", hint: "Greys only: the safest start for Tinted and Clear.",
    background: { base: linear("#eeeef0", "#c8c8ce"), dark: linear("#2a2a2e", "#0d0d0f") },
    inks: [solid("#1a1a1c"), solid("#55555b"), solid("#86868d"), solid("#a9a9b0")],
    darkInks: [solid("#ffffff"), solid("#b4b4bb"), solid("#84848b"), solid("#5e5e64")],
    glass: [glass("automatic", 0.4, 0.25, "neutral", 0.4)],
    studio: studio(),
  },
];
export const lookById = (id: string | undefined) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

/** Dresses the document in a look: background, every layer's fill (the mark first, then by depth), glass and studio effects. Positions and marks stay. */
export function applyLook(doc: IconDoc, look: Look): IconDoc {
  const total = doc.groups.reduce((n, g) => n + g.layers.length, 0);
  let seen = 0;
  // The mark takes the look's first ink wherever it sits (under a lens, behind a badge); the rest follow front to back.
  const frontFirst = doc.groups.flatMap((g) => g.layers).reverse();
  const lead = frontFirst.find((l) => l.role === "mark") ?? frontFirst[0];
  const rest = frontFirst.filter((l) => l !== lead);
  const last = <T,>(list: T[], i: number) => list[Math.min(i, list.length - 1)];
  const groups = doc.groups.map((g, gi) => {
    const depth = doc.groups.length - 1 - gi; // 0 is the front group
    const patch = last(look.glass, depth);
    const layers = g.layers.map((l) => {
      const order = total - 1 - seen++; // 0 is the front layer
      const front = l === lead ? 0 : rest.indexOf(l) + 1;
      const ink = look.inks.length > 4 ? look.inks[(total - 1 - order) % look.inks.length] : last(look.inks, front);
      const dark = look.darkInks ? last(look.darkInks, front) : undefined;
      return l.fill.base === "artwork" ? l : { ...l, fill: { base: ink, ...(dark ? { dark } : {}) } };
    });
    // A lens keeps bending and an unglassed mark stays flat, whatever the look.
    const keep = g.layers.every((l) => !l.glass) || (g.refraction.base.on && g.refraction.base.strength >= 0.85);
    return keep ? { ...g, layers } : { ...g, ...patch, layers };
  });
  return { ...doc, look: look.id, background: look.background, groups, studio: look.studio };
}

/** Places a mark with an arrangement, then dresses it in the document's look. */
export function arrange(doc: IconDoc, id: ArrangementId, mark: MarkSource): IconDoc {
  return applyLook({ ...doc, arrangement: id, groups: arrangementById(id).build(mark) }, lookById(doc.look));
}

/** The mark the document is built around: its first mark layer's source. */
export function markOf(doc: IconDoc): MarkSource {
  for (let i = doc.groups.length - 1; i >= 0; i--) for (const l of doc.groups[i].layers) if (l.role === "mark") return l.source;
  return SPARKLE;
}

export function blankDoc(name = "My App"): IconDoc {
  return { v: 1, name, background: vary(solid("#ffffff")), groups: [], studio: DEFAULT_STUDIO, variants: [], platforms: { squares: true, circles: false }, preview: { tint: "#3d8bff", wallpaper: "dusk", os: 26 }, look: "frosted" };
}

/** What a first visit opens on: a spark on a stack of frosted plates, with two alternates. */
export function sampleDoc(): IconDoc {
  const doc = arrange(blankDoc("Spark"), "stack", SPARKLE);
  return {
    ...doc,
    variants: [
      { id: newId(), name: "Sunset", background: vary(linear("#ffb45e", "#ff4f3a")) },
      { id: newId(), name: "Midnight", background: vary(linear("#3b1a78", "#12092e")) },
    ],
  };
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

/** Palettes offered when adding an alternate icon. */
export const FAMILY_PALETTES: Array<{ name: string; background: Vary<Fill> }> = [
  { name: "Sunset", background: vary(linear("#ffb45e", "#ff4f3a")) },
  { name: "Midnight", background: vary(linear("#3b1a78", "#12092e")) },
  { name: "Mint", background: vary(linear("#7cf0c0", "#12b886")) },
  { name: "Rose", background: vary(linear("#ff9ac1", "#ff3f7f")) },
  { name: "Graphite", background: vary(linear("#3a3b40", "#0e0e10")) },
  { name: "Snow", background: { base: linear("#ffffff", "#dfe6f2"), dark: linear("#2b2e36", "#0e0f13") } },
  { name: "Pride", background: vary(linear("#ff5f6d", "#845ef7", 135)) },
  { name: "Winter", background: vary(linear("#c9e9ff", "#5aa0e6")) },
];
