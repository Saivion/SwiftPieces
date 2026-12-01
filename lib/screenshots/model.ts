// Screenshot Studio's data: what a project is made of, what Free and Pro each open, and the sizes
// App Store Connect takes. Everything here is plain data, shared by the renderer (render.ts), the
// studio (components/screenshots) and the export.
import type { GrainKind } from "@/lib/grain";

export type DeviceClass = "iphone" | "ipad";

/** One export size, exactly as App Store Connect lists it (portrait). */
export type Size = { id: string; device: DeviceClass; label: string; note: string; w: number; h: number; pro: boolean; folder: string };

/**
 * Screenshot sizes App Store Connect accepts (portrait). The 6.9-inch iPhone set is the one Apple
 * asks for and scales down from, so it is the free export; the rest come with Pro.
 */
export const SIZES: Size[] = [
  { id: "iphone-69", device: "iphone", label: "iPhone 6.9″", note: "Required. App Store Connect scales it down for smaller iPhones.", w: 1320, h: 2868, pro: false, folder: "iPhone-6.9" },
  { id: "iphone-65", device: "iphone", label: "iPhone 6.5″", note: "For apps that still list the 6.5-inch set.", w: 1284, h: 2778, pro: true, folder: "iPhone-6.5" },
  { id: "iphone-63", device: "iphone", label: "iPhone 6.3″", note: "iPhone 16 Pro and 17 Pro.", w: 1206, h: 2622, pro: true, folder: "iPhone-6.3" },
  { id: "iphone-61", device: "iphone", label: "iPhone 6.1″", note: "iPhone 14, 15 and 16.", w: 1179, h: 2556, pro: true, folder: "iPhone-6.1" },
  { id: "ipad-13", device: "ipad", label: "iPad 13″", note: "Required when the app runs on iPad.", w: 2064, h: 2752, pro: true, folder: "iPad-13" },
  { id: "ipad-11", device: "ipad", label: "iPad 11″", note: "iPad Pro 11-inch and iPad Air.", w: 1668, h: 2420, pro: true, folder: "iPad-11" },
];
export const sizeById = (id: string) => SIZES.find((s) => s.id === id) ?? SIZES[0];
/** The size the canvas draws for a device class: its largest. */
export const canvasSize = (device: DeviceClass) => (device === "ipad" ? SIZES[4] : SIZES[0]);

/* ---------- layouts ---------- */

export type LayoutId = "top" | "bottom" | "full" | "tilt" | "statement" | "pan-right" | "pan-left" | "free";
export type Layout = { id: LayoutId; name: string; hint: string; pro: boolean };
export const LAYOUTS: Layout[] = [
  { id: "top", name: "Headline on top", hint: "Words first, the screen rising from the bottom edge.", pro: false },
  { id: "bottom", name: "Headline below", hint: "The screen hangs from the top, words under it.", pro: false },
  { id: "full", name: "Whole phone", hint: "The whole device in view, a short line over it.", pro: false },
  { id: "tilt", name: "Tilted", hint: "The device leans, for one shot that breaks the row.", pro: true },
  { id: "statement", name: "Statement", hint: "Words only: a claim, an award, a number.", pro: true },
  { id: "pan-right", name: "Panorama, first half", hint: "The device runs off the right edge into the next shot.", pro: true },
  { id: "pan-left", name: "Panorama, second half", hint: "Picks up the previous shot's device from the left edge.", pro: true },
  { id: "free", name: "Placed by hand", hint: "The words and the device sit exactly where you put them. App Store templates are built this way.", pro: false },
];
export const layoutById = (id: string) => LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];

/* ---------- backgrounds ---------- */

export type Background =
  | { id: string; name: string; kind: "solid"; color: string; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "linear"; stops: string[]; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "mesh"; base: string; blobs: Array<[x: number, y: number, r: number, color: string]>; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "grain"; grain: GrainKind; swatch: string; dark: boolean; pro: boolean };

export const BACKGROUNDS: Background[] = [
  { id: "paper", name: "Paper", kind: "solid", color: "#f5f5f3", dark: false, pro: false },
  { id: "white", name: "White", kind: "solid", color: "#ffffff", dark: false, pro: false },
  { id: "ink", name: "Ink", kind: "solid", color: "#111111", dark: true, pro: false },
  { id: "dawn", name: "Dawn", kind: "linear", stops: ["#ffe9dc", "#ffb48f"], dark: false, pro: false },
  { id: "sky", name: "Sky", kind: "linear", stops: ["#e6efff", "#9dbfff"], dark: false, pro: false },
  { id: "night", name: "Night", kind: "linear", stops: ["#22223a", "#0a0a12"], dark: true, pro: false },
  { id: "peach", name: "Peach", kind: "mesh", base: "#ffe7dc", blobs: [[0.1, 0.1, 0.7, "#ffc1d6"], [0.95, 0.3, 0.6, "#ffb07a"], [0.4, 1, 0.8, "#ff8a5c"]], dark: false, pro: true },
  { id: "aurora", name: "Aurora", kind: "mesh", base: "#0d1030", blobs: [[0.1, 0.05, 0.7, "#6b33c9"], [1, 0.4, 0.7, "#2f6bff"], [0.3, 1, 0.8, "#12b8a6"]], dark: true, pro: true },
  { id: "iris", name: "Iris", kind: "mesh", base: "#efe9ff", blobs: [[0.05, 0.1, 0.7, "#e0d4ff"], [1, 0.35, 0.6, "#ffc1d6"], [0.5, 1.05, 0.8, "#9d7bff"]], dark: false, pro: true },
  { id: "signature", name: "Signature", kind: "grain", grain: "brand", swatch: "radial-gradient(90% 90% at 50% 100%, #4a0a08, #f2361c 45%, #ff8a5c 70%, #ffc1d6)", dark: true, pro: true },
  { id: "dusk", name: "Dusk", kind: "grain", grain: "template", swatch: "linear-gradient(180deg, #ffc2da, #e07ad0 45%, #6b33c9 75%, #170a36)", dark: true, pro: true },
  { id: "tide", name: "Tide", kind: "grain", grain: "flow", swatch: "linear-gradient(180deg, #b9cdff, #4d8dff 50%, #1f3fa8 78%, #070d2b)", dark: true, pro: true },
  { id: "flare", name: "Flare", kind: "grain", grain: "kit", swatch: "linear-gradient(180deg, #ffd9b0, #ff9a4a 50%, #e0561c 78%, #3a1205)", dark: true, pro: true },
  { id: "lagoon", name: "Lagoon", kind: "grain", grain: "block", swatch: "linear-gradient(180deg, #b6ecda, #2fc4a0 50%, #0b7a74 78%, #03222a)", dark: true, pro: true },
];
export const CUSTOM_BG = "custom";

/* ---------- frames and type ---------- */

export type FrameId = "black" | "natural" | "white" | "none" | "band" | "line";
export const FRAMES: Array<{ id: FrameId; name: string; pro: boolean; swatch: string }> = [
  { id: "black", name: "Black", pro: false, swatch: "#1b1b1d" },
  { id: "none", name: "No frame", pro: false, swatch: "transparent" },
  { id: "natural", name: "Natural", pro: true, swatch: "#b9b0a4" },
  { id: "white", name: "White", pro: true, swatch: "#ecebe7" },
  { id: "band", name: "White band", pro: true, swatch: "#ffffff" },
  { id: "line", name: "Outline", pro: true, swatch: "#111111" },
];

export type FontId = "manrope" | "system" | "rounded" | "serif" | "mono" | "poppins" | "fredoka" | "sourceserif";
/** `files`: faces the studio loads itself (public/fonts/studio, OFL), by weight. */
export const FONTS: Array<{ id: FontId; name: string; css: string; pro: boolean; face?: string; files?: Record<string, string> }> = [
  { id: "manrope", name: "Manrope", css: '"Manrope", "Manrope Fallback", sans-serif', pro: false },
  { id: "system", name: "SF Pro", css: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif', pro: false },
  { id: "rounded", name: "SF Rounded", css: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', pro: true },
  { id: "serif", name: "New York", css: 'ui-serif, "New York", Georgia, "Times New Roman", serif', pro: true },
  { id: "mono", name: "SF Mono", css: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', pro: true },
  { id: "poppins", name: "Poppins", css: '"SP Poppins", "Manrope", sans-serif', pro: false, face: "SP Poppins", files: { 500: "poppins-latin-500-normal", 600: "poppins-latin-600-normal", 700: "poppins-latin-700-normal", 800: "poppins-latin-800-normal" } },
  { id: "fredoka", name: "Fredoka", css: '"SP Fredoka", ui-rounded, "Manrope", sans-serif', pro: true, face: "SP Fredoka", files: { 500: "fredoka-latin-500-normal", 600: "fredoka-latin-600-normal", 700: "fredoka-latin-700-normal" } },
  { id: "sourceserif", name: "Source Serif", css: '"SP Source Serif", ui-serif, Georgia, serif', pro: true, face: "SP Source Serif", files: { 500: "source-serif-4-latin-500-normal", 600: "source-serif-4-latin-600-normal", 700: "source-serif-4-latin-700-normal" } },
];
export const fontById = (id: string) => FONTS.find((f) => f.id === id) ?? FONTS[0];
export const WEIGHTS = [500, 600, 700, 800] as const;

/* ---------- the project ---------- */

/** Where the device sits, over its layout's own place: offsets as fractions of the shot, a size multiplier, a tilt in degrees. */
export type Place = { x: number; y: number; scale: number; rotate: number };
export const NO_PLACE: Place = { x: 0, y: 0, scale: 1, rotate: 0 };

/** A band of the screen lifted off the device as a card of its own, larger and shadowed: depth, and the detail made readable. */
export type Pop = { /** The band's centre down the screen, 0 to 1. */ at: number; /** Its height, as a fraction of the screen. */ size: number; /** How far it leans off the device: -1 left, 0 centred, 1 right. */ side: number; /** Its width against the screen's. */ scale: number };
export const DEFAULT_POP: Pop = { at: 0.42, size: 0.2, side: 0, scale: 1.16 };

/** Where the words sit in a "free" layout: the edge they line up on and their top as fractions of the shot, their width, and the type sizes in thousandths of the shot's height. */
export type TextPlace = { x: number; y: number; w: number; size: number; sub: number; align: "left" | "center" | "right" };
export const DEFAULT_TEXT: TextPlace = { x: 0.5, y: 0.07, w: 0.88, size: 41, sub: 16, align: "center" };

/** Something laid over the shot: an award's laurels, a star rating, a review card, a sticker chip. */
export type OverlayKind = "laurel" | "stars" | "review" | "chip" | "text" | "press" | "picture";
export type Overlay = {
  id: string; kind: OverlayKind; text: string; sub?: string;
  /** Its centre, as fractions of the shot. */ x: number; y: number; scale: number; rotate: number;
  /** A colour of its own (words, laurels, a chip's fill). */ color?: string;
  /** Free words: how they line up on `x`, and how heavy. */ align?: "left" | "center" | "right"; weight?: number;
  /** A picture: the stored image (store.ts) it shows. */ image?: string;
};
export const OVERLAYS: Array<{ kind: OverlayKind; name: string; pro: boolean; text: string; sub?: string }> = [
  { kind: "chip", name: "Chip", pro: false, text: "New" },
  { kind: "stars", name: "Stars", pro: false, text: "4.9 · 120K ratings" },
  { kind: "laurel", name: "Laurels", pro: true, text: "App of\nthe Day" },
  { kind: "review", name: "Review", pro: true, text: "The one app I open every single morning.", sub: "A happy customer" },
  { kind: "text", name: "Words", pro: false, text: "No limits.\nNo ads." },
  { kind: "press", name: "Press", pro: true, text: "The Paper\nDAILY TECH\nMorning Post", sub: "As seen in" },
  { kind: "picture", name: "Picture", pro: false, text: "" },
];

export type Shot = {
  id: string;
  layout: LayoutId;
  /** Image ids (store.ts) by device class. A sample path ("/app-remixes/…") stands in until replaced. */
  image: Partial<Record<DeviceClass, string>>;
  /** A background of its own; unset follows the set's. */
  background?: string;
  /** The device moved, sized or tilted from where the layout puts it. */
  place?: Place;
  /** A second device behind the first, to one side, showing the neighbouring shot's screen. */
  back?: "left" | "right";
  /** Bands of the screen lifted off the device as cards. */
  pops?: Pop[];
  overlays?: Overlay[];
  /** In a "free" layout: where the words sit. */
  text?: TextPlace;
  /** In a "free" layout: no device, the words and overlays alone. */
  bare?: boolean;
  /** The device shows the screen of the shot before this one: one phone carried across two shots. */
  prev?: boolean;
  /** This shot's own words colour and frame, over the set's. */
  color?: string;
  frame?: FrameId;
};

/** A shot's words. In a headline, a word between *stars* is drawn in the set's highlight. */
export type Copy = { title: string; subtitle: string; /** A short label in a pill above the headline: a rating, a step, a category. */ eyebrow?: string };

export type Style = {
  background: string;
  /** The custom background colour, when background is CUSTOM_BG. */
  custom: string;
  frame: FrameId;
  font: FontId;
  weight: (typeof WEIGHTS)[number];
  align: "center" | "left";
  /** Words colour: "auto" reads the background. */
  ink: "auto" | "light" | "dark";
  /** A soft shadow under the device. */
  shadow: boolean;
  /** Light behind the device, lifting it off the ground. */
  glow?: "none" | "soft" | "strong";
  /** A colour of its own for the words, over `ink`. Unset: `ink` decides. */
  color?: string;
  /** The highlight colour for *starred* headline words. Unset: the default. */
  accent?: string;
  /** How a highlight is drawn: the word in colour, or a marker stroke behind it. */
  emphasis?: "color" | "marker";
  /** The subtitle's own colour and weight. Unset: a softer cut of the headline's, at Medium. */
  subColor?: string;
  subWeight?: number;
  /** The letter spacing, against the type size. Unset: the face's own tight setting. */
  tracking?: number;
  /** The headline's line height, against its size. Unset: 1.06. */
  leading?: number;
  /** The label above the headline: a washed pill, or an outline in the highlight colour. */
  label?: "pill" | "outline";
};
export const DEFAULT_ACCENT = "#ff5a36";
/** A background written out rather than picked: "#rrggbb", or two or three of them for a top-to-bottom gradient ("#a,#b"). */
export const isHexBackground = (id: string | undefined): id is string => !!id && id.startsWith("#");

export type Project = {
  v: 1;
  name: string;
  style: Style;
  shots: Shot[];
  /** Locales in order; the first is the source language. */
  locales: string[];
  /** Words by locale, then shot id. */
  copy: Record<string, Record<string, Copy>>;
  /** The App Store app this set was started from (a template's `app`), for the compare overlay. */
  ref?: string;
};

/** Looks that set the whole style at once. The Pro ones follow the Pro styles and templates. */
export type Preset = { id: string; name: string; pro: boolean; style: Partial<Style> };
export const PRESETS: Preset[] = [
  { id: "paper", name: "Paper", pro: false, style: { background: "paper", frame: "black", font: "manrope", weight: 700, ink: "auto" } },
  { id: "ink", name: "Ink", pro: false, style: { background: "ink", frame: "black", font: "manrope", weight: 700, ink: "auto" } },
  { id: "dawn", name: "Dawn", pro: false, style: { background: "dawn", frame: "black", font: "system", weight: 700, ink: "auto" } },
  { id: "signature", name: "Signature", pro: true, style: { background: "signature", frame: "black", font: "manrope", weight: 700, ink: "auto" } },
  { id: "dusk", name: "Dusk", pro: true, style: { background: "dusk", frame: "white", font: "rounded", weight: 700, ink: "auto" } },
  { id: "tide", name: "Tide", pro: true, style: { background: "tide", frame: "natural", font: "system", weight: 600, ink: "auto" } },
  { id: "editorial", name: "Editorial", pro: true, style: { background: "white", frame: "none", font: "serif", weight: 600, ink: "auto" } },
  { id: "aurora", name: "Aurora", pro: true, style: { background: "aurora", frame: "black", font: "manrope", weight: 800, ink: "auto" } },
];

/** App Store Connect locales, by the folder names fastlane deliver reads. */
export const LOCALES: Array<[code: string, name: string]> = [
  ["en-US", "English (U.S.)"], ["en-GB", "English (U.K.)"], ["en-AU", "English (Australia)"], ["en-CA", "English (Canada)"],
  ["es-ES", "Spanish (Spain)"], ["es-MX", "Spanish (Mexico)"], ["fr-FR", "French"], ["fr-CA", "French (Canada)"], ["de-DE", "German"],
  ["it", "Italian"], ["pt-BR", "Portuguese (Brazil)"], ["pt-PT", "Portuguese (Portugal)"], ["nl-NL", "Dutch"], ["sv", "Swedish"],
  ["da", "Danish"], ["no", "Norwegian"], ["fi", "Finnish"], ["pl", "Polish"], ["cs", "Czech"], ["sk", "Slovak"], ["hu", "Hungarian"],
  ["ro", "Romanian"], ["hr", "Croatian"], ["el", "Greek"], ["tr", "Turkish"], ["uk", "Ukrainian"], ["ru", "Russian"], ["ca", "Catalan"],
  ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Chinese (Simplified)"], ["zh-Hant", "Chinese (Traditional)"], ["hi", "Hindi"],
  ["id", "Indonesian"], ["ms", "Malay"], ["th", "Thai"], ["vi", "Vietnamese"], ["ar-SA", "Arabic"], ["he", "Hebrew"],
];
export const localeName = (code: string) => LOCALES.find((l) => l[0] === code)?.[1] ?? code;
export const RTL = new Set(["ar-SA", "he"]);

/** What Free opens: a set this long, one language. */
export const FREE_SHOTS = 5;
export const MAX_SHOTS = 10;

let n = 0;
export const newId = () => `${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const DEFAULT_STYLE: Style = { background: "paper", custom: "#ff5a36", frame: "black", font: "manrope", weight: 700, align: "center", ink: "auto", shadow: true };

/** The set a first visit opens on: three sample screens from the Playground's free remixes. */
export function sampleProject(): Project {
  const shots: Shot[] = [
    { id: "s1", layout: "top", image: { iphone: "/app-remixes/pocket-casts-2.webp" } },
    { id: "s2", layout: "bottom", image: { iphone: "/app-remixes/timepage-7.webp" } },
    { id: "s3", layout: "top", image: { iphone: "/app-remixes/waterllama-2.webp" } },
  ];
  return {
    v: 1,
    name: "My app",
    style: { ...DEFAULT_STYLE },
    shots,
    locales: ["en-US"],
    copy: {
      "en-US": {
        s1: { title: "Every show,\nin one place", subtitle: "Pick up right where you left off." },
        s2: { title: "Your week\nat a glance", subtitle: "Plans, busy days and what's next." },
        s3: { title: "Drink, and\nwatch it fill", subtitle: "A goal you can see." },
      },
    },
  };
}

/** A screen the site provides (ours under /, or a template's real screen on Apple's CDN), not one stored in this browser. */
export const isSample = (image: string | undefined) => !!image && (image.startsWith("/") || image.startsWith("https://"));

/** A shot's words in a locale, falling back to the source language. */
export function copyOf(p: Project, shotId: string, locale: string): Copy {
  const source = p.copy[p.locales[0]]?.[shotId];
  const own = p.copy[locale]?.[shotId];
  // A translation without a label of its own shows the source's.
  return own ? { ...own, eyebrow: own.eyebrow ?? source?.eyebrow } : source ?? { title: "", subtitle: "" };
}

/** What in a project needs Pro, in the words the export sheet shows. Empty: the project is all Free. */
export function proUses(p: Project): string[] {
  const out: string[] = [];
  const bgs = new Set([p.style.background, ...p.shots.map((s) => s.background).filter(Boolean)]);
  if ([...bgs].some((id) => !isHexBackground(id) && BACKGROUNDS.find((b) => b.id === id)?.pro)) out.push("a Pro background");
  if ([p.style.frame, ...p.shots.map((s) => s.frame)].some((id) => id && FRAMES.find((f) => f.id === id)?.pro)) out.push("a Pro frame");
  if (fontById(p.style.font).pro) out.push("a Pro font");
  if (p.shots.some((s) => layoutById(s.layout).pro)) out.push("a Pro layout");
  if (p.shots.some((s) => s.pops?.length)) out.push("a pop-out");
  if (p.shots.some((s) => s.back)) out.push("a second device");
  if (p.shots.some((s) => s.overlays?.some((o) => OVERLAYS.find((k) => k.kind === o.kind)?.pro))) out.push("laurels, press or a review card");
  if (p.shots.length > FREE_SHOTS) out.push(`more than ${FREE_SHOTS} screenshots`);
  if (p.locales.length > 1) out.push("more than one language");
  return out;
}
