// Screenshot Studio's data: what a project is made of, what Free and Pro each open, and the sizes
// App Store Connect takes. Everything here is plain data, shared by the renderer (render.ts), the
// studio (components/screenshots) and the export.
import type { GrainKind } from "@/lib/grain";

export type DeviceClass = "iphone" | "ipad";

/** One export size, exactly as App Store Connect lists it (portrait). */
export type Size = { id: string; device: DeviceClass; label: string; note: string; w: number; h: number; pro: boolean; folder: string; /** One of the sets App Store Connect asks for (the rest it scales from these). */ required?: boolean };

/**
 * Screenshot sizes App Store Connect accepts (portrait), one per display slot, checked against
 * Apple's screenshot specifications and fastlane deliver's size table (2026-12). Each size must sit
 * in its own slot: fastlane files 1179×2556 and 1206×2622 under the same 6.3″ slot, so 6.1″ is
 * 1170×2532. Apple asks only for 6.9″ (and 13″ on iPad) and scales the rest down from them.
 */
export const SIZES: Size[] = [
  { id: "iphone-69", device: "iphone", label: "iPhone 6.9″", note: "Required. Scaled down for smaller iPhones.", w: 1320, h: 2868, pro: false, folder: "iPhone-6.9", required: true },
  { id: "iphone-65", device: "iphone", label: "iPhone 6.5″", note: "iPhone 14 Plus, 13 Pro Max, 11, XR", w: 1284, h: 2778, pro: true, folder: "iPhone-6.5" },
  { id: "iphone-63", device: "iphone", label: "iPhone 6.3″", note: "iPhone 17, 17 Pro, 16 Pro, 16, 15", w: 1206, h: 2622, pro: true, folder: "iPhone-6.3" },
  { id: "iphone-61", device: "iphone", label: "iPhone 6.1″", note: "iPhone 17e, 16e, 14, 13, 12", w: 1170, h: 2532, pro: true, folder: "iPhone-6.1" },
  { id: "ipad-13", device: "ipad", label: "iPad 13″", note: "Required for iPad apps. Scaled down for smaller iPads.", w: 2064, h: 2752, pro: true, folder: "iPad-13", required: true },
  { id: "ipad-11", device: "ipad", label: "iPad 11″", note: "iPad Pro 11″, iPad Air, iPad, iPad mini", w: 1668, h: 2420, pro: true, folder: "iPad-11" },
];
export const sizeById = (id: string) => SIZES.find((s) => s.id === id) ?? SIZES[0];

/** Which way up the set stands. App Store Connect takes every size either way round. */
export type Orientation = "portrait" | "landscape";
/** A size turned to an orientation: landscape swaps its width and height. */
export const turned = (s: Size, o: Orientation = "portrait"): Size => (o === "landscape" ? { ...s, w: s.h, h: s.w } : s);
/** The size the canvas draws for a device class: its largest, turned the set's way. */
export const canvasSize = (device: DeviceClass, o: Orientation = "portrait") => turned(device === "ipad" ? SIZES[4] : SIZES[0], o);

/* ---------- layouts ---------- */

export type LayoutId = "top" | "bottom" | "full" | "tilt" | "statement" | "pan-right" | "pan-left" | "free" | "side";
/** `landscape`: only offered for a landscape set (a portrait shot lays it out as "Headline on top"). */
export type Layout = { id: LayoutId; name: string; hint: string; pro: boolean; landscape?: boolean };
export const LAYOUTS: Layout[] = [
  { id: "top", name: "Headline on top", hint: "Words first, the screen rising from the bottom edge.", pro: false },
  { id: "bottom", name: "Headline below", hint: "The screen hangs from the top, words under it.", pro: false },
  { id: "full", name: "Whole phone", hint: "The whole device in view, a short line over it.", pro: false },
  { id: "tilt", name: "Tilted", hint: "The device leans, for one shot that breaks the row.", pro: true },
  { id: "statement", name: "Statement", hint: "Words only: a claim, an award, a number.", pro: true },
  { id: "pan-right", name: "Panorama, first half", hint: "The device runs off the right edge into the next shot.", pro: true },
  { id: "pan-left", name: "Panorama, second half", hint: "Picks up the previous shot's device from the left edge.", pro: true },
  { id: "side", name: "Words beside", hint: "The words on the left, the device beside them.", pro: false, landscape: true },
  { id: "free", name: "Placed by hand", hint: "The words and the device sit exactly where you put them. App Store templates are built this way.", pro: false },
];
export const layoutById = (id: string) => LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];

/* ---------- backgrounds ---------- */

/** `noise`: film grain laid over the field, 0 to 1. `angle`: a gradient's direction in CSS degrees (180 runs top to bottom). */
export type Background =
  | { id: string; name: string; kind: "solid"; color: string; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "linear"; stops: string[]; angle?: number; noise?: number; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "radial"; stops: string[]; /** The centre, as fractions of the shot. */ at: [number, number]; noise?: number; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "mesh"; base: string; blobs: Array<[x: number, y: number, r: number, color: string]>; noise?: number; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "grain"; grain: GrainKind; swatch: string; dark: boolean; pro: boolean }
  | { id: string; name: string; kind: "pattern"; base: string; ink: string; pattern: PatternId; /** Its cell, in thousandths of the shot's height. */ size: number; dark: boolean; pro: boolean };
export type PatternId = "dots" | "grid" | "lines" | "diagonal" | "checks" | "halftone" | "waves" | "plus";

export { BACKGROUNDS, BG_GROUPS, bgGroup } from "./library";
export const CUSTOM_BG = "custom";

/* ---------- frames and type ---------- */

/** A device finish. `metal`: a lit band with a black rim; `clay`: a matte shell; `flat`: a plain border; `glass`: a frosted edge. */
export type FrameId = string;
export type Frame = { id: FrameId; name: string; group: string; pro: boolean; kind: "metal" | "clay" | "flat" | "glass" | "none"; edge: [string, string]; button: string; /** A flat frame's width, as a fraction of the screen's. */ pad?: number; /** Clay in the set's highlight colour. */ accent?: boolean; swatch: string };
export { FRAMES, FRAME_GROUPS, frameById } from "./library";

export type FontId = string;
/** `files`: faces the studio loads itself (public/fonts/studio, OFL), by weight; `italic` the same for its italics. `range`: one file covers every weight (a single-weight display face). */
export type Font = { id: FontId; name: string; group: string; css: string; pro: boolean; face?: string; files?: Record<string, string>; italic?: Record<string, string>; range?: boolean };
export { FONTS, FONT_GROUPS } from "./library";
import { FONTS as ALL_FONTS, BADGES as ALL_BADGES, BACKGROUNDS as ALL_BGS, FRAMES as ALL_FRAMES } from "./library";
export const fontById = (id: string) => ALL_FONTS.find((f) => f.id === id) ?? ALL_FONTS[0];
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

/** Something laid over the shot: an award, a rating, a review, a stat, a label, a mark, words or a picture. */
export type OverlayKind = "laurel" | "award" | "stars" | "review" | "stat" | "chip" | "notice" | "list" | "platform" | "press" | "mark" | "text" | "picture";
export type Overlay = {
  id: string; kind: OverlayKind; text: string; sub?: string;
  /** Which of its kind's looks it wears (library.ts BADGES); unset, the kind's first. */ look?: string;
  /** Its centre, as fractions of the shot. */ x: number; y: number; scale: number; rotate: number;
  /** A colour of its own (words, laurels, a chip's fill). */ color?: string;
  /** Its accent (stars, hearts, faces, fills): a colour, or BRAND_ACCENT for the brand ramp. Unset: the set's `pieces`. */ accent?: string;
  /** Free words: how they line up on `x`, and how heavy. */ align?: "left" | "center" | "right"; weight?: number;
  /** A picture: the stored image (store.ts) it shows. */ image?: string;
};
/** One badge in the library: a kind in one look, with the words it starts with and what its fields are called. */
export type Badge = { id: string; kind: OverlayKind; look?: string; name: string; group: string; pro: boolean; text: string; sub?: string; color?: string; textLabel?: string | null; subLabel?: string | null };
export { BADGES, BADGE_GROUPS } from "./library";
/** The library entry an overlay was made from. */
export const badgeOf = (o: Pick<Overlay, "kind" | "look">) => ALL_BADGES.find((b) => b.kind === o.kind && (b.look ?? "") === (o.look ?? "")) ?? ALL_BADGES.find((b) => b.kind === o.kind);
/** Kept for older callers: one entry per kind. */
export const OVERLAYS = ALL_BADGES.filter((b, i, a) => a.findIndex((x) => x.kind === b.kind) === i);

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
  /** How the words line up in a layout. Leading and trailing follow the language: right to left swaps them. */
  align: "center" | "left" | "right";
  /** Words colour: "auto" reads the background. */
  ink: "auto" | "light" | "dark";
  /** A shadow under the device. */
  shadow: boolean;
  /** How the shadow falls, when on. Unset: soft. */
  shadowKind?: "soft" | "lifted" | "long" | "hard";
  /** Light behind the device, lifting it off the ground: white, or tinted with the highlight colour. */
  glow?: "none" | "soft" | "strong" | "tint";
  /** A colour of its own for the words, over `ink`. Unset: `ink` decides. */
  color?: string;
  /** The highlight colour for *starred* headline words. Unset: the default. */
  accent?: string;
  /** The accent every piece wears unless it has its own. Unset: the brand ramp. */
  pieces?: string;
  /** How a highlight is drawn: the word in colour, or a marker stroke behind it. */
  emphasis?: "color" | "marker" | "underline" | "italic";
  /** Headlines in capitals. */
  case?: "upper";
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
/** The Pro badge's colours (app/globals.css .pro-badge): light pink, hot pink, red-orange, red, wine. The studio's accents come from these. */
export const BRAND = { /** The logo's red: the studio's main accent. */ logo: "#ff0000", pink: "#ffc1d6", hot: "#ff005c", orange: "#ff4a3a", red: "#f2361c", wine: "#4a0a08" } as const;
export const DEFAULT_ACCENT = BRAND.logo;
/** A piece's accent set back to the brand ramp, over a set-wide one. */
export const BRAND_ACCENT = "brand";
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
  /** Which way up every shot stands. Unset: portrait. */
  orientation?: Orientation;
};
export const orientationOf = (p: Pick<Project, "orientation">): Orientation => p.orientation ?? "portrait";

/** Looks that set the whole style at once: a ground, a frame, a face and a highlight chosen together. */
export type Preset = { id: string; name: string; group: string; pro: boolean; style: Partial<Style> };
export { PRESETS, LOOK_GROUPS, TYPE_STYLES, TYPE_GROUPS } from "./library";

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

/** The longest set the App Store shows. */
export const MAX_SHOTS = 10;

let n = 0;
export const newId = () => `${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const DEFAULT_STYLE: Style = { background: "paper", custom: "#ff0000", frame: "black", font: "manrope", weight: 700, align: "center", ink: "auto", shadow: false };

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
        s1: { title: "Every show,\nin *one place*", subtitle: "Pick up right where you left off." },
        s2: { title: "Your week\nat a *glance*", subtitle: "Plans, busy days and what's next." },
        s3: { title: "Drink, and\nwatch it *fill*", subtitle: "A goal you can see." },
      },
    },
  };
}

/** A new set with nothing in it yet: one empty shot to drop a screenshot on. */
export function blankProject(): Project {
  const id = newId();
  return {
    v: 1,
    name: "My app",
    style: { ...DEFAULT_STYLE },
    shots: [{ id, layout: "top", image: {} }],
    locales: ["en-US"],
    copy: { "en-US": { [id]: { title: "Say what\nthis screen *does*", subtitle: "One line that adds to it." } } },
  };
}

/** Whether a headline marks any words with *stars* for the highlight. */
export const hasHighlight = (title: string) => /\*[^*\n]+\*/.test(title);
/** Marks a headline's last word for the highlight, leaving its punctuation outside the stars. */
export function markLastWord(title: string) {
  if (hasHighlight(title)) return title;
  const m = title.match(/([^\s*]+?)([.,!?;:…]*)(\s*)$/u);
  if (!m || !m[1]) return title;
  return title.slice(0, m.index) + `*${m[1]}*${m[2]}${m[3]}`;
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

