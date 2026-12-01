// Templates: whole sets to start from. Each follows a way of laying out App Store screenshots that
// apps in the store use today (the pattern, not any one app's artwork), written as plain data: a
// style, and a run of shots with their layouts, backgrounds and words. Using one keeps your
// screenshots and rewrites the set around them; every piece stays editable afterwards.
import { screenId, type Cut } from "./screens";
import realScreens from "./real-screens.json";
import { DEFAULT_POP, DEFAULT_STYLE, DEFAULT_TEXT, isSample, newId, proUses, sampleProject, type Copy, type FrameId, type TextPlace, type LayoutId, type Overlay, type Place, type Pop, type Project, type Shot, type Style } from "./model";

export type TemplateShot = {
  layout: LayoutId; background?: string; eyebrow?: string; title: string; subtitle: string;
  /** Depth: the device moved or tilted, a second one behind it, a band of the screen popped out, things laid over. */
  place?: Partial<Place>; back?: "left" | "right"; pops?: Array<Partial<Pop>>; overlays?: Array<Partial<Overlay> & Pick<Overlay, "kind" | "text">>;
  /** A "free" layout: where the words sit, no device at all, this shot's own words colour and frame. */
  text?: Partial<TextPlace>; bare?: boolean; color?: string; frame?: FrameId; prev?: boolean;
};
export type Template = {
  id: string;
  name: string;
  /** What the pattern is, in a line. */
  pattern: string;
  /** Where in the App Store it is common. */
  seen: string;
  /** Why it works: what a store visitor reads from it. */
  why: string;
  style: Partial<Style>;
  shots: TemplateShot[];
  /** The App Store app whose current screenshot set this one is rebuilt from (a slug of lib/apps/app-store.json). */
  app?: string;
  /** That app's name, short. */
  appName?: string;
  /** Screens of ours a preview fills the set with, in order, until yours are in. Unset: the sample set's. */
  samples?: string[];
  /** Where each shot's screen sits in the app's live App Store shot of the same place (null: a words-only shot), so the set can open on the app's own screens. Filled from lib/screenshots/real-screens.json. */
  real?: Array<Cut | null>;
};

/**
 * Our Playground remix of an app, one screen per App Store shot: shot i holds the screen we rebuilt from that shot
 * (lib/apps/library.ts maps them). A number is a step of the remix; "n3" is a screen made for shot 3, where the
 * store shows something the remix has no screen for (a lock screen, widgets, a watch).
 */
const remix = (slug: string, order: string) => order.split(" ").map((k) => `/app-remixes/studio/${slug}-${k}.webp`);

/** An app's live App Store listing, as the gallery shows it beside our rebuild: the reference, never part of an export. */
export type StoreRef = { name: string; developer: string; icon: string; url: string; shots: string[] };

/** Each app-inspired template's screen cuts, by template id: found by edge detection on the live store shots, then checked by eye (a shot whose screen is a watch, a desktop or hard to cut stays null). */
const REAL = realScreens as Record<string, Array<Cut | null>>;

export const TEMPLATES: Template[] = [
  {
    id: "big-type",
    name: "Big type",
    pattern: "One short claim per shot in heavy type, the screen rising under it.",
    seen: "Productivity, utilities and most apps on the Today tab",
    why: "Reads at search-result size, where the first three shots are an inch tall.",
    style: { background: "paper", frame: "black", font: "manrope", weight: 800, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "top", title: "Plan your\nwhole week", subtitle: "Everything due, in one calm list." },
      { layout: "bottom", title: "Done in\ntwo taps", subtitle: "Add, check off, move on." },
      { layout: "top", title: "Never miss\na deadline", subtitle: "Gentle reminders, right on time." },
      { layout: "bottom", title: "Yours on\nevery device", subtitle: "iPhone, iPad and the web." },
    ],
  },
  {
    id: "colour-blocks",
    name: "Colour blocks",
    pattern: "Every shot on its own flat brand colour, white words, one idea each.",
    seen: "Banking, food delivery and language-learning apps",
    why: "The row reads as a colour bar in search, so the set is recognised before a word is read.",
    style: { background: "paper", frame: "black", font: "manrope", weight: 800, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "top", background: "#2f5bff", title: "Money,\nmade simple", subtitle: "One app for every account." },
      { layout: "top", background: "#ff5a36", title: "Send it\nin seconds", subtitle: "To anyone, with no fees." },
      { layout: "top", background: "#12a67c", title: "Watch your\nsavings grow", subtitle: "Round up every purchase." },
      { layout: "top", background: "#7a3cf0", title: "Spend\nanywhere", subtitle: "A card that works worldwide." },
      { layout: "top", background: "#141414", title: "Locked\ndown tight", subtitle: "Face ID on every payment." },
    ],
  },
  {
    id: "dark-labels",
    name: "Dark with labels",
    pattern: "Dark ground, a small label naming the feature, then the claim.",
    seen: "Trading, music and pro tools",
    why: "The label lets a visitor scan features like a contents page; dark makes the screens glow.",
    style: { background: "night", frame: "black", font: "system", weight: 700, align: "left", ink: "auto", shadow: true },
    shots: [
      { layout: "top", eyebrow: "Markets", title: "Every price,\nlive", subtitle: "Stocks, funds and crypto in one feed." },
      { layout: "top", eyebrow: "Charts", title: "See the move\nbefore it's news", subtitle: "Pro charts, no desktop needed." },
      { layout: "top", eyebrow: "Alerts", title: "Know the\nsecond it hits", subtitle: "Price alerts that never sleep." },
      { layout: "top", eyebrow: "Portfolio", title: "All you own,\nat a glance", subtitle: "Gains and losses, updated live." },
    ],
  },
  {
    id: "steps",
    name: "Numbered steps",
    pattern: "The whole phone in view, each shot one numbered step of the first use.",
    seen: "Habit trackers, onboarding-led and how-it-works apps",
    why: "Shows the product is easy: three steps and you're in.",
    style: { background: "sky", frame: "black", font: "manrope", weight: 700, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "full", eyebrow: "Step 1", title: "Pick a habit", subtitle: "Start with one. Small is fine." },
      { layout: "full", eyebrow: "Step 2", title: "Check in daily", subtitle: "One tap, any time of day." },
      { layout: "full", eyebrow: "Step 3", title: "Watch it stick", subtitle: "Streaks that forgive a missed day." },
    ],
  },
  {
    id: "highlighter",
    name: "Highlighter",
    pattern: "Plain white, leading-aligned type, one word in each headline under a marker stroke.",
    seen: "Notes, study and education apps",
    why: "The marked word is the benefit, and it is all a fast scroller reads.",
    style: { background: "white", frame: "black", font: "manrope", weight: 800, align: "left", ink: "auto", shadow: true, accent: "#ffd84a", emphasis: "marker" },
    shots: [
      { layout: "top", title: "Notes that\n*organise* themselves", subtitle: "Write first. Sorting is automatic." },
      { layout: "top", title: "Find anything\nin *seconds*", subtitle: "Search every word, even in photos." },
      { layout: "bottom", title: "Study with\n*flashcards*", subtitle: "Made from your own notes." },
      { layout: "top", title: "Works\n*offline*, always", subtitle: "Your notes live on your phone." },
    ],
  },
  {
    id: "one-colour-word",
    name: "One word in colour",
    pattern: "Soft gradient, dark type, a single word per headline in the brand colour.",
    seen: "Wellness, budgeting and subscription apps",
    why: "Brand colour without a loud background, so the screen stays the hero.",
    style: { background: "dawn", frame: "black", font: "system", weight: 700, align: "center", ink: "dark", shadow: true, accent: "#e8421f", emphasis: "color" },
    shots: [
      { layout: "top", title: "Sleep *better*,\nstarting tonight", subtitle: "A wind-down made for you." },
      { layout: "bottom", title: "Wake up\n*rested*", subtitle: "Smart alarms in your lightest sleep." },
      { layout: "top", title: "See what\n*helps*", subtitle: "Trends across weeks, not just nights." },
    ],
  },
  {
    id: "social-proof",
    name: "Proof first",
    pattern: "The first shot is words only: the rating, the award or the number. Features follow.",
    seen: "Health and fitness, and most top-grossing subscription apps",
    why: "The first shot is the one everyone sees. Proof there lifts the rest.",
    style: { background: "peach", frame: "black", font: "manrope", weight: 800, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "statement", title: "The workout\napp people\nstick with", subtitle: "", overlays: [{ kind: "stars", text: "4.9 · 120K ratings", x: 0.5, y: 0.29, scale: 1.5 }, { kind: "laurel", text: "App of\nthe Day", sub: "in 40 countries", x: 0.5, y: 0.76, scale: 1.4 }] },
      { layout: "top", title: "A plan built\naround you", subtitle: "Adapts every week to how you did." },
      { layout: "bottom", title: "Coaching in\nevery move", subtitle: "Form cues as you go." },
      { layout: "top", title: "Progress you\ncan see", subtitle: "Strength, streaks and personal bests." },
    ],
  },
  {
    id: "layered",
    name: "Layered",
    pattern: "Depth in every shot: a second phone behind the first, a band of the screen popped out, a review card floating over the foot.",
    seen: "Top-charting health, finance and productivity apps",
    why: "Layers pull the eye to one detail per shot, and make a flat screen feel like a product.",
    style: { background: "iris", frame: "black", font: "manrope", weight: 800, align: "center", ink: "auto", shadow: true, glow: "soft" },
    shots: [
      { layout: "top", title: "Everything,\nin one place", subtitle: "", back: "right", place: { x: -0.1, scale: 0.94 } },
      { layout: "top", title: "The detail\nthat matters", subtitle: "", pops: [{ at: 0.4, size: 0.22, scale: 1.2 }] },
      { layout: "top", title: "Loved by\nthousands", subtitle: "", place: { scale: 0.8, y: -0.08 }, overlays: [{ kind: "review", text: "The one app I open every single morning.", sub: "A happy customer", x: 0.5, y: 0.84, scale: 1.15 }] },
      { layout: "tilt", title: "Yours in\nminutes", subtitle: "", overlays: [{ kind: "chip", text: "Free to start", x: 0.7, y: 0.23, rotate: 8 }] },
    ],
  },
  {
    id: "panorama",
    name: "Panorama",
    pattern: "One device shared across the first two shots, so the row reads as a single picture.",
    seen: "Travel, photo and maps apps",
    why: "Search shows shots side by side. A device crossing the gap pulls the eye across the row.",
    style: { background: "tide", frame: "natural", font: "system", weight: 700, align: "left", ink: "auto", shadow: true },
    shots: [
      { layout: "pan-right", title: "Go further", subtitle: "Trips planned in minutes." },
      { layout: "pan-left", title: "See more", subtitle: "Every stop on one map." },
      { layout: "top", title: "Book the\nwhole trip", subtitle: "Flights, stays and trains together." },
      { layout: "top", title: "Travel\noffline", subtitle: "Maps and tickets with no signal." },
    ],
  },
  {
    id: "editorial",
    name: "Editorial",
    pattern: "Serif headlines on white, the screen with no device frame, like a magazine page.",
    seen: "Reading, journaling and news apps",
    why: "Signals calm and craft, and lets a content-heavy screen fill the shot.",
    style: { background: "white", frame: "none", font: "serif", weight: 600, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "top", title: "A quiet place\nto write", subtitle: "No feeds. No noise. Just the page." },
      { layout: "bottom", title: "Every day,\nkept", subtitle: "Entries, photos and places together." },
      { layout: "top", title: "Look back\na year", subtitle: "On this day, every day." },
    ],
  },
  {
    id: "tilted-hero",
    name: "Tilted hero",
    pattern: "A leaning device opens the set on a rich gradient, then the shots straighten up.",
    seen: "Games, social and creator tools",
    why: "The tilt breaks the grid of upright phones around it in search.",
    style: { background: "aurora", frame: "black", font: "manrope", weight: 800, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "tilt", eyebrow: "New", title: "Make it\nyours", subtitle: "Edit, remix and post in one place." },
      { layout: "top", title: "Effects that\nfeel alive", subtitle: "Hundreds, and new ones weekly." },
      { layout: "top", title: "Share it\neverywhere", subtitle: "One tap to every platform." },
    ],
  },
  {
    id: "pastel-series",
    name: "Pastel series",
    pattern: "A different soft pastel behind every shot, rounded type, a white device.",
    seen: "Kids, mood and self-care apps",
    why: "Friendly at a glance, and the changing colour says there is more than one thing inside.",
    style: { background: "paper", frame: "white", font: "rounded", weight: 700, align: "center", ink: "dark", shadow: true },
    shots: [
      { layout: "top", background: "#ffe1ea", title: "How are you\nfeeling?", subtitle: "Check in with one tap." },
      { layout: "top", background: "#dff0ff", title: "Find your\npatterns", subtitle: "See what lifts your days." },
      { layout: "top", background: "#e4f6df", title: "Small steps,\nevery day", subtitle: "Tiny habits that add up." },
      { layout: "top", background: "#fff1cf", title: "Be kind\nto yourself", subtitle: "Reminders written with care." },
    ],
  },
  {
    id: "signature",
    name: "Signature",
    pattern: "The SwiftPieces Signature grain behind every shot, one bold line per screen.",
    seen: "SwiftPieces' own look, for launches that should stand apart",
    why: "A textured ground no template site has, seeded so every shot differs.",
    style: { background: "signature", frame: "black", font: "manrope", weight: 700, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "top", title: "The interface\nis already built", subtitle: "Start from screens that ship." },
      { layout: "bottom", title: "Change one\nstyle", subtitle: "Every screen follows." },
      { layout: "top", title: "Ship this\nweek", subtitle: "Real SwiftUI, yours to keep." },
    ],
  },
];


/**
 * Rebuilt from sets in the App Store today. Each takes an app's current screenshots as the
 * reference (the gallery shows them beside it) and rebuilds what makes the set: the ground colours,
 * where the words sit, the type, the device. The words are placeholders of ours, and the app's own
 * illustrations, logo and screens are not part of the template: the set is filled with yours.
 */
/** A device in a "free" layout by what you would measure on a real screenshot: its width and its top edge as fractions of the shot, its centre across, its tilt. */
const dv = (width: number, top: number, cx = 0.5, rotate = 0): Partial<Place> => ({ scale: width / 0.8, x: cx - 0.5, y: top + 0.478 * width - 0.5, rotate });
/** A free shot: the words' top, headline size and subtitle size, then the rest. */
const fr = (y: number, size: number, title: string, rest: Partial<TemplateShot> & { sub?: number; tx?: number; tw?: number; align?: TextPlace["align"] } = {}): TemplateShot => {
  const { sub, tx, tw, align, ...shot } = rest;
  return { layout: "free", title, subtitle: "", ...shot, text: { y, size, sub: sub ?? 16, align: align ?? "center", x: tx ?? (align === "left" ? 0.09 : 0.5), w: tw ?? 0.9 } };
};

export const INSPIRED: Template[] = [
  {
    id: "like-storygraph", app: "storygraph", appName: "StoryGraph",
    name: "Warm paper, one ink",
    pattern: "A warm off-white ground, the whole phone in view, short teal headlines that swap from above the phone to below it.",
    seen: "Reading and tracking apps", why: "One colour of ink on paper is calm, and the up-down rhythm keeps a long row from blurring.",
    style: { background: "#fefaf9", frame: "black", font: "poppins", tracking: -0.005, weight: 700, leading: 1.12, ink: "auto", color: "#12808a", shadow: false }, samples: remix("storygraph", "0 2 n2 1 3 4 n6 5"),
    shots: [
      fr(0.085, 37, "Keep track of\nyour books", { place: dv(0.71, 0.23) }),
      fr(0.845, 35, "Discover\ninsights about\nyour reading", { place: dv(0.71, 0.077) }),
      fr(0.075, 37, "See how your\nhabits change\nover time", { place: dv(0.71, 0.23) }),
      fr(0.825, 31, "Get recommendations\nbased on your fave\ntopics, previous reads,\nand similar readers", { place: dv(0.71, 0.077) }),
      fr(0.07, 34, "Build consistent\nreading habits with a\ncustomisable streak", { place: dv(0.71, 0.23) }),
      fr(0.835, 36, "See what your\nfriends are\nreading...", { place: dv(0.71, 0.077) }),
      fr(0.09, 38, "... and read\nwith friends", { place: dv(0.71, 0.23) }),
      fr(0.825, 35, "Take part in reading\nchallenges with the\ncommunity", { place: dv(0.71, 0.077) }),
    ],
  },
  {
    id: "like-daylio", app: "daylio", appName: "Daylio",
    name: "A colour per step",
    pattern: "Each shot on its own saturated flat colour, a white rounded headline naming one action, a white phone rising.",
    seen: "Mood, habit and lifestyle apps", why: "Each colour is one step, so the row reads as a walk through the app.",
    style: { background: "#00b98d", frame: "band", font: "fredoka", tracking: 0, weight: 700, leading: 1.12, ink: "light", shadow: true }, samples: remix("daylio", "n0 0 1 3 4 5 n6 2"),
    shots: [
      fr(0.03, 20, "", { background: "#00b98d", frame: "none", place: dv(0.875, 0.415), overlays: [{ kind: "laurel", text: "App of\nthe Day", sub: "", x: 0.5, y: 0.135, scale: 2.05 }, { kind: "press", text: "The Paper | Morning Post\nDAILY TECH | lifewire", sub: "THEY TALK ABOUT US", x: 0.5, y: 0.315, scale: 1.2 }] }),
      fr(0.082, 45, "Select Mood", { background: "#019be3", place: dv(0.82, 0.21) }),
      fr(0.082, 45, "Select Activities", { background: "#ff6e71", place: dv(0.82, 0.21) }),
      fr(0.055, 45, "Keep Track of\nYour Life", { background: "#2dcc70", place: dv(0.82, 0.21) }),
      fr(0.082, 45, "Explore Charts", { background: "#00b98d", place: dv(0.82, 0.21) }),
      fr(0.082, 45, "Year in Pixels", { background: "#ffa60c", place: dv(0.82, 0.21) }),
      fr(0.082, 43, "Locked & Private", { background: "#3e5463", place: dv(0.82, 0.21) }),
      fr(0.037, 39, "Discover\nFormatting and\nWriting Prompts", { background: "#019be3", place: dv(0.82, 0.21) }),
    ],
  },
  {
    id: "like-tricount", app: "tricount", appName: "Tricount",
    name: "One brand blue",
    pattern: "The same brand blue behind every shot, a tilted phone to open, then white two-line headlines over a rising phone.",
    seen: "Payments and money-sharing apps", why: "A single colour makes the whole row one block of brand in search results.",
    style: { background: "#4a6cf7", frame: "black", font: "poppins", tracking: -0.005, weight: 700, leading: 1.26, ink: "light", shadow: true, subWeight: 500 }, samples: remix("tricount", "1 0 0 4 1 5 3 2"),
    shots: [
      fr(0.055, 70, "yourapp", { sub: 33, subtitle: "by you", place: dv(1.02, 0.3, 0.63, -14) }),
      fr(0.105, 41, "The easiest way\nto split the bill", { bare: true, overlays: [{ kind: "picture", text: "Your photo", x: 0.5, y: 0.53, scale: 1.3 }, { kind: "chip", text: "+1M users", color: "#111111", x: 0.77, y: 0.325, scale: 1.9, rotate: 12 }, { kind: "text", text: "No limits.\nNo ads.\nNo fees.", align: "right", weight: 600, x: 0.93, y: 0.87, scale: 1.75 }] }),
      fr(0.105, 41, "Manage expenses\nin one tap", { place: dv(0.81, 0.317), pops: [{ at: 0.48, size: 0.125, scale: 1.14 }, { at: 0.64, size: 0.125, scale: 1.14 }, { at: 0.79, size: 0.125, scale: 1.14 }] }),
      fr(0.105, 41, "Split any way\nyou like", { place: dv(0.81, 0.317), pops: [{ at: 0.66, size: 0.09, scale: 1.14 }, { at: 0.755, size: 0.09, scale: 1.14 }, { at: 0.85, size: 0.09, scale: 1.14 }] }),
      fr(0.105, 41, "Settle up\nwith zero effort", { place: dv(0.81, 0.317), pops: [{ at: 0.54, size: 0.125, scale: 1.14 }, { at: 0.68, size: 0.125, scale: 1.14 }, { at: 0.81, size: 0.125, scale: 1.14 }] }),
      fr(0.1, 41, "Split in multiple\ncurrencies", { place: dv(0.81, 0.317), pops: [{ at: 0.3, size: 0.21, scale: 1.14 }] }),
      fr(0.1, 41, "Split even\nwithout internet", { place: dv(0.81, 0.317), pops: [{ at: 0.5, size: 0.26, scale: 1.12 }] }),
      fr(0.1, 41, "Share all photos\nin one place", { place: dv(0.81, 0.317), pops: [{ at: 0.76, size: 0.12, scale: 1.14 }] }),
    ],
  },
  {
    id: "like-pennies", app: "pennies", appName: "Pennies",
    name: "Claim, then calm",
    pattern: "A loud words-only opener with the claim and the rating, then quiet near-white shots with a small bold headline and a line under it.",
    seen: "Budgeting and finance apps", why: "The opener sells; the calm shots after it let the interface speak.",
    style: { background: "#ffffff,#f1fbf8,#ffffff", frame: "band", font: "poppins", tracking: -0.005, weight: 600, leading: 1.2, ink: "dark", shadow: true, subColor: "#1c1c1c", subWeight: 500 }, samples: remix("pennies", "0 0 2 1 3 4 n6 5"),
    shots: [
      fr(0.085, 33, "yourapp", { align: "left", bare: true, background: "#123a5e,#1c6b6e,#3fd391", color: "#ffffff", overlays: [
        { kind: "text", text: "#1\nSimple\nBudgeting\nApp", align: "left", weight: 800, x: 0.09, y: 0.305, scale: 2.8 },
        { kind: "stars", text: "", x: 0.33, y: 0.565, scale: 1.7, color: "#5cf0b0" },
        { kind: "text", text: "over 600K lifetime\ndownloads", align: "left", weight: 500, x: 0.09, y: 0.645, scale: 1.5 },
        { kind: "press", text: "THE PAPER | DAILY TECH\nMorning Post | lifewire\nthe weekly", sub: "As seen on", x: 0.5, y: 0.86, scale: 1.25 },
      ] }),
      fr(0.078, 29, "Manage budgets", { sub: 24, subtitle: "on iPhone, iPad, & Watch", place: dv(0.8, 0.227) }),
      fr(0.078, 29, "Easily input expenses", { sub: 24, subtitle: "Add expenses in seconds", place: dv(0.8, 0.227) }),
      fr(0.078, 29, "Track budgets real-time", { sub: 24, subtitle: "Check your progress anytime", place: dv(0.8, 0.227) }),
      fr(0.078, 29, "Add unlimited budgets", { sub: 24, subtitle: "As many budgets as you need", place: dv(0.8, 0.227) }),
      fr(0.078, 29, "Sync with your paydays", { sub: 24, subtitle: "Budgets that follow your pay", place: dv(0.8, 0.227) }),
      fr(0.078, 27, "Update budgets anywhere", { sub: 24, subtitle: "Sync across iCloud devices", place: dv(0.8, 0.227) }),
      fr(0.078, 29, "Transfer across budgets", { sub: 24, subtitle: "Stay flexible and precise", place: dv(0.8, 0.227) }),
    ],
  },
  {
    id: "like-habitify", app: "habitify", appName: "Habitify",
    name: "Two-tone headline",
    pattern: "A pale blue-to-white ground, tight heavy headlines where one phrase turns brand blue, a line of detail, the phone rising.",
    seen: "Habit and productivity apps", why: "The blue phrase is the promise; the black one finishes the sentence.",
    style: { background: "#d7e6fb,#f3f8ff,#ffffff", frame: "black", font: "manrope", weight: 700, leading: 1.04, ink: "dark", accent: "#2f6fe0", emphasis: "color", shadow: true, subColor: "#1c1c1c", subWeight: 500 }, samples: remix("habitify", "3 0 3 1 0 4 2"),
    shots: [
      fr(0.045, 63, "*Stop*\n*Rebuilding*\n*Habits*\nFrom Scratch", { tw: 0.98, place: dv(1.15, 0.4, 0.62, 13), frame: "none", overlays: [{ kind: "laurel", text: "App of the day", sub: "100+ countries", x: 0.5, y: 0.93, scale: 1.25 }] }),
      fr(0.04, 53, "*Built For*\n*Micro-Habits*\nThat Last", { sub: 19, tw: 0.97, subtitle: "Workout, Diet, Water.\nTrack all habits in one place.", place: dv(0.8, 0.47), pops: [{ at: 0.25, size: 0.13, scale: 1.16 }] }),
      fr(0.04, 53, "Meet the habit\nreminders that\n*actually work*", { sub: 19, tw: 0.97, subtitle: "Stay on track with smart reminders, widgets,\nand quick daily check-ins.", frame: "none", place: dv(0.86, 0.29) }),
      fr(0.065, 49, "*Progress Beyond*\nChecklist", { sub: 19, tw: 0.97, subtitle: "Spot habit patterns, and focus zones\nshaping your progress.", place: dv(0.9, 0.28) }),
      fr(0.065, 55, "Your habits\n*everywhere*", { sub: 19, tw: 0.97, subtitle: "Check off habits from any device - at work, at\nhome, at the gym, and on the go.", place: dv(0.62, 0.44, 0.6), back: "left" }),
      fr(0.065, 55, "Exclusive on\n*your phone*", { sub: 19, tw: 0.97, subtitle: "Log habits and get personalized insights\nright where you already are.", place: dv(0.84, 0.28) }),
      fr(0.065, 55, "Collect your\n*daily favorites*", { sub: 19, tw: 0.97, subtitle: "Your data syncs across your health apps,\ntrackers and so on.", place: dv(0.9, 0.28), pops: [{ at: 0.115, size: 0.11, scale: 1.1 }] }),
    ],
  },
  {
    id: "like-vocabulary", app: "vocabulary", appName: "Vocabulary",
    name: "Two grounds, serif",
    pattern: "A soft teal and a cream that swap from shot to shot, a light serif headline, a white phone rising.",
    seen: "Learning and reading apps", why: "Two alternating grounds pace the row; the serif says words matter here.",
    style: { background: "#f0ebe0", frame: "band", font: "sourceserif", weight: 600, leading: 1.2, ink: "dark", accent: "#6d6a63", emphasis: "color", shadow: false, color: "#2a2a2a" }, samples: remix("vocabulary", "0 n1 n2 1 2 n2 4 5"),
    shots: [
      fr(0.068, 36, "Improve *your*\nvocabulary", { background: "#8dc0c3", place: dv(0.78, 0.23), overlays: [{ kind: "picture", text: "Your drawing", x: 0.84, y: 0.24, scale: 0.42 }, { kind: "picture", text: "Your drawing", x: 0.14, y: 0.76, scale: 0.5 }] }),
      fr(0.075, 50, "*Only* 1 min\n*per day*", { place: dv(0.88, 0.35) }),
      fr(0.075, 50, "*Learn*\n10,000+ *words*", { place: dv(0.88, 0.35), pops: [{ at: 0.2, size: 0.17, scale: 0.9 }] }),
      fr(0.075, 37, "Practice to internalize\n*new words*", { background: "#8dc0c3", color: "#ffffff", place: dv(0.78, 0.225) }),
      fr(0.075, 37, "*Choose from*\na variety of topics", { place: dv(0.76, 0.235) }),
      fr(0.08, 37, "Custom widgets\n*to learn on the go*", { place: dv(0.78, 0.23) }),
      fr(0.075, 37, "Add your own words\n*to learn*", { frame: "none", place: dv(0.84, 0.23) }),
      fr(0.075, 37, "Keep a daily\n*practice streak*", { background: "#8dc0c3", color: "#ffffff", place: dv(0.78, 0.225) }),
    ],
  },
  {
    id: "like-how-we-feel", app: "how-we-feel", appName: "How We Feel",
    name: "Black, serif, no frame",
    pattern: "Near-black ground, a three-line white serif headline, the screen itself with no device around it.",
    seen: "Journaling and wellbeing apps", why: "With no frame and no colour, the app's own screen is the only bright thing in the shot.",
    style: { background: "#1c1c1c", frame: "none", font: "sourceserif", weight: 500, leading: 1.14, ink: "light", shadow: false }, samples: remix("how-we-feel", "0 1 2 3 4 5 0 1"),
    shots: [
      fr(0.105, 37, "A free journal for\nyour wellbeing", { place: dv(0.81, 0.29) }),
      fr(0.08, 37, "Check in to\nlearn about\nyour emotions", { place: dv(0.81, 0.29) }),
      fr(0.08, 37, "Spot patterns\nas they appear\nover time", { place: dv(0.81, 0.29) }),
      fr(0.08, 37, "Learn new ways\nto help yourself in\nthe moment", { place: dv(0.81, 0.29) }),
      fr(0.105, 37, "Share how you feel\nwith others", { place: dv(0.81, 0.29) }),
      fr(0.08, 37, "Your data\nwill never be used\nwithout your\nexplicit permission", { bare: true, overlays: [{ kind: "picture", text: "Your drawing", x: 0.5, y: 0.67, scale: 1.25 }] }),
      fr(0.105, 37, "Made possible\nby donations", { bare: true, overlays: [{ kind: "picture", text: "Your drawing", x: 0.5, y: 0.67, scale: 1.25 }] }),
      fr(0.08, 37, "Celebrated\nworldwide for\ncultural impact", { bare: true, overlays: [{ kind: "laurel", text: "Cultural Impact\nWinner", sub: "2022", x: 0.5, y: 0.44, scale: 1.75 }, { kind: "laurel", text: "Best User\nExperience", sub: "2023", x: 0.5, y: 0.7, scale: 1.75 }, { kind: "text", text: "Your Institute", weight: 500, x: 0.5, y: 0.92, scale: 0.95 }] }),
    ],
  },
  {
    id: "like-sunlitt", app: "sunlitt", appName: "Sunlitt",
    name: "Name and note",
    pattern: "Cream ground, a two-line headline where the feature's name is black and the note under it grey, the whole phone below.",
    seen: "Utilities and pro tools", why: "The black line names the feature; the grey one explains it. A feature list you can scan.",
    style: { background: "#f6f1e4", frame: "black", font: "manrope", weight: 800, leading: 1.2, ink: "dark", accent: "#b9b19f", emphasis: "color", shadow: true }, samples: remix("sunlitt", "0 4 2 5 0 3 1 n7"),
    shots: [
      fr(0.028, 42, "*Plan with*\nSun and Shade", { eyebrow: "yourapp", place: dv(0.6, 0.215, 0.34), back: "right", overlays: [{ kind: "laurel", text: "DESIGN\nAWARD", sub: "FINALIST 2024", x: 0.27, y: 0.862, scale: 1.12 }, { kind: "laurel", text: "APP OF\nTHE DAY", sub: "APP STORE", x: 0.73, y: 0.862, scale: 1.12 }, { kind: "text", text: "HELPFUL TOOLS • YOUR ULTIMATE TOOLKIT", weight: 500, x: 0.5, y: 0.966, scale: 0.42 }] }),
      fr(0.045, 47, "Sun Path\n*in AR*", { place: dv(0.83, 0.183) }),
      fr(0.072, 47, "Shadow Map", { place: dv(0.83, 0.183) }),
      fr(0.045, 47, "Solar Events\n*Info & Timings*", { place: dv(0.83, 0.183), overlays: [{ kind: "chip", text: "Works Offline", x: 0.5, y: 0.972, scale: 0.95 }] }),
      fr(0.045, 47, "Sun Position\n*Shadow Preview*", { place: dv(0.83, 0.183) }),
      fr(0.045, 47, "Landform\nShadows", { place: dv(0.83, 0.183) }),
      fr(0.045, 47, "Watch\n*App*", { place: dv(0.5, 0.2, 0.68), back: "left" }),
      fr(0.045, 47, "Widgets\n*Lock & Home*", { place: dv(0.83, -0.3), overlays: [{ kind: "picture", text: "Your widget", x: 0.3, y: 0.82, scale: 0.75 }, { kind: "picture", text: "Your widget", x: 0.8, y: 0.66, scale: 0.75 }] }),
    ],
  },
  {
    id: "like-stoic", app: "stoic", appName: "Stoic",
    name: "Monochrome",
    pattern: "A light grey ground with no colour at all: a words-only opener, then a small bold headline, a fine line under it and a rising phone.",
    seen: "Journaling and focus apps", why: "No colour is the brand. It stands out in a row of gradients.",
    style: { background: "#f1f1f1,#d6d6d6", frame: "line", font: "poppins", tracking: -0.005, weight: 600, leading: 1.25, ink: "dark", shadow: false, subColor: "#1c1c1c", subWeight: 500 }, samples: remix("stoic", "0 0 1 2 3 4 5 5"),
    shots: [
      fr(0.09, 31, "yourapp.", { align: "left", tx: 0.085, bare: true, overlays: [{ kind: "text", text: "Daily Self Care\nfor Better\nMental Health.", align: "left", weight: 600, x: 0.085, y: 0.27, scale: 1.95 }, { kind: "laurel", text: "APP OF\nTHE DAY", x: 0.3, y: 0.475, scale: 0.95 }, { kind: "laurel", text: "EDITORS'\nCHOICE", x: 0.72, y: 0.475, scale: 0.95 }, { kind: "picture", text: "Your drawing", x: 0.46, y: 0.79, scale: 1.25 }] }),
      fr(0.06, 35, "Journal & Reflect", { sub: 22, subtitle: "Private & Secure Tools\nfor Better Mood", place: dv(0.76, 0.245), pops: [{ at: 0.3, size: 0.26, scale: 1.3 }] }),
      fr(0.06, 35, "AI Journal", { sub: 22, subtitle: "Trusted by 4 million people", place: dv(0.76, 0.245), overlays: [{ kind: "stars", text: "", x: 0.5, y: 0.172, scale: 1.2, color: "#141414" }] }),
      fr(0.09, 35, "Gratitude Journal", { sub: 22, subtitle: "New Prompts Daily", place: dv(0.76, 0.245) }),
      fr(0.075, 35, "Track Mood & Habits", { sub: 22, subtitle: "Get AI Insights\n& Grow Every Day", place: dv(0.76, 0.245, 0.56), back: "left" }),
      fr(0.085, 35, "Calm Your Mind", { sub: 22, subtitle: "Reduce Stress & Anxiety", place: dv(0.76, 0.245) }),
      fr(0.08, 35, "Join 4 million+", { sub: 22, subtitle: "Daily Journalers", bare: true, overlays: [{ kind: "review", text: "Life changing app. Get it to become a better you.", sub: "A happy user", x: 0.5, y: 0.5, scale: 1.6 }, { kind: "laurel", text: "4.8", sub: "★★★★★", x: 0.25, y: 0.89, scale: 1.05 }] }),
      fr(0.08, 35, "", { place: dv(0.72, 0.1) }),
    ],
  },
  {
    id: "like-planta", app: "planta", appName: "Planta",
    name: "Soft sage",
    pattern: "A pale sage ground, a quiet medium-weight headline with a lighter line under it, the whole phone small in the middle.",
    seen: "Plant care, home and lifestyle apps", why: "Small phones and lots of air read as premium and unhurried.",
    style: { background: "#e4ecd9", frame: "black", font: "poppins", tracking: -0.005, weight: 600, leading: 1.2, ink: "dark", color: "#1f4a33", subColor: "#2f5a43", subWeight: 500, shadow: true }, samples: remix("planta", "0 1 2 3 4 5 n6 0"),
    shots: [
      fr(0.085, 52, "Yourapp", { align: "left", tx: 0.1, sub: 28, subtitle: "Join over 7 million users\nand 32 million plants", background: "#f6f2f1,#eef0e6", bare: true, overlays: [{ kind: "text", text: "\"I downloaded this app a\nfew months ago and\nabsolutely LOVE it.\nMy days have been\nbetter ever since.\"", align: "left", weight: 500, x: 0.4, y: 0.53, scale: 0.82 }, { kind: "stars", text: "", x: 0.52, y: 0.645, scale: 0.75, color: "#1f4a33" }, { kind: "picture", text: "Your photo", x: 0.2, y: 0.82, scale: 1.0 }] }),
      fr(0.095, 36, "Care reminders", { sub: 24, tw: 0.96, subtitle: "for your unique plant", place: dv(0.585, 0.25) }),
      fr(0.095, 36, "Plant identification", { sub: 24, tw: 0.96, subtitle: "to find the name of your plants", place: dv(0.585, 0.25) }),
      fr(0.095, 36, "Dr Yourapp", { sub: 24, tw: 0.96, subtitle: "to care for your sick plants", place: dv(0.585, 0.25) }),
      fr(0.095, 36, "Light meter", { sub: 24, tw: 0.96, subtitle: "to find the best spot for your plant", place: dv(0.585, 0.25) }),
      fr(0.1, 36, "Community", { sub: 24, tw: 0.96, subtitle: "Engage in discussions", place: dv(0.585, 0.25) }),
      fr(0.095, 36, "Share", { sub: 24, tw: 0.96, subtitle: "your plant care tasks", place: dv(0.585, 0.25) }),
      fr(0.1, 36, "Collect", { sub: 24, tw: 0.96, subtitle: "all your plants in one place", place: dv(0.585, 0.25) }),
    ],
  },
  {
    id: "like-mela", app: "mela", appName: "Mela",
    name: "Caption underneath",
    pattern: "A flat warm red, the screen first with no device frame, and a small capitals caption at the foot like a photo credit.",
    seen: "Recipe, notes and reading apps", why: "Screen first, words second: for apps whose interface is the selling point.",
    style: { background: "#e2594b", frame: "none", font: "fredoka", weight: 700, leading: 1.0, ink: "light", color: "#ffd9c7", subColor: "#7c1d15", subWeight: 700, shadow: true }, samples: remix("mela", "1 0 2 4 5 3 n6"),
    shots: [
      fr(0.03, 20, "", { place: dv(0.82, 0.19), overlays: [{ kind: "picture", text: "Your photo", x: 0.42, y: 0.07, scale: 0.7 }, { kind: "picture", text: "Your photo", x: 0.88, y: 0.04, scale: 0.55 }] }),
      fr(0.872, 37, "YOUR RECIPES", { sub: 23, subtitle: "Synced with iCloud", place: dv(0.9, -0.12) }),
      fr(0.062, 37, "COOKING MODE", { sub: 23, subtitle: "Focus on the essentials", place: dv(0.82, 0.19) }),
      fr(0.875, 37, "YOUR MEAL PLAN", { sub: 23, subtitle: "Stored in the Calendar app", place: dv(0.9, -0.12) }),
      fr(0.062, 37, "YOUR SHOPPING LIST", { sub: 23, subtitle: "Stored in the Reminders app", place: dv(0.82, 0.19) }),
      fr(0.875, 37, "ADJUST", { sub: 23, subtitle: "Scale and convert", background: "#ffd60a", color: "#7a5c00", place: dv(0.82, -0.09) }),
      fr(0.062, 37, "ORGANIZE", { sub: 23, subtitle: "Favorites, Want to Cook\nand categories", background: "#ffd60a", color: "#7a5c00", place: dv(0.82, 0.19) }),
    ],
  },
  {
    id: "like-flighty", app: "flighty", appName: "Flighty",
    name: "Dark, with a tag",
    pattern: "Near-black fading to deep violet, a leading-aligned opener, then a small tag over a centred headline and a line of proof.",
    seen: "Travel, tracking and pro tools", why: "The tag carries the proof, so the headline can stay two words.",
    style: { background: "#1b1b20,#111114", frame: "black", font: "manrope", weight: 600, leading: 1.18, ink: "light", accent: "#f0a030", label: "outline", subColor: "#b9a8ee", subWeight: 500, shadow: true }, samples: remix("flighty", "0 0 n2 2 4 3 n6 1"),
    shots: [
      fr(0.055, 45, "First-class\nflight tracker", { align: "left", tx: 0.11, sub: 33, subtitle: "Fly smarter.", bare: true, overlays: [{ kind: "picture", text: "Your picture", x: 0.42, y: 0.44, scale: 1.3 }, { kind: "text", text: "Design Award", sub: "Winner 2023", align: "left", weight: 600, x: 0.31, y: 0.83, scale: 0.92 }, { kind: "text", text: "App of the Year", sub: "Finalist 2023", align: "left", weight: 600, x: 0.31, y: 0.93, scale: 0.92 }] }),
      fr(0.085, 31, "Wow! Truly phenomenal.", { align: "left", tx: 0.125, sub: 18, subtitle: "by A Reviewer", background: "#19191f,#231a40", place: dv(0.98, 0.25, 0.42, 9), overlays: [{ kind: "press", text: "The Morning Post", x: 0.4, y: 0.187, scale: 0.72 }] }),
      fr(0.385, 32, "✓  Live Activities\n✓  Dynamic Island", { sub: 23, subtitle: "Track your flight status\non your lock and home screen", background: "#2b1560,#140a2e", place: dv(0.8, 0.615) }),
      fr(0.055, 37, "Late Inbound Aircraft", { eyebrow: "#1 CAUSE OF DELAYS", sub: 23, tw: 0.96, subtitle: "Fully automatic tracking, alerts, and\npredicted impact to your flight.", background: "#2c1466,#190c3c", place: dv(0.84, 0.29) }),
      fr(0.055, 37, "Air Traffic Control", { eyebrow: "#2 CAUSE OF DELAYS", sub: 23, tw: 0.96, subtitle: "Delays directly from ATC,\njust like your pilot.", background: "#3b1030,#1a0a24", place: dv(0.94, 0.6) }),
      fr(0.055, 37, "Friends' Flights", { eyebrow: "POPULAR", sub: 23, tw: 0.96, subtitle: "Share travel plans, get flight updates,\nand coordinate trips – automatically.", background: "#2ab6e8,#0f5bc9", place: dv(0.84, 0.29) }),
      fr(0.055, 37, "Pilot-Grade Alerts", { eyebrow: "FASTER THAN AIRLINES", background: "#84203a,#3c1b70", place: dv(0.9, -0.18), overlays: [{ kind: "stars", text: "", x: 0.19, y: 0.742, scale: 0.9 }, { kind: "text", text: "As a daily user, this is my go-to\napp for staying on top of things.\nIts real-time updates are faster\nand more accurate than anything\nelse out there.", sub: "by A Reviewer", align: "left", weight: 500, x: 0.07, y: 0.86, scale: 1.02 }] }),
      fr(0.055, 37, "All Airlines and\nAirports Worldwide", { eyebrow: "LIVE", background: "#17171a,#1f1f24", place: dv(0.78, 0.25) }),
    ],
  },
  {
    id: "like-pocket-casts", app: "pocket-casts", appName: "Pocket Casts",
    name: "Black panorama",
    pattern: "Black ground, one phone crossing the gap between the first two shots, then white bold headlines over a rising phone.",
    seen: "Media, audio and video apps", why: "The crossing phone joins the first two shots into one wide picture in search.",
    style: { background: "#1a1a1c,#121213", frame: "black", font: "manrope", weight: 700, leading: 1.22, ink: "light", shadow: true }, samples: remix("pocket-casts", "1 1 0 2 4 3 0"),
    shots: [
      fr(0.05, 39, "The podcast app\nfor podcast people", { align: "left", tx: 0.11, place: dv(1.02, 0.14, 1.02, 16), overlays: [{ kind: "laurel", text: "App\nof the Day", x: 0.35, y: 0.66, scale: 1.65 }, { kind: "text", text: "Your App", align: "left", weight: 700, x: 0.11, y: 0.955, scale: 1.3 }] }),
      fr(0.05, 39, "", { prev: true, place: dv(1.02, 0.14, 0.02, 16) }),
      fr(0.04, 39, "A Folder for every\nkind of podcast", { place: dv(0.82, 0.165) }),
      fr(0.04, 39, "More episode.\nLess filler", { place: dv(0.82, 0.165) }),
      fr(0.04, 39, "Your next 14 hours,\nalready sorted", { place: dv(0.82, 0.165) }),
      fr(0.04, 39, "Every mood\nhas a playlist", { place: dv(0.82, 0.165) }),
      fr(0.04, 39, "They noticed.\nYou already knew", { bare: true, overlays: [{ kind: "press", text: "the gadget\nFAST DAILY\nThe Morning Post\nTHE EDGE\nW I R E S\nlifewire\nINSIDER\nTIMES", x: 0.5, y: 0.56, scale: 1.75 }] }),
    ],
  },
  {
    id: "like-gentler-streak", app: "gentler-streak", appName: "Gentler Streak",
    name: "A mood per shot",
    pattern: "Every shot its own ground (warm orange, pale grey, deep violet, yellow), a bold two-line headline that turns white on the dark ones.",
    seen: "Health and fitness apps", why: "The changing ground says each shot is a different part of the app.",
    style: { background: "#e9e9ee", frame: "band", font: "manrope", weight: 800, leading: 1.14, ink: "dark", shadow: true, subColor: "#141414", subWeight: 500 }, samples: remix("gentler-streak", "0 2 3 1 1 n5 4 n7"),
    shots: [
      fr(0.05, 50, "Track your\nhealth & fitness", { tw: 0.98, background: "#ff7a3a,#ffb07f,#ffe9d9", frame: "black", place: dv(0.56, 0.2), overlays: [{ kind: "stars", text: "", x: 0.5, y: 0.8, scale: 1.45, color: "#141414" }, { kind: "text", text: "“This app isn’t about\nclosing rings – it’s about\ntaking care of yourself”", sub: "A Reviewer, The Paper", weight: 500, x: 0.5, y: 0.9, scale: 1.18 }] }),
      fr(0.062, 41, "Monitor your\nwellness", { place: dv(0.92, 0.2), overlays: [{ kind: "picture", text: "Icon", x: 0.84, y: 0.22, scale: 0.42 }] }),
      fr(0.062, 41, "Analyze your\nsleep", { background: "#2a1650", color: "#ffffff", frame: "black", place: dv(0.9, 0.2) }),
      fr(0.062, 35, "Your Data Stays Yours", { tw: 0.98, sub: 27, subtitle: "Processed on-device.\nNo user accounts. No servers.\nNot used by AI models.\nNot shared with ad platforms.", background: "#dedee6", bare: true, overlays: [{ kind: "picture", text: "Your drawing", x: 0.5, y: 0.68, scale: 1.4 }] }),
      fr(0.062, 41, "Automatic\nStep Counter", { background: "#f7c64c,#f8e3a8,#f4f1e8", place: dv(0.92, 0.19) }),
      fr(0.062, 41, "Stay energized,\nknow your limits", { background: "#ececf0", place: dv(0.8, 0.21) }),
      fr(0.062, 41, "Keep track\nof your progress", { background: "#7ccf78,#c9ebc4,#eef7ea", place: dv(0.92, 0.19) }),
      fr(0.062, 41, "Pursue healthy\nactivity levels", { background: "#8db3f2,#c8dafa,#eaf1fd", place: dv(0.92, 0.22, 0.52, -6) }),
    ],
  },
];
/** The remix screens a gallery card shows (a card previews three shots): loaded once for every card. */
export const SAMPLE_SCREENS = [...new Set(INSPIRED.flatMap((t) => t.samples?.slice(0, 3) ?? []))];
export const INSPIRED_APPS = [...new Set(INSPIRED.map((t) => t.app!))];
export const ALL_TEMPLATES = [...INSPIRED, ...TEMPLATES];

/** A template as a project of its own, on the sample screens: what the gallery draws. */
export function templateProject(t: Template, base?: Project, store?: StoreRef): Project {
  return applyTemplate(base ?? sampleProject(), t, true, store);
}

/** The screens a template opens on before yours are in: the app's own, cut from its live App Store set, else our remix's. */
export function standIns(t: Template, store?: StoreRef): string[] | undefined {
  const cuts = REAL[t.id];
  if (cuts && store?.shots.length) {
    const real = cuts.map((c, i) => (c && store.shots[i] ? screenId(store.shots[i], c) : null));
    // A words-only shot has no screen; it borrows the next one so a set still cycles through real screens.
    const any = real.filter((x): x is string => !!x);
    // Too few real screens and a set would show one screen over and over: it keeps our remix then.
    if (any.length >= 3) return real.map((x, i) => x ?? any[i % any.length]);
  }
  return t.samples;
}

/** Whether a template uses anything that exports with Pro only. */
export const templateIsPro = (t: Template) => proUses({ ...templateProject(t), locales: ["en-US"] }).length > 0;

/**
 * A project rewritten as a template. Your screenshots stay, in order; the set takes the template's
 * style, layouts, backgrounds and labels. A shot holding your own screenshot keeps its words; a
 * sample or empty one takes the template's. `preview` reuses shot ids so a gallery can redraw cheaply.
 */
export function applyTemplate(p: Project, t: Template, preview = false, store?: StoreRef): Project {
  // Stand-in screens: the app's own or our remix, else the sample set's.
  const samples = standIns(t, store) ?? sampleProject().shots.map((s) => s.image.iphone).filter((x): x is string => !!x);
  const own = p.shots.filter((s) => Object.values(s.image).some((id) => id && !isSample(id)));
  // Your own screenshots lead; with none yet, the sample screens stand in.
  const pool = own.length ? own : p.shots;
  const count = Math.max(t.shots.length, own.length);
  const src = p.locales[0];
  const shots: Shot[] = [];
  const words: Record<string, Copy> = {};
  const copy: Project["copy"] = Object.fromEntries(p.locales.map((l) => [l, {} as Record<string, Copy>]));
  for (let i = 0; i < count; i++) {
    // Past the template's end, its later shots repeat (never the opener, which is written to lead).
    const recipe = i < t.shots.length ? t.shots[i] : t.shots[1 + ((i - t.shots.length) % Math.max(1, t.shots.length - 1))] ?? t.shots[0];
    const from = own.length ? own[i] : pool[i % pool.length];
    const id = from && i < pool.length ? from.id : preview ? `t${i}` : newId();
    // With none of your screenshots in yet, a template brings screens of ours to stand in.
    // Past your own screenshots the set doesn't stand empty: the template's own stand-in screens fill it until you drop yours in.
    const standIn = samples?.length ? { iphone: samples[i % samples.length] } : {};
    const image = !own.length ? (samples?.length ? standIn : from ? { ...from.image } : {}) : i < own.length && from ? { ...from.image } : standIn;
    const kept = own.length && from ? p.copy[src]?.[from.id] : undefined;
    // Your own headline keeps the template's spacing: one longer than the template's shrinks to the room it was written for.
    const len = (x: string) => x.replace(/\*/g, "").length;
    const room = kept?.title && recipe.title && recipe.text && len(kept.title) > len(recipe.title) * 1.1 ? Math.max(0.68, Math.sqrt(len(recipe.title) / len(kept.title))) : 1;
    // A words-only shot needs no screenshot; otherwise carry the image this slot already had.
    shots.push({
      id, layout: recipe.layout, image,
      ...(recipe.background ? { background: recipe.background } : {}),
      ...(recipe.place ? { place: { x: 0, y: 0, scale: 1, rotate: 0, ...recipe.place } } : {}),
      ...(recipe.back ? { back: recipe.back } : {}),
      ...(recipe.pops ? { pops: recipe.pops.map((pop) => ({ ...DEFAULT_POP, ...pop })) } : {}),
      ...(recipe.text ? { text: { ...DEFAULT_TEXT, ...recipe.text, size: (recipe.text.size ?? DEFAULT_TEXT.size) * room } } : {}),
      ...(recipe.bare ? { bare: true } : {}),
      ...(recipe.prev ? { prev: true } : {}),
      ...(recipe.color ? { color: recipe.color } : {}),
      ...(recipe.frame ? { frame: recipe.frame } : {}),
      ...(recipe.overlays ? { overlays: recipe.overlays.map((o, n) => ({ id: preview ? `${id}o${n}` : newId(), x: 0.5, y: 0.5, scale: 1, rotate: 0, ...o })) } : {}),
    });
    words[id] = kept ? { ...kept, eyebrow: kept.eyebrow?.trim() ? kept.eyebrow : recipe.eyebrow } : { title: recipe.title, subtitle: recipe.subtitle, ...(recipe.eyebrow ? { eyebrow: recipe.eyebrow } : {}) };
    // Translations of a kept shot come along.
    if (kept && from) for (const l of p.locales.slice(1)) if (p.copy[l]?.[from.id]) copy[l][id] = p.copy[l][from.id];
  }
  copy[src] = words;
  const { ref: _was, ...rest } = p;
  return { ...rest, style: { ...DEFAULT_STYLE, custom: p.style.custom, ...t.style }, shots, copy, ...(t.app ? { ref: t.app } : {}) };
}

/** The template a project still matches (its style and its run of layouts), if any. */
export function templateOf(p: Project): Template | undefined {
  return ALL_TEMPLATES.find((t) => Object.entries(t.style).every(([k, v]) => p.style[k as keyof Style] === v) && t.shots.every((s, i) => p.shots[i]?.layout === s.layout && (p.shots[i]?.background ?? undefined) === s.background));
}
