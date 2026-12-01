// Templates: whole sets to start from. Each follows a way of laying out App Store screenshots that
// apps in the store use today (the pattern, not any one app's artwork), written as plain data: a
// style, and a run of shots with their layouts, backgrounds and words. Using one keeps your
// screenshots and rewrites the set around them; every piece stays editable afterwards.
import { DEFAULT_STYLE, isSample, newId, proUses, sampleProject, type Copy, type LayoutId, type Overlay, type Place, type Pop, type Project, type Shot, type Style } from "./model";

export type TemplateShot = {
  layout: LayoutId; background?: string; eyebrow?: string; title: string; subtitle: string;
  /** Depth: the device moved or tilted, a second one behind it, a band of the screen popped out, things laid over. */
  place?: Partial<Place>; back?: "left" | "right"; pop?: Partial<Pop>; overlays?: Array<Partial<Overlay> & Pick<Overlay, "kind" | "text">>;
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
};

/** An app's live App Store listing, as the gallery shows it beside our rebuild: the reference, never part of an export. */
export type StoreRef = { name: string; developer: string; icon: string; url: string; shots: string[] };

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
      { layout: "top", title: "The detail\nthat matters", subtitle: "", pop: { at: 0.4, size: 0.22, scale: 1.2 } },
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
export const INSPIRED: Template[] = [
  {
    id: "like-storygraph", app: "storygraph", appName: "StoryGraph",
    name: "Warm paper, one ink",
    pattern: "A warm off-white ground, the whole phone in view, short teal headlines that swap from above the phone to below it.",
    seen: "Reading and tracking apps", why: "One colour of ink on paper is calm, and the up-down rhythm keeps a long row from blurring.",
    style: { background: "#fefaf9", frame: "black", font: "manrope", weight: 800, align: "center", ink: "auto", color: "#12808a", shadow: false },
    shots: [
      { layout: "full", title: "Keep track of\neverything", subtitle: "" },
      { layout: "bottom", title: "Discover insights\nabout your habits", subtitle: "" },
      { layout: "full", title: "See how your\nhabits change", subtitle: "" },
      { layout: "bottom", title: "Get picks based\non what you love", subtitle: "" },
      { layout: "full", title: "Build a streak\nthat sticks", subtitle: "" },
    ],
  },
  {
    id: "like-daylio", app: "daylio", appName: "Daylio",
    name: "A colour per step",
    pattern: "Each shot on its own saturated flat colour, a white rounded headline naming one action, a white phone rising.",
    seen: "Mood, habit and lifestyle apps", why: "Each colour is one step, so the row reads as a walk through the app.",
    style: { background: "#00b98d", frame: "white", font: "rounded", weight: 800, align: "center", ink: "light", shadow: true },
    shots: [
      { layout: "top", background: "#00b98d", title: "", subtitle: "", place: { y: 0.12, scale: 0.92 }, overlays: [{ kind: "laurel", text: "App of\nthe Day", x: 0.5, y: 0.105, scale: 1.6 }, { kind: "chip", text: "Your days, in colour", x: 0.5, y: 0.235, scale: 1.3, rotate: -3 }] },
      { layout: "top", background: "#019be3", title: "Pick a Mood", subtitle: "" },
      { layout: "top", background: "#ff6e71", title: "Add Your Day", subtitle: "" },
      { layout: "top", background: "#2dcc70", title: "Look Back\nAny Time", subtitle: "" },
      { layout: "top", background: "#ffa60c", title: "Your Whole Year", subtitle: "" },
    ],
  },
  {
    id: "like-tricount", app: "tricount", appName: "Tricount",
    name: "One brand blue",
    pattern: "The same brand blue behind every shot, a tilted phone to open, then white two-line headlines over a rising phone.",
    seen: "Payments and money-sharing apps", why: "A single colour makes the whole row one block of brand in search results.",
    style: { background: "#4a7cef", frame: "black", font: "manrope", weight: 700, align: "center", ink: "light", shadow: true },
    shots: [
      { layout: "tilt", title: "Split it,\nsorted", subtitle: "" },
      { layout: "top", title: "The simplest way\nto share costs", subtitle: "", overlays: [{ kind: "chip", text: "Loved by millions", x: 0.74, y: 0.262, scale: 1.1, rotate: 8 }], pop: { at: 0.5, size: 0.16, scale: 1.14 } },
      { layout: "top", title: "Add expenses\nin one tap", subtitle: "" },
      { layout: "top", title: "Divide it\nyour way", subtitle: "" },
      { layout: "top", title: "Square up\nin seconds", subtitle: "" },
    ],
  },
  {
    id: "like-pennies", app: "pennies", appName: "Pennies",
    name: "Claim, then calm",
    pattern: "A loud words-only opener with the claim and the rating, then quiet near-white shots with a small bold headline and a line under it.",
    seen: "Budgeting and finance apps", why: "The opener sells; the calm shots after it let the interface speak.",
    style: { background: "#f9fbfa,#e9f6ef", frame: "white", font: "system", weight: 700, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "statement", background: "#0d2f52,#17806f,#2fbf96", title: "Budgeting,\nmade\nsimple", subtitle: "Over 500K lifetime downloads", overlays: [{ kind: "stars", text: "", x: 0.5, y: 0.3, scale: 1.7 }, { kind: "laurel", text: "#1", sub: "in its category", x: 0.5, y: 0.8, scale: 1.5 }] },
      { layout: "full", title: "Every budget", subtitle: "On iPhone, iPad and Watch" },
      { layout: "full", title: "Add in a tap", subtitle: "Add one in seconds" },
      { layout: "full", title: "See what\u2019s left", subtitle: "Check your progress anytime" },
      { layout: "full", title: "Follows your payday", subtitle: "Budgets that follow your pay" },
    ],
  },
  {
    id: "like-habitify", app: "habitify", appName: "Habitify",
    name: "Two-tone headline",
    pattern: "A pale blue-to-white ground, tight heavy headlines where one phrase turns brand blue, a line of detail, the phone rising.",
    seen: "Habit and productivity apps", why: "The blue phrase is the promise; the black one finishes the sentence.",
    style: { background: "#eaf4fe,#ffffff", frame: "black", font: "system", weight: 700, align: "center", ink: "dark", accent: "#2f6fe4", emphasis: "color", shadow: true },
    shots: [
      { layout: "top", title: "*Habits that*\n*survive* a bad day", subtitle: "", place: { rotate: -6, y: 0.03 }, overlays: [{ kind: "laurel", text: "App of\nthe Day", x: 0.5, y: 0.9, scale: 1.25 }, { kind: "chip", text: "Your streak is safe", x: 0.68, y: 0.3, rotate: 10 }] },
      { layout: "top", title: "*Small habits*\nthat last", subtitle: "Workout, diet, water. All in one place." },
      { layout: "top", title: "Nudges that\n*actually land*", subtitle: "Smart nudges, widgets and quick check-ins.", pop: { at: 0.3, size: 0.2, scale: 1.18 } },
      { layout: "top", title: "*Progress* you\ncan see", subtitle: "Spot patterns and trends shaping your days." },
      { layout: "top", title: "With you\n*everywhere*", subtitle: "At work, at home and on the go.", back: "right", place: { x: -0.1, scale: 0.92 } },
    ],
  },
  {
    id: "like-vocabulary", app: "vocabulary", appName: "Vocabulary",
    name: "Two grounds, serif",
    pattern: "A soft teal and a cream that swap from shot to shot, a light serif headline, a white phone rising.",
    seen: "Learning and reading apps", why: "Two alternating grounds pace the row; the serif says words matter here.",
    style: { background: "#efebe0", frame: "white", font: "serif", weight: 500, align: "center", ink: "dark", shadow: false },
    shots: [
      { layout: "top", background: "#93c1c1", title: "Grow your\nvocabulary", subtitle: "" },
      { layout: "top", background: "#efebe0", title: "One minute\na day", subtitle: "" },
      { layout: "top", background: "#efebe0", title: "Thousands\nof words", subtitle: "" },
      { layout: "top", background: "#93c1c1", title: "Practise until\nit sticks", subtitle: "" },
      { layout: "top", background: "#efebe0", title: "Pick the topics\nyou love", subtitle: "" },
    ],
  },
  {
    id: "like-how-we-feel", app: "how-we-feel", appName: "How We Feel",
    name: "Black, serif, no frame",
    pattern: "Near-black ground, a three-line white serif headline, the screen itself with no device around it.",
    seen: "Journaling and wellbeing apps", why: "With no frame and no colour, the app's own screen is the only bright thing in the shot.",
    style: { background: "#181818", frame: "none", font: "serif", weight: 500, align: "center", ink: "light", shadow: false },
    shots: [
      { layout: "top", title: "A quiet journal\nfor how you feel", subtitle: "" },
      { layout: "top", title: "Check in and\nput a name\nto the feeling", subtitle: "" },
      { layout: "top", title: "Watch patterns\nappear across\nyour weeks", subtitle: "" },
      { layout: "top", title: "Find something\nthat helps,\nright now", subtitle: "" },
    ],
  },
  {
    id: "like-sunlitt", app: "sunlitt", appName: "Sunlitt",
    name: "Name and note",
    pattern: "Cream ground, a two-line headline where the feature's name is black and the note under it grey, the whole phone below.",
    seen: "Utilities and pro tools", why: "The black line names the feature; the grey one explains it. A feature list you can scan.",
    style: { background: "#f8f4e8", frame: "natural", font: "manrope", weight: 700, align: "center", ink: "dark", accent: "#8f8b7e", emphasis: "color", shadow: true },
    shots: [
      { layout: "full", title: "*Plan with*\nLight and Shade", subtitle: "", back: "right", place: { x: -0.1, y: -0.05, scale: 0.84 }, overlays: [{ kind: "laurel", text: "Design\nAward", x: 0.3, y: 0.925, scale: 1.05 }, { kind: "laurel", text: "App of\nthe Day", x: 0.7, y: 0.925, scale: 1.05 }] },
      { layout: "full", title: "Live View\n*in AR*", subtitle: "" },
      { layout: "full", title: "Any Place\n*on the map*", subtitle: "" },
      { layout: "full", title: "Golden Hour\n*Times & Alerts*", subtitle: "" },
      { layout: "full", title: "Every Hour\n*Previewed*", subtitle: "" },
    ],
  },
  {
    id: "like-stoic", app: "stoic", appName: "Stoic",
    name: "Monochrome",
    pattern: "A light grey ground with no colour at all: a words-only opener, then a small bold headline, a fine line under it and a rising phone.",
    seen: "Journaling and focus apps", why: "No colour is the brand. It stands out in a row of gradients.",
    style: { background: "#f1f2f4,#e0e0e2", frame: "black", font: "system", weight: 700, align: "center", ink: "dark", shadow: false },
    shots: [
      { layout: "statement", title: "A calmer mind,\none day\nat a time.", subtitle: "", overlays: [{ kind: "laurel", text: "App of\nthe Day", x: 0.32, y: 0.72, scale: 1.2 }, { kind: "laurel", text: "Editors'\nChoice", x: 0.68, y: 0.72, scale: 1.2 }] },
      { layout: "top", title: "Write & Reflect", subtitle: "Private and secure tools for a better mood" },
      { layout: "top", title: "Daily Gratitude", subtitle: "New prompts daily" },
      { layout: "top", title: "Track Mood & Habits", subtitle: "Get insights and grow every day", pop: { at: 0.62, size: 0.2, scale: 1.14, side: -0.6 } },
      { layout: "top", title: "Slow Down", subtitle: "Reduce stress and anxiety" },
    ],
  },
  {
    id: "like-planta", app: "planta", appName: "Planta",
    name: "Soft sage",
    pattern: "A pale sage ground, a quiet medium-weight headline with a lighter line under it, the whole phone small in the middle.",
    seen: "Plant care, home and lifestyle apps", why: "Small phones and lots of air read as premium and unhurried.",
    style: { background: "#e7eddf", frame: "black", font: "system", weight: 500, align: "center", ink: "dark", color: "#3c5a43", shadow: true },
    shots: [
      { layout: "statement", title: "Join millions\nof plant people", subtitle: "", overlays: [{ kind: "review", text: "A review from someone who loves your app goes here.", sub: "A happy customer", x: 0.5, y: 0.74, scale: 1.25 }] },
      { layout: "full", title: "Gentle reminders", subtitle: "made for each plant" },
      { layout: "full", title: "Name any plant", subtitle: "from a single photo" },
      { layout: "full", title: "Find the light", subtitle: "and the best spot for it" },
      { layout: "full", title: "Community", subtitle: "Ask people who know" },
    ],
  },
  {
    id: "like-mela", app: "mela", appName: "Mela",
    name: "Caption underneath",
    pattern: "A flat warm red, the screen first with no device frame, and a small capitals caption at the foot like a photo credit.",
    seen: "Recipe, notes and reading apps", why: "Screen first, words second: for apps whose interface is the selling point.",
    style: { background: "#df6051", frame: "none", font: "system", weight: 800, align: "center", ink: "light", color: "#ffe2a8", shadow: true },
    shots: [
      { layout: "bottom", title: "EVERY RECIPE", subtitle: "Beautifully kept" },
      { layout: "bottom", title: "ALL OF IT", subtitle: "Synced everywhere" },
      { layout: "top", title: "FOCUS MODE", subtitle: "Only what you need" },
      { layout: "bottom", title: "YOUR WEEK", subtitle: "Planned in one place" },
      { layout: "top", title: "YOUR LIST", subtitle: "Ready when you shop" },
    ],
  },
  {
    id: "like-flighty", app: "flighty", appName: "Flighty",
    name: "Dark, with a tag",
    pattern: "Near-black fading to deep violet, a leading-aligned opener, then a small tag over a centred headline and a line of proof.",
    seen: "Travel, tracking and pro tools", why: "The tag carries the proof, so the headline can stay two words.",
    style: { background: "#1c1c1e,#2b2847", frame: "black", font: "system", weight: 600, align: "center", ink: "light", accent: "#b9a7ff", emphasis: "color", shadow: true, glow: "soft" },
    shots: [
      { layout: "statement", title: "Know before\nyou go\n*Travel calmer.*", subtitle: "", overlays: [{ kind: "laurel", text: "Design\nAward", sub: "Winner", x: 0.3, y: 0.82, scale: 1.1 }, { kind: "laurel", text: "App of\nthe Year", sub: "Finalist", x: 0.7, y: 0.82, scale: 1.1 }] },
      { layout: "tilt", background: "#1c1c1e,#17181a", title: "\u201cYour best review.\u201d", subtitle: "Who said it", overlays: [{ kind: "stars", text: "", x: 0.5, y: 0.042, scale: 1 }] },
      { layout: "top", background: "#49175e,#09022b", eyebrow: "Most asked for", title: "Live Delay Alerts", subtitle: "Tracking, alerts and what it means for you.", pop: { at: 0.55, size: 0.22, scale: 1.16 } },
      { layout: "top", background: "#1e0614,#2b0416", eyebrow: "New", title: "Straight From the Source", subtitle: "The same data the professionals read." },
      { layout: "top", background: "#0182bb,#015a7a", eyebrow: "Popular", title: "Share With Friends", subtitle: "They get every update automatically." },
    ],
  },
  {
    id: "like-pocket-casts", app: "pocket-casts", appName: "Pocket Casts",
    name: "Black panorama",
    pattern: "Black ground, one phone crossing the gap between the first two shots, then white bold headlines over a rising phone.",
    seen: "Media, audio and video apps", why: "The crossing phone joins the first two shots into one wide picture in search.",
    style: { background: "#010a11", frame: "black", font: "system", weight: 700, align: "center", ink: "light", shadow: true },
    shots: [
      { layout: "pan-right", title: "Made for people\nwho love this", subtitle: "", place: { rotate: -10, scale: 1.12, y: 0.06 }, overlays: [{ kind: "laurel", text: "App of\nthe Day", x: 0.3, y: 0.66, scale: 1.2 }] },
      { layout: "pan-left", title: "", subtitle: "", place: { rotate: -10, scale: 1.12, y: 0.06 } },
      { layout: "top", title: "A place for\nevery kind", subtitle: "" },
      { layout: "top", title: "More of it.\nLess filler", subtitle: "" },
      { layout: "top", title: "Your next hours,\nalready sorted", subtitle: "" },
    ],
  },
  {
    id: "like-gentler-streak", app: "gentler-streak", appName: "Gentler Streak",
    name: "A mood per shot",
    pattern: "Every shot its own ground (warm orange, pale grey, deep violet, yellow), a bold two-line headline that turns white on the dark ones.",
    seen: "Health and fitness apps", why: "The changing ground says each shot is a different part of the app.",
    style: { background: "#e0dfe5,#f4f3f7", frame: "black", font: "rounded", weight: 700, align: "center", ink: "auto", shadow: true },
    shots: [
      { layout: "top", background: "#ff7537,#ffad97", title: "Know how\nyou\u2019re doing", subtitle: "", place: { scale: 0.74, y: -0.11, rotate: -4 }, overlays: [{ kind: "review", text: "It isn\u2019t about closing rings. It\u2019s about looking after yourself.", sub: "A happy customer", x: 0.5, y: 0.86, scale: 1.1 }] },
      { layout: "top", background: "#e0dfe5,#f4f3f7", title: "All your\nvitals", subtitle: "", pop: { at: 0.36, size: 0.24, scale: 1.2, side: 0.5 } },
      { layout: "top", background: "#301248,#1a0a2a", title: "Understand\nyour sleep", subtitle: "" },
      { layout: "statement", background: "#e0dfe5,#f4f3f7", title: "Private\nby design", subtitle: "Processed on-device. No accounts. No servers." },
      { layout: "top", background: "#f5c352,#f8d89f", title: "Steps, counted\nfor you", subtitle: "" },
    ],
  },
];
export const INSPIRED_APPS = [...new Set(INSPIRED.map((t) => t.app!))];
export const ALL_TEMPLATES = [...INSPIRED, ...TEMPLATES];

/** A template as a project of its own, on the sample screens: what the gallery draws. */
export function templateProject(t: Template, base?: Project): Project {
  return applyTemplate(base ?? sampleProject(), t, true);
}

/** Whether a template uses anything that exports with Pro only. */
export const templateIsPro = (t: Template) => proUses({ ...templateProject(t), locales: ["en-US"] }).length > 0;

/**
 * A project rewritten as a template. Your screenshots stay, in order; the set takes the template's
 * style, layouts, backgrounds and labels. A shot holding your own screenshot keeps its words; a
 * sample or empty one takes the template's. `preview` reuses shot ids so a gallery can redraw cheaply.
 */
export function applyTemplate(p: Project, t: Template, preview = false): Project {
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
    // A words-only shot needs no screenshot; otherwise carry the image this slot already had.
    shots.push({
      id, layout: recipe.layout, image: from ? { ...from.image } : {},
      ...(recipe.background ? { background: recipe.background } : {}),
      ...(recipe.place ? { place: { x: 0, y: 0, scale: 1, rotate: 0, ...recipe.place } } : {}),
      ...(recipe.back ? { back: recipe.back } : {}),
      ...(recipe.pop ? { pop: { at: 0.42, size: 0.2, side: 0, scale: 1.16, ...recipe.pop } } : {}),
      ...(recipe.overlays ? { overlays: recipe.overlays.map((o, n) => ({ id: preview ? `${id}o${n}` : newId(), x: 0.5, y: 0.5, scale: 1, rotate: 0, ...o })) } : {}),
    });
    const kept = own.length && from ? p.copy[src]?.[from.id] : undefined;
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
