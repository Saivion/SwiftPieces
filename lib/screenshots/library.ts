// Screenshot Studio's libraries: grounds, device finishes, faces, type styles, badges and whole looks.
// Plain data, grouped so the panel can file each list under a few headings. model.ts re-exports all
// of it; the renderer (render.ts) draws every entry, so nothing here is a picture of a thing.
//
// Free vs Pro follows one rule: solids and gradients are free, meshes, grains and patterns come with
// Pro (or the Studio add-on). Frames, faces and badges keep a useful free core and open the rest.
import type { Background, Badge, Font, Frame, Preset, Style } from "./model";

/* ---------- backgrounds ---------- */

export const BG_GROUPS = ["Solids", "Gradients", "Meshes", "Grain", "Patterns"] as const;
export const bgGroup = (b: Background): (typeof BG_GROUPS)[number] =>
  b.kind === "solid" ? "Solids" : b.kind === "pattern" ? "Patterns" : b.kind === "grain" || ("noise" in b && b.noise) ? "Grain" : b.kind === "mesh" ? "Meshes" : "Gradients";

const solid = (id: string, name: string, color: string, dark = false): Background => ({ id, name, kind: "solid", color, dark, pro: false });
const linear = (id: string, name: string, stops: string[], dark = false, angle?: number): Background => ({ id, name, kind: "linear", stops, dark, pro: false, ...(angle === undefined ? {} : { angle }) });
const radial = (id: string, name: string, stops: string[], at: [number, number], dark = false): Background => ({ id, name, kind: "radial", stops, at, dark, pro: false });
const mesh = (id: string, name: string, base: string, blobs: Array<[number, number, number, string]>, dark = false, noise?: number): Background => ({ id, name, kind: "mesh", base, blobs, dark, pro: true, ...(noise ? { noise } : {}) });
const pattern = (id: string, name: string, base: string, ink: string, p: Extract<Background, { kind: "pattern" }>["pattern"], size: number, dark = false): Background => ({ id, name, kind: "pattern", base, ink, pattern: p, size, dark, pro: true });

export const BACKGROUNDS: Background[] = [
  // Solids: quiet grounds that hold a screenshot, plus a few colours with enough weight to carry a set.
  solid("paper", "Paper", "#f5f5f3"),
  solid("white", "White", "#ffffff"),
  solid("bone", "Bone", "#efe9df"),
  solid("sand", "Sand", "#e6d8c2"),
  solid("stone", "Stone", "#d8d5ce"),
  solid("fog", "Fog", "#e8ecf0"),
  solid("mist", "Mist", "#e1eaf8"),
  solid("sage", "Sage", "#dde5d4"),
  solid("mint", "Mint", "#d5f1e3"),
  solid("butter", "Butter", "#fbefc4"),
  solid("blush", "Blush", "#fbe1de"),
  solid("lilac", "Lilac", "#e9e2fb"),
  solid("tomato", "Tomato", "#f2361c", true),
  solid("clay", "Clay", "#c4613f", true),
  solid("cobalt", "Cobalt", "#2346d6", true),
  solid("forest", "Forest", "#1d3b2d", true),
  solid("navy", "Navy", "#0f1a33", true),
  solid("plum", "Plum", "#2b1531", true),
  solid("espresso", "Espresso", "#2a1e18", true),
  solid("ink", "Ink", "#111111", true),

  // Gradients: two or three close neighbours, so they read as light rather than as a rainbow.
  linear("dawn", "Dawn", ["#ffe9dc", "#ffb48f"]),
  linear("sky", "Sky", ["#e6efff", "#9dbfff"]),
  linear("apricot", "Apricot", ["#ffe6cf", "#ff9f7c"], false, 160),
  linear("rosewater", "Rosewater", ["#fff1f3", "#ffb6c6"]),
  linear("lavender", "Lavender", ["#f2edff", "#c3b0ff"]),
  linear("citrus", "Citrus", ["#fff7cf", "#ffc845"]),
  linear("seafoam", "Seafoam", ["#dcf8ee", "#a3e2d0"]),
  linear("candy", "Candy", ["#ffd6ea", "#c8b9ff"], false, 135),
  linear("shore", "Shore", ["#d9f6ee", "#c6d9ff"], false, 135),
  radial("halo", "Halo", ["#ffffff", "#e7eaf0"], [0.5, 0.42]),
  radial("glow", "Glow", ["#fff8f1", "#ffd3bd"], [0.5, 0.36]),
  linear("sunset", "Sunset", ["#ffd49d", "#ff7d6a", "#b5478e"], true),
  linear("ember", "Ember", ["#ff8a5c", "#d8241c"], true, 165),
  linear("ocean", "Ocean", ["#14b8a6", "#0a5b8a"], true, 160),
  linear("cobalt-fade", "Cobalt fade", ["#5b86ff", "#1a2b9c"], true),
  linear("pine", "Pine", ["#2f6d50", "#0e271c"], true),
  linear("night", "Night", ["#22223a", "#0a0a12"], true),
  linear("midnight-plum", "Midnight plum", ["#3b1d5e", "#0e0719"], true),
  linear("graphite", "Graphite", ["#3b3c41", "#141416"], true),
  radial("blue-hour", "Blue hour", ["#6c88ff", "#151b48"], [0.5, 0.3], true),
  radial("spotlight", "Spotlight", ["#3b3b42", "#0b0b0d"], [0.5, 0.45], true),

  // Meshes: soft fields of three or four colours.
  mesh("peach", "Peach", "#ffe7dc", [[0.1, 0.1, 0.7, "#ffc1d6"], [0.95, 0.3, 0.6, "#ffb07a"], [0.4, 1, 0.8, "#ff8a5c"]]),
  mesh("iris", "Iris", "#efe9ff", [[0.05, 0.1, 0.7, "#e0d4ff"], [1, 0.35, 0.6, "#ffc1d6"], [0.5, 1.05, 0.8, "#9d7bff"]]),
  mesh("sorbet", "Sorbet", "#fff3ec", [[0.05, 0.05, 0.7, "#ffc4d8"], [1, 0.45, 0.65, "#ffc49b"], [0.3, 1.05, 0.75, "#fff0a3"]]),
  mesh("glacier", "Glacier", "#eef5ff", [[0.1, 0.1, 0.7, "#c6e4ff"], [0.95, 0.5, 0.65, "#dad3ff"], [0.35, 1, 0.75, "#bdf1e6"]]),
  mesh("pistachio", "Pistachio", "#f3f8eb", [[0.9, 0.05, 0.7, "#d3eebd"], [0.05, 0.55, 0.6, "#fff0b0"], [0.7, 1, 0.75, "#b9e6d2"]]),
  mesh("opal", "Opal", "#f6f1ff", [[0.1, 0.05, 0.65, "#ffd7ee"], [1, 0.4, 0.6, "#cce6ff"], [0.3, 1, 0.75, "#e3ffe8"], [0.9, 0.95, 0.4, "#f0dcff"]]),
  mesh("candyfloss", "Candyfloss", "#fff0f7", [[0.05, 0.2, 0.7, "#ffb3db"], [1, 0.15, 0.6, "#bccaff"], [0.6, 1, 0.75, "#ffd9ec"]]),
  mesh("sahara", "Sahara", "#f6e7d4", [[0.9, 0.05, 0.7, "#f2bd8e"], [0.1, 0.6, 0.6, "#fbe2bf"], [0.7, 1.05, 0.75, "#e48a5c"]]),
  mesh("aurora", "Aurora", "#0d1030", [[0.1, 0.05, 0.7, "#6b33c9"], [1, 0.4, 0.7, "#2f6bff"], [0.3, 1, 0.8, "#12b8a6"]], true),
  mesh("nebula", "Nebula", "#0b0820", [[0.1, 0.1, 0.65, "#5a2bd0"], [1, 0.35, 0.6, "#e0408a"], [0.35, 1, 0.8, "#1c6bff"]], true),
  mesh("deep-sea", "Deep sea", "#04131c", [[0.9, 0.1, 0.7, "#0b6f7b"], [0.05, 0.6, 0.6, "#1347a8"], [0.6, 1.05, 0.7, "#0a3b2c"]], true),
  mesh("lava", "Lava", "#1a0505", [[0.15, 0.1, 0.65, "#f2361c"], [1, 0.45, 0.6, "#ff8a5c"], [0.4, 1.05, 0.8, "#6b0f2a"]], true),
  mesh("canopy", "Canopy", "#0d1a12", [[0.85, 0.05, 0.65, "#2f7a4c"], [0.05, 0.45, 0.55, "#9fbf52"], [0.55, 1.05, 0.8, "#0f3a2a"]], true),
  mesh("orchid", "Orchid", "#170b20", [[0.1, 0.05, 0.65, "#a236c9"], [1, 0.5, 0.6, "#ff5aa8"], [0.3, 1.05, 0.75, "#2f1a6b"]], true),

  // Grain: the site's own stages, and gradients with film grain over them.
  { id: "signature", name: "Signature", kind: "grain", grain: "brand", swatch: "radial-gradient(90% 90% at 50% 100%, #4a0a08, #f2361c 45%, #ff8a5c 70%, #ffc1d6)", dark: true, pro: true },
  { id: "dusk", name: "Dusk", kind: "grain", grain: "template", swatch: "linear-gradient(180deg, #ffc2da, #e07ad0 45%, #6b33c9 75%, #170a36)", dark: true, pro: true },
  { id: "tide", name: "Tide", kind: "grain", grain: "flow", swatch: "linear-gradient(180deg, #b9cdff, #4d8dff 50%, #1f3fa8 78%, #070d2b)", dark: true, pro: true },
  { id: "flare", name: "Flare", kind: "grain", grain: "kit", swatch: "linear-gradient(180deg, #ffd9b0, #ff9a4a 50%, #e0561c 78%, #3a1205)", dark: true, pro: true },
  { id: "lagoon", name: "Lagoon", kind: "grain", grain: "block", swatch: "linear-gradient(180deg, #b6ecda, #2fc4a0 50%, #0b7a74 78%, #03222a)", dark: true, pro: true },
  { id: "film-blush", name: "Film blush", kind: "linear", stops: ["#ffe1d8", "#ff9e8c"], noise: 0.5, dark: false, pro: true },
  { id: "film-sage", name: "Film sage", kind: "linear", stops: ["#e8eedf", "#9fb58b"], noise: 0.5, dark: false, pro: true },
  { id: "film-dune", name: "Film dune", kind: "mesh", base: "#f1e2cc", blobs: [[0.9, 0.1, 0.7, "#e8b88f"], [0.1, 0.8, 0.7, "#c98d63"]], noise: 0.55, dark: false, pro: true },
  { id: "film-lilac", name: "Film lilac", kind: "radial", stops: ["#f4efff", "#b7a1f2"], at: [0.5, 0.25], noise: 0.5, dark: false, pro: true },
  { id: "film-navy", name: "Film navy", kind: "linear", stops: ["#2c3c6b", "#0a0f22"], noise: 0.6, dark: true, pro: true },
  { id: "film-smoke", name: "Film smoke", kind: "radial", stops: ["#56565c", "#0f0f11"], at: [0.5, 0.35], noise: 0.6, dark: true, pro: true },
  { id: "film-riso", name: "Risograph", kind: "mesh", base: "#fff3e8", blobs: [[0.05, 0.1, 0.6, "#ff7aa2"], [1, 0.55, 0.65, "#4a7bff"], [0.4, 1.05, 0.55, "#ffd34d"]], noise: 0.7, dark: false, pro: true },
  { id: "film-ember", name: "Film ember", kind: "radial", stops: ["#ff8a5c", "#c8101e", "#2c0308"], at: [0.5, 1], noise: 0.6, dark: true, pro: true },

  // Patterns: a fine motif over a solid, kept low in contrast so the device stays the subject.
  pattern("dot-grid", "Dot grid", "#f5f5f3", "#cfcfc9", "dots", 22),
  pattern("graph", "Graph paper", "#fbfcff", "#dbe4f5", "grid", 26),
  pattern("ruled", "Ruled", "#fffbf0", "#e5dcc4", "lines", 24),
  pattern("pinstripe", "Pinstripe", "#f3efe8", "#e2dacd", "diagonal", 14),
  pattern("gingham", "Gingham", "#fff6d9", "#f7e2a4", "checks", 40),
  pattern("halftone", "Halftone", "#ffe9e4", "#f2361c", "halftone", 18),
  pattern("ripple", "Ripple", "#e9f2ff", "#c6d8f7", "waves", 36),
  pattern("plus", "Plus", "#f1f0ff", "#d6d0f6", "plus", 30),
  pattern("blueprint", "Blueprint", "#1e48c9", "#4f74e0", "grid", 28, true),
  pattern("night-dots", "Night dots", "#121214", "#2a2a2e", "dots", 22, true),
  pattern("stripe-ink", "Ink stripe", "#141416", "#1f1f23", "diagonal", 16, true),
  pattern("halftone-ink", "Halftone ink", "#0f1a33", "#2346d6", "halftone", 18, true),
];

/* ---------- frames ---------- */

export const FRAME_GROUPS = ["Classic", "Colours", "Clay", "Flat"] as const;

const metal = (id: string, name: string, light: string, deep: string, button: string, pro = true, group = "Colours"): Frame => ({ id, name, group, pro, kind: "metal", edge: [light, deep], button, swatch: light });
const clay = (id: string, name: string, color: string, shade: string, accent = false): Frame => ({ id, name, group: "Clay", pro: true, kind: "clay", edge: [color, shade], button: shade, swatch: color, ...(accent ? { accent } : {}) });

export const FRAMES: Frame[] = [
  metal("black", "Black", "#3a3a3d", "#161617", "#1c1c1e", false, "Classic"),
  metal("natural", "Natural", "#d0c8bd", "#9a9186", "#a59c91", true, "Classic"),
  metal("white", "White", "#f6f5f2", "#d2d0ca", "#dcdad5", true, "Classic"),
  metal("silver", "Silver", "#eceef1", "#a9aeb6", "#c4c8ce", true, "Classic"),
  metal("graphite", "Graphite", "#5b5c60", "#26272a", "#3a3b3e", true, "Classic"),
  metal("desert", "Desert", "#e3cdb4", "#a88b6c", "#bfa486", true, "Classic"),
  metal("deep-blue", "Deep blue", "#4b5d80", "#1d2639", "#2f3b54"),
  metal("orange", "Orange", "#ff9a5a", "#c4501d", "#e0723a"),
  metal("sage", "Sage", "#bfcdb4", "#7f9273", "#9aab8e"),
  metal("rose", "Rose", "#f6cfd3", "#c9939a", "#dcb0b6"),
  metal("lavender", "Lavender", "#d8cff3", "#9b8fc6", "#b7acdc"),
  metal("sky", "Sky", "#cfe3f6", "#8fb0cf", "#adc8e2"),
  metal("midnight", "Midnight", "#2f3447", "#10121b", "#1d2130"),
  metal("gold", "Gold", "#f2dfae", "#b8995b", "#d2b87e"),
  clay("clay-white", "Clay white", "#f4f2ee", "#d9d5cd"),
  clay("clay-black", "Clay black", "#2a2a2c", "#141415"),
  clay("clay-sand", "Clay sand", "#e8d7bf", "#c9b394"),
  clay("clay-blush", "Clay blush", "#f7c9c6", "#d99c98"),
  clay("clay-sky", "Clay sky", "#bcd6f5", "#8fb0dc"),
  clay("clay-mint", "Clay mint", "#bfe8d3", "#8cc7aa"),
  clay("clay-butter", "Clay butter", "#f7e3a1", "#d8bf6c"),
  clay("clay-accent", "Clay highlight", "#ff0000", "#b80000", true),
  { id: "none", name: "No frame", group: "Flat", pro: false, kind: "none", edge: ["transparent", "transparent"], button: "transparent", swatch: "transparent" },
  { id: "band", name: "White band", group: "Flat", pro: true, kind: "flat", edge: ["#ffffff", "#ffffff"], button: "#ffffff", pad: 0.05, swatch: "#ffffff" },
  { id: "band-black", name: "Black band", group: "Flat", pro: true, kind: "flat", edge: ["#111111", "#111111"], button: "#111111", pad: 0.05, swatch: "#111111" },
  { id: "band-accent", name: "Highlight band", group: "Flat", pro: true, kind: "flat", edge: ["#ff0000", "#ff0000"], button: "#ff0000", pad: 0.05, accent: true, swatch: "#ff0000" },
  { id: "line", name: "Outline", group: "Flat", pro: true, kind: "flat", edge: ["#141414", "#141414"], button: "#141414", pad: 0.016, swatch: "#111111" },
  { id: "line-heavy", name: "Heavy outline", group: "Flat", pro: true, kind: "flat", edge: ["#141414", "#141414"], button: "#141414", pad: 0.032, swatch: "#111111" },
  { id: "glass", name: "Glass", group: "Flat", pro: true, kind: "glass", edge: ["rgba(255,255,255,0.42)", "rgba(255,255,255,0.16)"], button: "rgba(255,255,255,0.3)", pad: 0.045, swatch: "rgba(255,255,255,0.5)" },
];
export const frameById = (id: string | undefined) => FRAMES.find((f) => f.id === id) ?? FRAMES[0];

/* ---------- faces ---------- */

export const FONT_GROUPS = ["Sans", "Display", "Serif", "Rounded", "Mono", "Hand"] as const;

/** A face the studio loads from public/fonts/studio. */
function face(id: string, name: string, group: string, file: string, weights: number[], fallback: string, pro: boolean, opts: { italic?: number[]; range?: boolean } = {}): Font {
  const fam = `SP ${name}`;
  return {
    id, name, group, pro, face: fam, css: `"${fam}", ${fallback}`,
    files: Object.fromEntries(weights.map((w) => [w, `${file}-latin-${w}-normal`])),
    ...(opts.italic ? { italic: Object.fromEntries(opts.italic.map((w) => [w, `${file}-latin-${w}-italic`])) } : {}),
    ...(opts.range ? { range: true } : {}),
  };
}
const SANS = '"Manrope", sans-serif';
const SERIF = "ui-serif, Georgia, serif";
const MONO = "ui-monospace, Menlo, monospace";
const ROUND = 'ui-rounded, "Manrope", sans-serif';

export const FONTS: Font[] = [
  { id: "manrope", name: "Manrope", group: "Sans", css: '"Manrope", "Manrope Fallback", sans-serif', pro: false },
  { id: "system", name: "SF Pro", group: "Sans", css: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif', pro: false },
  { ...face("poppins", "Poppins", "Sans", "poppins", [500, 600, 700, 800], SANS, false), face: "SP Poppins" },
  face("intertight", "Inter Tight", "Sans", "inter-tight", [500, 600, 700, 800], SANS, false),
  face("dmsans", "DM Sans", "Sans", "dm-sans", [500, 600, 700, 800], SANS, false),
  face("outfit", "Outfit", "Sans", "outfit", [500, 600, 700, 800], SANS, false),
  face("jakarta", "Plus Jakarta Sans", "Sans", "plus-jakarta-sans", [500, 600, 700, 800], SANS, true),
  face("instrument", "Instrument Sans", "Sans", "instrument-sans", [500, 600, 700], SANS, true),
  face("spacegrotesk", "Space Grotesk", "Sans", "space-grotesk", [500, 600, 700], SANS, true),
  face("sora", "Sora", "Sans", "sora", [500, 600, 700, 800], SANS, true),
  face("bricolage", "Bricolage Grotesque", "Sans", "bricolage-grotesque", [500, 600, 700, 800], SANS, true),
  face("anton", "Anton", "Display", "anton", [400], "Impact, sans-serif", true, { range: true }),
  face("bebas", "Bebas Neue", "Display", "bebas-neue", [400], "Impact, sans-serif", true, { range: true }),
  face("oswald", "Oswald", "Display", "oswald", [500, 600, 700], "Impact, sans-serif", true),
  face("archivoblack", "Archivo Black", "Display", "archivo-black", [400], SANS, true, { range: true }),
  face("unbounded", "Unbounded", "Display", "unbounded", [500, 600, 700, 800], SANS, true),
  face("syne", "Syne", "Display", "syne", [500, 600, 700, 800], SANS, true),
  face("bigshoulders", "Big Shoulders", "Display", "big-shoulders-display", [500, 600, 700, 800], "Impact, sans-serif", true),
  { id: "serif", name: "New York", group: "Serif", css: 'ui-serif, "New York", Georgia, "Times New Roman", serif', pro: true },
  { ...face("sourceserif", "Source Serif", "Serif", "source-serif-4", [500, 600, 700], SERIF, true), face: "SP Source Serif" },
  face("fraunces", "Fraunces", "Serif", "fraunces", [500, 600, 700, 800], SERIF, false, { italic: [500, 600, 700] }),
  face("playfair", "Playfair Display", "Serif", "playfair-display", [500, 600, 700, 800], SERIF, true, { italic: [500, 600, 700] }),
  face("dmserif", "DM Serif Display", "Serif", "dm-serif-display", [400], SERIF, true, { italic: [400], range: true }),
  face("instrumentserif", "Instrument Serif", "Serif", "instrument-serif", [400], SERIF, true, { italic: [400], range: true }),
  face("newsreader", "Newsreader", "Serif", "newsreader", [500, 600, 700, 800], SERIF, true, { italic: [500, 600, 700] }),
  face("bodoni", "Bodoni Moda", "Serif", "bodoni-moda", [500, 600, 700, 800], SERIF, true, { italic: [500, 600, 700] }),
  face("garamond", "EB Garamond", "Serif", "eb-garamond", [500, 600, 700, 800], SERIF, true, { italic: [500, 600, 700] }),
  face("youngserif", "Young Serif", "Serif", "young-serif", [400], SERIF, true, { range: true }),
  { id: "rounded", name: "SF Rounded", group: "Rounded", css: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', pro: true },
  { ...face("fredoka", "Fredoka", "Rounded", "fredoka", [500, 600, 700], ROUND, true), face: "SP Fredoka" },
  face("nunito", "Nunito", "Rounded", "nunito", [500, 600, 700, 800], ROUND, false),
  face("quicksand", "Quicksand", "Rounded", "quicksand", [500, 600, 700], ROUND, true),
  face("baloo", "Baloo 2", "Rounded", "baloo-2", [500, 600, 700, 800], ROUND, true),
  face("mplusrounded", "M PLUS Rounded", "Rounded", "m-plus-rounded-1c", [500, 700, 800], ROUND, true),
  { id: "mono", name: "SF Mono", group: "Mono", css: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', pro: true },
  face("jetbrains", "JetBrains Mono", "Mono", "jetbrains-mono", [500, 600, 700, 800], MONO, true),
  face("spacemono", "Space Mono", "Mono", "space-mono", [400, 700], MONO, true),
  face("plexmono", "IBM Plex Mono", "Mono", "ibm-plex-mono", [500, 600, 700], MONO, true),
  face("dmmono", "DM Mono", "Mono", "dm-mono", [500], MONO, true, { range: true }),
  face("caveat", "Caveat", "Hand", "caveat", [500, 600, 700], "cursive", true),
  face("shantell", "Shantell Sans", "Hand", "shantell-sans", [500, 600, 700, 800], SANS, true),
];
const fontPro = (id: string | undefined) => !!FONTS.find((f) => f.id === id)?.pro;

/* ---------- type styles ---------- */

export const TYPE_GROUPS = FONT_GROUPS;

/** Ready type: a face, a weight, its spacing and a way to highlight, tried in one tap. */
export const TYPE_STYLES: Array<{ id: string; name: string; group: string; style: Partial<Style> }> = [
  { id: "clean", name: "Clean", group: "Sans", style: { font: "manrope", weight: 700, emphasis: "color", align: "center" } },
  { id: "heavy", name: "Heavy marker", group: "Sans", style: { font: "manrope", weight: 800, emphasis: "marker", align: "center" } },
  { id: "native", name: "Native", group: "Sans", style: { font: "system", weight: 600, emphasis: "color", align: "center" } },
  { id: "geometric", name: "Geometric", group: "Sans", style: { font: "poppins", weight: 600, emphasis: "color", align: "left" } },
  { id: "tight", name: "Tight", group: "Sans", style: { font: "intertight", weight: 800, emphasis: "color", align: "left", tracking: -0.045, leading: 1 } },
  { id: "studio", name: "Studio", group: "Sans", style: { font: "dmsans", weight: 700, emphasis: "underline", align: "center" } },
  { id: "soft-sans", name: "Soft", group: "Sans", style: { font: "outfit", weight: 600, emphasis: "color", align: "center" } },
  { id: "jakarta", name: "Startup", group: "Sans", style: { font: "jakarta", weight: 800, emphasis: "marker", align: "left" } },
  { id: "grotesk", name: "Grotesk", group: "Sans", style: { font: "spacegrotesk", weight: 700, emphasis: "color", align: "left", tracking: -0.04 } },
  { id: "quirky", name: "Quirky", group: "Sans", style: { font: "bricolage", weight: 800, emphasis: "color", align: "center", tracking: -0.04 } },
  { id: "poster", name: "Poster", group: "Display", style: { font: "anton", weight: 700, emphasis: "color", align: "center", case: "upper", tracking: 0, leading: 1.02 } },
  { id: "headline", name: "Headline caps", group: "Display", style: { font: "bebas", weight: 700, emphasis: "marker", align: "center", case: "upper", tracking: 0.01, leading: 0.98 } },
  { id: "condensed", name: "Condensed", group: "Display", style: { font: "oswald", weight: 600, emphasis: "color", align: "left", case: "upper", tracking: -0.005 } },
  { id: "block", name: "Block", group: "Display", style: { font: "archivoblack", weight: 700, emphasis: "marker", align: "left", tracking: -0.03, leading: 1.02 } },
  { id: "wide", name: "Wide", group: "Display", style: { font: "unbounded", weight: 700, emphasis: "color", align: "center", tracking: -0.04, leading: 1.08 } },
  { id: "art", name: "Gallery", group: "Display", style: { font: "syne", weight: 800, emphasis: "color", align: "left", tracking: -0.03 } },
  { id: "stadium", name: "Stadium", group: "Display", style: { font: "bigshoulders", weight: 800, emphasis: "color", align: "center", case: "upper", tracking: 0.005, leading: 0.98 } },
  { id: "editorial", name: "Editorial", group: "Serif", style: { font: "sourceserif", weight: 600, emphasis: "color", align: "center" } },
  { id: "classic", name: "Classic serif", group: "Serif", style: { font: "serif", weight: 700, emphasis: "marker", align: "left" } },
  { id: "soft-serif", name: "Soft serif", group: "Serif", style: { font: "fraunces", weight: 700, emphasis: "italic", align: "center", tracking: -0.03 } },
  { id: "magazine", name: "Magazine", group: "Serif", style: { font: "playfair", weight: 700, emphasis: "italic", align: "center", tracking: -0.02 } },
  { id: "display-serif", name: "Display serif", group: "Serif", style: { font: "dmserif", weight: 700, emphasis: "italic", align: "left", tracking: -0.02, leading: 1.02 } },
  { id: "quiet-serif", name: "Quiet serif", group: "Serif", style: { font: "instrumentserif", weight: 700, emphasis: "italic", align: "center", tracking: -0.02, leading: 1 } },
  { id: "news", name: "News", group: "Serif", style: { font: "newsreader", weight: 600, emphasis: "underline", align: "left", tracking: -0.02 } },
  { id: "fashion", name: "Fashion", group: "Serif", style: { font: "bodoni", weight: 600, emphasis: "italic", align: "center", tracking: -0.02 } },
  { id: "bookish", name: "Bookish", group: "Serif", style: { font: "garamond", weight: 600, emphasis: "italic", align: "center", tracking: -0.015 } },
  { id: "warm-serif", name: "Warm serif", group: "Serif", style: { font: "youngserif", weight: 700, emphasis: "marker", align: "left", tracking: -0.02 } },
  { id: "friendly", name: "Friendly", group: "Rounded", style: { font: "fredoka", weight: 600, emphasis: "color", align: "center" } },
  { id: "rounded", name: "Rounded", group: "Rounded", style: { font: "rounded", weight: 700, emphasis: "color", align: "center" } },
  { id: "cheerful", name: "Cheerful", group: "Rounded", style: { font: "nunito", weight: 800, emphasis: "marker", align: "center" } },
  { id: "gentle", name: "Gentle", group: "Rounded", style: { font: "quicksand", weight: 700, emphasis: "color", align: "center" } },
  { id: "playful", name: "Playful", group: "Rounded", style: { font: "baloo", weight: 700, emphasis: "underline", align: "center", leading: 1.1 } },
  { id: "kind", name: "Kind", group: "Rounded", style: { font: "mplusrounded", weight: 800, emphasis: "color", align: "left" } },
  { id: "technical", name: "Technical", group: "Mono", style: { font: "mono", weight: 600, emphasis: "color", align: "left" } },
  { id: "terminal", name: "Terminal", group: "Mono", style: { font: "jetbrains", weight: 700, emphasis: "marker", align: "left", tracking: -0.04 } },
  { id: "typewriter", name: "Typewriter", group: "Mono", style: { font: "spacemono", weight: 700, emphasis: "underline", align: "left", tracking: -0.04 } },
  { id: "spec", name: "Spec sheet", group: "Mono", style: { font: "plexmono", weight: 600, emphasis: "color", align: "left", case: "upper", tracking: -0.02 } },
  { id: "notes", name: "Notes", group: "Hand", style: { font: "caveat", weight: 700, emphasis: "underline", align: "center", tracking: -0.01, leading: 1 } },
  { id: "sketch", name: "Sketch", group: "Hand", style: { font: "shantell", weight: 700, emphasis: "marker", align: "center", tracking: -0.02 } },
];

/* ---------- badges ---------- */

export const BADGE_GROUPS = ["Awards", "Ratings", "Reviews", "Proof", "Labels", "App bits", "Marks", "Yours"] as const;

const b = (kind: Badge["kind"], look: string | undefined, name: string, group: string, pro: boolean, text: string, sub?: string, extra: Partial<Badge> = {}): Badge => ({ id: look ? `${kind}-${look}` : kind, kind, ...(look ? { look } : {}), name, group, pro, text, ...(sub === undefined ? {} : { sub }), ...extra });

export const BADGES: Badge[] = [
  // Awards
  b("laurel", undefined, "Laurels", "Awards", true, "App of\nthe Day", "", { textLabel: "Award", subLabel: "Line under it" }),
  b("laurel", "stars", "Laurels and stars", "Awards", true, "Editors'\nPick", "", { textLabel: "Award", subLabel: "Line under it" }),
  b("laurel", "wreath", "Wreath", "Awards", true, "#1\nPaid app", "", { textLabel: "Award", subLabel: "Line under it" }),
  b("laurel", "side", "Laurel line", "Awards", true, "Best of 2026", "Top new apps", { textLabel: "Award", subLabel: "Line under it" }),
  b("award", "medal", "Medal", "Awards", true, "Winner", "Design Award 2026", { textLabel: "On the medal", subLabel: "Under it" }),
  b("award", "rosette", "Rosette", "Awards", true, "Top\nrated", undefined, { textLabel: "On the seal", subLabel: null }),
  b("award", "ribbon", "Ribbon", "Awards", true, "Featured app", undefined, { textLabel: "On the ribbon", subLabel: null }),
  b("award", "trophy", "Trophy", "Awards", true, "Product of the Year", "2026 winner", { textLabel: "Award", subLabel: "Line under it" }),
  b("award", "plaque", "Plaque", "Awards", true, "Best New App", "As chosen by our editors", { textLabel: "Award", subLabel: "Line under it" }),
  // Ratings
  b("stars", undefined, "Stars", "Ratings", false, "4.9 · 120K ratings", undefined, { textLabel: "Under the stars", subLabel: null }),
  b("stars", "pill", "Rating pill", "Ratings", false, "4.9", undefined, { textLabel: "Score", subLabel: null }),
  b("stars", "score", "Big score", "Ratings", true, "4.9", "120K ratings", { textLabel: "Score", subLabel: "Line under it" }),
  b("stars", "card", "Rating card", "Ratings", true, "4.8", "Out of 5 · 58K ratings", { textLabel: "Score", subLabel: "Line under it" }),
  b("stars", "hearts", "Hearts", "Ratings", true, "Loved by 2M people", undefined, { textLabel: "Under the hearts", subLabel: null }),
  // Reviews
  b("review", undefined, "Review card", "Reviews", true, "The one app I open every single morning.", "A happy customer", { textLabel: "Review", subLabel: "Who said it" }),
  b("review", "bubble", "Speech bubble", "Reviews", true, "Finally, an app that just gets it.", "Sam, on the App Store", { textLabel: "Review", subLabel: "Who said it" }),
  b("review", "quote", "Big quote", "Reviews", true, "Simply the best way to plan a week.", "Daily Tech", { textLabel: "Quote", subLabel: "Who said it" }),
  b("review", "post", "Social post", "Reviews", true, "Switched last month and never looked back. Worth every penny.", "Jordan Lee|@jordanlee", { textLabel: "Post", subLabel: "Name | handle" }),
  b("review", "stack", "Review stack", "Reviews", true, "Beautiful and fast.\nMy favourite app this year.", "Two reviewers", { textLabel: "Reviews, one a line", subLabel: "Who said them" }),
  // Proof
  b("stat", "number", "Big number", "Proof", false, "1M+", "people use it every day", { textLabel: "Number", subLabel: "What it counts" }),
  b("stat", "trio", "Three stats", "Proof", true, "1M+|4.9★|150+", "Downloads|Rating|Countries", { textLabel: "Numbers, split by |", subLabel: "Labels, split by |" }),
  b("stat", "avatars", "Faces", "Proof", true, "Loved by 50,000 makers", undefined, { textLabel: "Line", subLabel: null }),
  b("stat", "rank", "Chart rank", "Proof", true, "#1", "in Productivity", { textLabel: "Rank", subLabel: "Where" }),
  b("stat", "ring", "Progress ring", "Proof", true, "87%", "of goals met", { textLabel: "In the ring", subLabel: "Under it" }),
  b("stat", "streak", "Streak", "Proof", true, "120", "day streak", { textLabel: "Number", subLabel: "Under it" }),
  b("press", undefined, "Press", "Proof", true, "The Paper\nDAILY TECH\nMorning Post", "As seen in", { textLabel: "Names, one row a line", subLabel: "Line over them" }),
  b("press", "quote", "Press quote", "Proof", true, "A small masterpiece of an app.", "THE DAILY", { textLabel: "Quote", subLabel: "Publication" }),
  b("press", "strip", "Featured strip", "Proof", true, "The Paper | DAILY TECH | Morning Post", "Featured in", { textLabel: "Names, split by |", subLabel: "Line before them" }),
  // Labels
  b("chip", undefined, "Chip", "Labels", false, "New", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "outline", "Outline chip", "Labels", false, "Free trial", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "dot", "Status", "Labels", false, "Live now", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "glass", "Glass chip", "Labels", true, "Works offline", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "sticker", "Sticker", "Labels", true, "NEW!", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "burst", "Burst", "Labels", true, "50%\nOFF", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "tag", "Price tag", "Labels", true, "Free", undefined, { textLabel: "Words", subLabel: null }),
  b("chip", "spark", "AI chip", "Labels", true, "Now with AI", undefined, { textLabel: "Words", subLabel: null }),
  b("platform", "devices", "Works on", "Labels", false, "iPhone · iPad · Mac", "Works on", { textLabel: "Devices", subLabel: "Line over them" }),
  b("platform", "privacy", "Privacy", "Labels", true, "No tracking. No ads.", undefined, { textLabel: "Words", subLabel: null }),
  b("platform", "download", "Download button", "Labels", true, "Free to download", undefined, { textLabel: "Words", subLabel: null }),
  // App bits
  b("notice", "notification", "Notification", "App bits", true, "Time to stretch", "Your 3pm break starts now.", { textLabel: "Title", subLabel: "Message" }),
  b("notice", "widget", "Widget", "App bits", true, "8,432", "Steps today", { textLabel: "Value", subLabel: "Label" }),
  b("notice", "toast", "Toast", "App bits", false, "Saved to your library", undefined, { textLabel: "Words", subLabel: null }),
  b("notice", "toggle", "Toggle", "App bits", true, "Focus mode", undefined, { textLabel: "Setting", subLabel: null }),
  b("list", "checks", "Checklist", "App bits", false, "Syncs everywhere\nWorks offline\nNo account needed", undefined, { textLabel: "Points, one a line", subLabel: null }),
  b("list", "steps", "Steps", "App bits", true, "Snap a photo\nPick a style\nShare it", undefined, { textLabel: "Steps, one a line", subLabel: null }),
  // Marks
  b("mark", "arrow", "Arrow", "Marks", false, "", undefined, { textLabel: "Note by it", subLabel: null }),
  b("mark", "circle", "Circle", "Marks", false, "", undefined, { textLabel: null, subLabel: null }),
  b("mark", "underline", "Swoosh", "Marks", false, "", undefined, { textLabel: null, subLabel: null }),
  b("mark", "sparkles", "Sparkles", "Marks", true, "", undefined, { textLabel: null, subLabel: null }),
  b("mark", "callout", "Callout", "Marks", true, "Tap to start", undefined, { textLabel: "Label", subLabel: null }),
  b("mark", "spot", "Spotlight", "Marks", true, "", undefined, { textLabel: null, subLabel: null }),
  // Yours
  b("text", undefined, "Words", "Yours", false, "No limits.\nNo ads.", "", { textLabel: "Words", subLabel: "Line under it" }),
  b("picture", undefined, "Picture", "Yours", false, ""),
];

/* ---------- looks ---------- */

export const LOOK_GROUPS = ["Quiet", "Colour", "Night", "Texture"] as const;

/** A look resets everything it doesn't choose, so one tap gives the same result from any style. */
const look = (id: string, name: string, group: string, s: Partial<Style>): Preset => {
  const style: Partial<Style> = { frame: "black", weight: 700, ink: "auto", shadow: true, color: undefined, accent: undefined, emphasis: undefined, glow: undefined, shadowKind: undefined, case: undefined, tracking: undefined, leading: undefined, label: undefined, subColor: undefined, ...s };
  const bg = BACKGROUNDS.find((x) => x.id === style.background);
  const pro = !!bg?.pro || !!FRAMES.find((f) => f.id === style.frame)?.pro || fontPro(style.font);
  return { id, name, group, pro, style };
};

export const PRESETS: Preset[] = [
  // Quiet: light grounds, ink words, one highlight.
  look("paper", "Paper", "Quiet", { background: "paper", font: "manrope", accent: "#ff0000" }),
  look("bone", "Bone & tomato", "Quiet", { background: "bone", font: "manrope", weight: 800, accent: "#f2361c", emphasis: "color" }),
  look("mist", "Mist", "Quiet", { background: "mist", font: "intertight", weight: 800, accent: "#ff0000", tracking: -0.045, leading: 1 }),
  look("sage", "Sage", "Quiet", { background: "sage", font: "fraunces", weight: 700, accent: "#4a0a08", emphasis: "italic", tracking: -0.03 }),
  look("halo", "Halo", "Quiet", { background: "halo", font: "system", weight: 700, accent: "#ff0000", glow: "soft" }),
  look("editorial", "Editorial", "Quiet", { background: "white", frame: "none", font: "serif", weight: 600, accent: "#f2361c" }),
  look("gallery", "Gallery", "Quiet", { background: "stone", frame: "clay-white", font: "instrumentserif", accent: "#f2361c", emphasis: "italic", tracking: -0.02, leading: 1 }),
  look("blueprint", "Notebook", "Quiet", { background: "graph", frame: "line", font: "spacemono", accent: "#ff0000", emphasis: "underline", tracking: -0.04, shadow: false }),
  // Colour: grounds with weight, words that hold on them.
  look("dawn", "Dawn", "Colour", { background: "dawn", font: "system", accent: "#f2361c" }),
  look("butter", "Butter", "Colour", { background: "butter", font: "poppins", weight: 800, accent: "#ff0000", emphasis: "marker" }),
  look("cobalt", "Cobalt", "Colour", { background: "cobalt", font: "dmsans", weight: 800, accent: "#ffc1d6", emphasis: "color" }),
  look("tomato", "Tomato", "Colour", { background: "tomato", font: "outfit", weight: 800, accent: "#ffc1d6", emphasis: "underline" }),
  look("sunset", "Sunset", "Colour", { background: "sunset", font: "nunito", weight: 800, accent: "#4a0a08", emphasis: "color" }),
  look("candy", "Candy", "Colour", { background: "candy", frame: "clay-white", font: "baloo", weight: 700, accent: "#ff0000", emphasis: "color" }),
  look("sorbet", "Sorbet", "Colour", { background: "sorbet", frame: "clay-blush", font: "quicksand", weight: 700, accent: "#ff0000", shadowKind: "lifted" }),
  look("glacier", "Glacier", "Colour", { background: "glacier", frame: "silver", font: "instrument", weight: 700, accent: "#ff0000", shadowKind: "lifted" }),
  look("pop", "Pop", "Colour", { background: "butter", frame: "line-heavy", font: "archivoblack", accent: "#ff0000", emphasis: "marker", shadowKind: "hard", tracking: -0.03, leading: 1.02 }),
  // Night: dark grounds, light words.
  look("ink", "Ink", "Night", { background: "ink", font: "manrope", accent: "#ff4a3a" }),
  look("forest", "Forest", "Night", { background: "forest", font: "dmsans", accent: "#ffc1d6", emphasis: "color" }),
  look("plum", "Plum", "Night", { background: "midnight-plum", font: "playfair", accent: "#ffc1d6", emphasis: "italic", glow: "tint" }),
  look("spotlight", "Spotlight", "Night", { background: "spotlight", frame: "graphite", font: "sora", weight: 700, accent: "#ff4a3a", glow: "soft" }),
  look("aurora", "Aurora", "Night", { background: "aurora", font: "manrope", weight: 800, accent: "#ffc1d6" }),
  look("nebula", "Nebula", "Night", { background: "nebula", frame: "midnight", font: "unbounded", weight: 700, accent: "#ffc1d6", glow: "tint", tracking: -0.04 }),
  look("lava", "Lava", "Night", { background: "lava", font: "bebas", accent: "#ffc1d6", emphasis: "color", case: "upper", tracking: 0.01, leading: 0.98 }),
  look("deep-sea", "Deep sea", "Night", { background: "deep-sea", frame: "deep-blue", font: "spacegrotesk", accent: "#ffc1d6", tracking: -0.04 }),
  // Texture: grain and pattern.
  look("signature", "Signature", "Texture", { background: "signature", font: "manrope", accent: "#ffc1d6" }),
  look("dusk", "Dusk", "Texture", { background: "dusk", frame: "white", font: "rounded", accent: "#ffc1d6" }),
  look("tide", "Tide", "Texture", { background: "tide", frame: "natural", font: "system", weight: 600, accent: "#ffc1d6" }),
  look("film-navy", "Film", "Texture", { background: "film-navy", frame: "glass", font: "newsreader", weight: 600, accent: "#ffc1d6", emphasis: "italic" }),
  look("riso", "Riso", "Texture", { background: "film-riso", frame: "band", font: "syne", weight: 800, accent: "#ff0000", emphasis: "marker", shadowKind: "hard" }),
  look("halftone", "Halftone", "Texture", { background: "halftone", frame: "clay-white", font: "anton", accent: "#f2361c", case: "upper", tracking: 0, leading: 1.02 }),
  look("dune", "Dune", "Texture", { background: "film-dune", frame: "desert", font: "garamond", weight: 600, accent: "#4a0a08", emphasis: "italic" }),
];
