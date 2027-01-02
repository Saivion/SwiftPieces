import cardIndex from "./pro-card-index.json";

// Free ships its own public card index. Pro's scripts/sync-pro-cards.mjs refreshes the
// flow counts, listing metadata and asset revisions together. Free lists the screens and patterns it has a
// still for, so `screens` and `blocks` below are Pro's totals and can be ahead of those lists.
// Source of truth: SwiftPiecesPro `typeCounts()` (registry/__registry__/public.json) and `kitCounts()` (lib/kit.ts).
// Prices here mirror Pro's pricing (proPlans, 2026-11-01: Saivion wants Free to match Pro end to end); checkout itself always happens on pro.swiftpieces.com.

/** Shared entries for the Pro landing gallery and the full template catalog. */
export const featuredTemplates = {
  index: { id: "index-app", app: "Index", kind: "Visual notes" },
  spool: { id: "spool-app", app: "Spool", kind: "Audio recorder" },
  ridge: { id: "ridge-app", app: "Ridge", kind: "Hiking" },
  wear: { id: "wear-app", app: "Wear", kind: "Wardrobe" },
  travel: { id: "travel-app", app: "Wayfare", kind: "Travel" },
} as const;

const templateApps = [
  featuredTemplates.index,
  featuredTemplates.spool,
  featuredTemplates.ridge,
  featuredTemplates.wear,
  { id: "subscription-app", app: "Cadence", kind: "Subscription" },
  { id: "finance-app", app: "Ledgerly", kind: "Finance" },
  { id: "ai-app", app: "Nimbus", kind: "AI assistant" },
  { id: "productivity-app", app: "Margin", kind: "Productivity" },
  { id: "meditation-app", app: "Stillwater", kind: "Meditation" },
  featuredTemplates.travel,
  { id: "sleep-app", app: "Drift", kind: "Sleep" },
  { id: "home-app", app: "Maison", kind: "Smart home" },
  { id: "weather-app", app: "Almanac", kind: "Weather" },
  { id: "meal-app", app: "Sprig", kind: "Meal planner" },
  { id: "fitness-app", app: "Pulse", kind: "Fitness" },
  { id: "language-app", app: "Parla", kind: "Language learning" },
  { id: "shop-app", app: "Atelier", kind: "Shop" },
  { id: "journal-app", app: "Folio", kind: "Journal" },
  { id: "reading-app", app: "Dogear", kind: "Reading tracker" },
  { id: "gift-app", app: "Giftlist", kind: "Gift planner" },
  { id: "doors-app", app: "Doors", kind: "Daily calendar" },
] as const;

export const proCatalog = {
  /** Pro typeCounts().screen. lib/pro-cards.json lists the ones with a still. */
  screens: 66,
  /** Pro's patterns (Pro typeCounts().block). lib/blocks.ts proBlocks lists the ones with a still and a recording. */
  blocks: 60,
  templates: templateApps.length,
  /** The Build Kit: skills a buyer's coding agent follows (Pro lib/kit.ts kitCounts()). */
  buildKit: { total: 40, setup: 1, styles: 22, briefs: 9, recipes: 5, tools: 3 },
  /**
   * What Pro adds in the Playground (this site's /apps and /playground): every app in the App
   * Library, five free and the rest Pro's (lib/apps, Pro lib/remixing.ts PLAYGROUND_APPS), and
   * saved remixes (Pro SAVE_LIMITS). lib/apps.test.ts checks the app counts against lib/apps.
   */
  remixing: { saves: 100, apps: 34, proApps: 29 },
  /** Journeys featured in Free's lib/pro-cards.json, grouped by Pro's flow kind. */
  flows: cardIndex.flows,
  /** Brand presets across the templates and the families they come from (Pro lib/brand/presets.ts presetDefs). */
  presets: { total: 60, families: 16 },
  /** A few screen names, in the order Pro features them. */
  screenExamples: ["Wallet", "Budget", "Dashboard", "Chat", "Voice Mode", "Paywall", "Now Playing"],
  templateNames: templateApps.map(({ kind }) => kind === "AI assistant" ? kind : kind.toLowerCase()),
  templateApps,
} as const;

/** "Wallet, Budget, Dashboard and more" style lists. */
export function namesWithMore(names: readonly string[], take = names.length): string {
  const picked = names.slice(0, take);
  return names.length > take ? `${picked.join(", ")} and more` : `${picked.slice(0, -1).join(", ")} and ${picked.at(-1)}`;
}

/** The Explore Pro docs pages (/docs/components/<page>), in sidebar order: docs pages, not registry categories. */
export const exploreProPages = ["screens", "flows", "templates", "games"] as const;

/** A summary for Pro cards and plan comparisons. */
export const proCountsLabel = `${proCatalog.screens} screens, ${proCatalog.flows.total} flows, ${proCatalog.templates} app templates and a ${proCatalog.buildKit.total}-item Build Kit`;

/** One line on the Build Kit for Free's Pro teasers. */
export const buildKitLine = `${proCatalog.buildKit.styles} styles, ${proCatalog.buildKit.briefs} briefs and ${proCatalog.buildKit.recipes} recipes and ${proCatalog.buildKit.tools} tools your coding agent follows, written against the same design system, so everything it builds next matches`;

/**
 * Each Pro template, keyed by app type, for Free's Pro teasers. Hand-kept like everything above (Free never reads the Pro registry): ids and
 * titles come from Pro's registry, `screens` is the number of library items the template is built
 * from, and `embeds` names three of its screens.
 */
export const templateShowcase: Record<string, { id: string; app: string; kind: string; screens: number; embeds: Array<{ id: string; title: string }> }> = {
  subscription: { id: "subscription-app", app: "Cadence", kind: "Subscription", screens: 6, embeds: [{ id: "onboarding-flow", title: "Onboarding" }, { id: "glass-paywall-screen", title: "Purchase" }, { id: "bento-grid", title: "What's New" }] },
  finance: { id: "finance-app", app: "Ledgerly", kind: "Finance", screens: 7, embeds: [{ id: "wallet-stack", title: "Wallet" }, { id: "spending-ring", title: "Budget" }, { id: "swipe-to-confirm", title: "Send Money" }] },
  ai: { id: "ai-app", app: "Nimbus", kind: "AI assistant", screens: 4, embeds: [{ id: "ai-chat-screen", title: "Chat" }, { id: "voice-orb", title: "Voice Mode" }, { id: "settings-screen", title: "Settings" }] },
  productivity: { id: "productivity-app", app: "Margin", kind: "Productivity", screens: 5, embeds: [{ id: "calendar-strip", title: "Agenda" }, { id: "focus-timer", title: "Focus" }, { id: "dashboard-screen", title: "Dashboard" }] },
  meditation: { id: "meditation-app", app: "Stillwater", kind: "Meditation", screens: 9, embeds: [{ id: "noise-orb", title: "Mood" }, { id: "phase-orb", title: "Breathe" }, { id: "glass-paywall-screen", title: "Purchase" }] },
  travel: { id: "travel-app", app: "Wayfare", kind: "Travel", screens: 12, embeds: [{ id: "hero-expand", title: "Discover" }, { id: "detent-sheet", title: "Nearby" }, { id: "code-entry", title: "Verify" }] },
};

/** Pro remixing, the fourth thing Pro includes, in one line. Pro's lib/remixing.ts says the same. */
export const remixingLine = `Remix all ${proCatalog.remixing.apps} apps in the Playground, keep up to ${proCatalog.remixing.saves} remixes and remix any app with AI`;
/** The same, short, for checklists. */
export const remixingPoint = `Pro remixing: all ${proCatalog.remixing.apps} apps, AI and ${proCatalog.remixing.saves} saved remixes`;

/**
 * SwiftPieces Games, Pro's second product: complete iOS games in SwiftUI and Metal, sold on
 * pro.swiftpieces.com. Hand-kept like proCatalog (source: SwiftPiecesPro lib/games, lib/product.ts).
 * Games are sold as finished base templates, so nothing here says "coming" or "in development".
 */
/** One game in SwiftPieces Games. `isNew`: from the newest wave, which wears New, as on Pro (its registry `added` date). */
export type ProGame = { id: string; title: string; genre: string; line: string; isNew?: boolean };

export const proGames = {
  price: 199,
  systems: 14,
  skins: 4,
  /** Same order as SwiftPiecesPro registry/games/index.ts and the pricing card. */
  list: [
    { id: "lumen", title: "Lumen", genre: "Puzzle", line: "A light-routing puzzle in soft matte ceramic." },
    { id: "drift", title: "Drift", genre: "Arcade", line: "A top-down snow rally at blue hour." },
    { id: "carve", title: "Carve", genre: "Arcade", line: "Snowboard through alpine gates and spin off jumps.", isNew: true },
    { id: "lander", title: "Lander", genre: "Physics", line: "Guide a lunar lander onto the pad before the fuel runs out.", isNew: true },
    { id: "wordly", title: "Wordly", genre: "Word", line: "Solve a daily word puzzle on the front page." },
    { id: "cairn", title: "Cairn", genre: "Physics", line: "River stones stacked in real 3D physics on a misty loch." },
    { id: "pane", title: "Pane", genre: "Multiplayer", line: "Two-player strategy in a stained-glass window." },
    { id: "sling", title: "Sling", genre: "Physics", line: "Steady a helicopter and lower its swinging cargo onto a platform.", isNew: true },
    { id: "deck", title: "Deck", genre: "Arcade", line: "Skate city rails and land a flip to bank your score.", isNew: true },
    { id: "crux", title: "Crux", genre: "Puzzle", line: "Plan a climb up a sea cliff before your grip gives out.", isNew: true },
    { id: "wake", title: "Wake", genre: "Arcade", line: "Race a jet ski through coastal turns and jump the wakes.", isNew: true },
    { id: "tangle", title: "Tangle", genre: "Puzzle", line: "Move the pins until no two strands cross." },
    { id: "dye", title: "Dye", genre: "Puzzle", line: "Dip a cloth in dye and spread one colour across every patch." },
    { id: "blackout", title: "Blackout", genre: "Puzzle", line: "Slip past museum guards and escape with the ruby.", isNew: true },
    { id: "keel", title: "Keel", genre: "Physics", line: "Read the wind and tack through coastal sailing gates.", isNew: true },
    { id: "glide", title: "Glide", genre: "Arcade", line: "Fly a wingsuit through canyon gates and skim the river for points.", isNew: true },
    { id: "pine", title: "Pine", genre: "Puzzle", line: "Turn and prune a bonsai as it grows through the seasons.", isNew: true },
    { id: "clay", title: "Clay", genre: "Arcade", line: "Swipe to add spin and aim a tennis shot down the line.", isNew: true },
  ] as ProGame[],
} as const;

export const proGamesList = namesWithMore(proGames.list.map((g) => g.title));

// The docs show the newest games first, preserving catalog order within each group.
export const proGamesNav = [...proGames.list].sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));

// Match the Pro homepage's AppsAndGames card, with Carve on the center phone.
export const featuredGames = ["wake", "carve", "lander"].map((id) => proGames.list.find((game) => game.id === id)!);

/**
 * The three plans, as Pro's pricing shows them (SwiftPiecesPro lib/product.ts, components/blocks/plans.tsx).
 * Checkout happens on Pro: each plan's button opens Pro's pricing for that plan.
 */
export const proPlans = {
  pro: 199,
  games: 199,
  everything: 329,
  /** An owner of one product adds the other for this. */
  upgrade: 129,
  /** The founding offer: a Pro owner from before Games launched adds Games for this (Pro lib/product.ts `founding`). */
  founding: 65,
  /**
   * The Create suite (Pro lib/product.ts `tools`): Pro includes every creative tool. Anyone without Pro
   * buys one tool for `tool`, or every tool, later ones too, for `suite`. Lifetime, one-time.
   */
  tool: 29,
  suite: 49,
  /** What the suite costs once every tool on the shelf has landed; today's price rises toward it (Pro `creativeSuite.fullPrice`). */
  suiteFull: 109,
} as const;

/** Use the revision of the actual capture in every grid, hover preview and landing tile. */
const revisions: Record<string, string> = cardIndex.revisions;
export const proMediaSrc = (path: string) => revisions[path] ? `${path}?v=${revisions[path]}` : path;
export const proCardSrc = (id: string) => proMediaSrc(`/pro-cards/${id}.webp`);
