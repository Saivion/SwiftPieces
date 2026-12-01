// Templates: whole sets to start from. Each follows a way of laying out App Store screenshots that
// apps in the store use today (the pattern, not any one app's artwork), written as plain data: a
// style, and a run of shots with their layouts, backgrounds and words. Using one keeps your
// screenshots and rewrites the set around them; every piece stays editable afterwards.
import { DEFAULT_STYLE, isSample, newId, proUses, sampleProject, type Copy, type LayoutId, type Project, type Shot, type Style } from "./model";

export type TemplateShot = { layout: LayoutId; background?: string; eyebrow?: string; title: string; subtitle: string };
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
};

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
      { layout: "statement", eyebrow: "★ 4.9 · 120K ratings", title: "The workout\napp people\nstick with", subtitle: "App of the Day in 40 countries." },
      { layout: "top", title: "A plan built\naround you", subtitle: "Adapts every week to how you did." },
      { layout: "bottom", title: "Coaching in\nevery move", subtitle: "Form cues as you go." },
      { layout: "top", title: "Progress you\ncan see", subtitle: "Strength, streaks and personal bests." },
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
    shots.push({ id, layout: recipe.layout, image: from ? { ...from.image } : {}, ...(recipe.background ? { background: recipe.background } : {}) });
    const kept = own.length && from ? p.copy[src]?.[from.id] : undefined;
    words[id] = kept ? { ...kept, eyebrow: kept.eyebrow?.trim() ? kept.eyebrow : recipe.eyebrow } : { title: recipe.title, subtitle: recipe.subtitle, ...(recipe.eyebrow ? { eyebrow: recipe.eyebrow } : {}) };
    // Translations of a kept shot come along.
    if (kept && from) for (const l of p.locales.slice(1)) if (p.copy[l]?.[from.id]) copy[l][id] = p.copy[l][from.id];
  }
  copy[src] = words;
  return { ...p, style: { ...DEFAULT_STYLE, custom: p.style.custom, ...t.style }, shots, copy };
}

/** The template a project still matches (its style and its run of layouts), if any. */
export function templateOf(p: Project): Template | undefined {
  return TEMPLATES.find((t) => Object.entries(t.style).every(([k, v]) => p.style[k as keyof Style] === v) && t.shots.every((s, i) => p.shots[i]?.layout === s.layout && (p.shots[i]?.background ?? undefined) === s.background));
}
