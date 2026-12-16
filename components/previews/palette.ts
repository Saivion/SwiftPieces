// The Free house palette for web previews (FREE-V2.md §3). Swift mirrors these values in each
// component's `Style` defaults, so a preview and the installed piece match.
//
// Free ships one confident palette. Whole color schemes, brand presets and theming are Pro.

/**
 * The dark stage's values as plain hex, for code that needs real colour values (canvas drawing,
 * colour maths) and for pieces that stay dark in both site themes (the Backgrounds shaders).
 */
export const groundHex = {
  bg: "#121212",
  surface: "#1c1c1c",
  raised: "#262626",
  line: "rgba(255,255,255,0.08)",
  text: "#f4f3ef",
  muted: "#a6a49f",
  subtle: "#6f6d69",
} as const;

/**
 * Grounds and ink for the stage every preview stands on, as CSS variables so the stage follows the
 * site theme: `groundHex` in dark, `paper` in light (app/globals.css, --pv-*). The fallbacks are the
 * dark values, so a preview rendered outside the site still reads.
 */
export const ground = {
  bg: "var(--pv-bg, #121212)",
  surface: "var(--pv-surface, #1c1c1c)",
  raised: "var(--pv-raised, #262626)",
  line: "var(--pv-line, rgba(255,255,255,0.08))",
  text: "var(--pv-text, #f4f3ef)",
  muted: "var(--pv-muted, #a6a49f)",
  subtle: "var(--pv-subtle, #6f6d69)",
  /** Input fields and chips sitting on the stage. */
  field: "var(--pv-field, #262626)",
  /** A step above a field: pressed keys, toggles, the selected row. */
  control: "var(--pv-control, #3a3a3a)",
  /** Slider and progress tracks. */
  trough: "var(--pv-trough, #2a2a2a)",
  /** The selected span in a range (Date Range Picker). */
  band: "var(--pv-band, #4a4029)",
} as const;

/** A shadow colour at the dark stage's `alpha`, scaled down on paper (`--pv-shadow`), like Swift's light/dark strength. */
export const shade = (alpha: number) => `rgba(0,0,0,calc(${alpha} * var(--pv-shadow, 1)))`;

/** The light appearance, for pieces shown on paper. */
export const paper = {
  bg: "#f5f5f5",
  surface: "#ffffff",
  raised: "#ffffff",
  line: "rgba(0,0,0,0.08)",
  text: "#0a0a0a",
  muted: "#404040",
  subtle: "#737373",
} as const;

/** Ink: main text, the main action fill, on-states and checks (Clear glass look, 2026-12-16). Follows the theme.
 *  A label sitting on an ink fill uses `signal.on` (the page colour), never `ink`. */
export const ink = "var(--pv-ink, #fafafa)";

/** Signal: the main action. Clear glass: ink fill with the page colour as its label, never red. */
export const signal = { fill: "var(--pv-ink, #fafafa)", on: "var(--pv-ink-on, #0a0a0a)" } as const;

/** Accent: the one SwiftPieces red, #FF0000, the same red as the Foundation Light shader and the Pro badge rim
 *  (Saivion, 2026-12-16). Used SUBTLY on top of the Clear glass look: the selected value or state (a check, a dot, a
 *  selected label, a selected day), the key number or live data point (a chart line end, the current bar, a ring),
 *  a like or a count badge, a slider or progress fill, a focus caret. Never on the main action (that stays ink), never
 *  as a big panel fill. `soft` is a quiet tinted ground behind an accent label; `on` is a label on a filled accent;
 *  `ramp` is light-to-full tints for heatmaps and data ramps. */
export const accent = {
  main: "var(--pv-accent, #ff0000)",
  soft: "var(--pv-accent-soft, rgba(255,0,0,0.16))",
  on: "#ffffff",
  ramp: ["var(--pv-accent-1, rgba(255,0,0,0.14))", "var(--pv-accent-2, rgba(255,0,0,0.32))", "var(--pv-accent-3, rgba(255,0,0,0.55))", "var(--pv-accent-4, rgba(255,0,0,0.78))", "var(--pv-accent, #ff0000)"],
} as const;

/** Blocks: neutral tints of ink for categories and data (Clear glass look: chrome and pieces carry no
 *  hue; the selected or current value uses `ink`). Names kept so existing pieces compile. */
export const blocks = {
  tangerine: "var(--pv-tint-6, #c4c4c6)",
  sky: "var(--pv-tint-4, #7a7a7c)",
  butter: "var(--pv-tint-2, #4a4a4c)",
  sage: "var(--pv-tint-5, #9a9a9c)",
  lilac: "var(--pv-tint-3, #5e5e60)",
  sand: "var(--pv-tint-1, #3a3a3c)",
} as const;
/** Subtle: the quiet content palette (Saivion, 2026-12-16: "we're keeping our components subtle"). Pastel tints of the
 *  Foundation Light shader's hues, for pieces whose colour is content (swatches, card art, avatars, pile colours, scene
 *  art). Follows the theme (--pv-c-*, app/globals.css): soft pastels on paper, deep muted tones in dark. Text and shapes on
 *  them use `subtleInk` (the theme's ink). `subtleHex` is the light set as plain hex for canvas and colour maths;
 *  `subtleHexDark` the dark set. Use these instead of `colorful`, which is prod's loud set and is kept only for reference. */
export const subtle = {
  tangerine: "var(--pv-c-blush, #ffd9dc)",
  sky: "var(--pv-c-mist, #d8e4f3)",
  butter: "var(--pv-c-cream, #f4ead2)",
  sage: "var(--pv-c-teal, #d3efe8)",
  lilac: "var(--pv-c-lilac, #ead8f4)",
  sand: "var(--pv-c-peach, #f9dfcf)",
} as const;
export const subtleList: string[] = Object.values(subtle);
export const subtleHex = { tangerine: "#ffd9dc", sky: "#d8e4f3", butter: "#f4ead2", sage: "#d3efe8", lilac: "#ead8f4", sand: "#f9dfcf" } as const;
export const subtleHexDark = { tangerine: "#4a2326", sky: "#26303d", butter: "#3d3625", sage: "#213a35", lilac: "#362a3e", sand: "#3f2d24" } as const;
/** Ink on a `subtle` fill: the theme's ink (dark on paper, light in dark). */
export const subtleInk = "var(--pv-ink, #0a0a0a)";
/** A big accent area made quiet: the soft red ground with ink text and a red glyph, mark or progress on it. Use this
 *  instead of a solid #ff0000 fill for anything larger than a switch, a dot, a check or a count badge. */
export const accentQuiet = { bg: "var(--pv-accent-soft, rgba(255,0,0,0.09))", ink: "var(--pv-ink, #0a0a0a)", mark: "var(--pv-accent, #ff0000)" } as const;

/** Colorful: the colourful block palette prod shipped before the Clear glass pass (origin/main `blocks`), for pieces whose
 *  colour IS the content (swatches, card art, pile colours, orb and shader palettes). Plain hex so canvas and colour
 *  maths can use it. `tangerine` is the accent red. Do not use these for chrome; neutral `blocks` stay as they are. */
export const colorful = {
  tangerine: "#ff0000",
  sky: "#2e8bff",
  butter: "#ffc21a",
  sage: "#00c4a7",
  lilac: "#ff005c",
  sand: "#ff8a1f",
} as const;
export const colorfulList: string[] = Object.values(colorful);
/** Prod's ink (#141414): the dark label, glyph or shape that sits on a `colorful` fill, in both themes. */
export const colorfulInk = "#141414";

export type BlockName = keyof typeof blocks;
export const blockList: string[] = Object.values(blocks);

/** Status colour, for a glyph or a word only (Clear glass): green for done, red for an error or a destructive word.
 *  `badFill` is the one filled red, kept for the button inside a delete confirm and a count badge. */
export const status = {
  ok: "var(--pv-ok, #3ccf6a)",
  bad: "var(--pv-bad, #e5483a)",
  badFill: "var(--pv-bad-fill, #e5483a)",
} as const;

/** The three Clear glass surfaces as CSS, following the theme (app/globals.css, --pv-glass-bg and friends):
 *  `glass` for secondary controls and floating panels (one soft shadow), `lens` for the selected item on a fill
 *  track, `fill` for a quiet chip, input or track, and `badge` for the one outline chip (New, Pro, counts in words). */
export const surface = {
  glass: { background: "var(--pv-glass-bg, linear-gradient(180deg,#2a2a2b,#232324))", boxShadow: "var(--pv-glass-ring, inset 0 1px 0 rgba(255,255,255,.12), 0 0 0 .5px rgba(0,0,0,.5), 0 12px 28px -16px rgba(0,0,0,.8))" },
  lens: { background: "var(--pv-lens-bg, #3a3a3c)", boxShadow: "var(--pv-lens-ring, inset 0 1px 0 rgba(255,255,255,.14), 0 0 0 .5px rgba(0,0,0,.4))" },
  fill: { background: "var(--pv-fill, rgba(255,255,255,.07))" },
  /** Opaque versions, for tints inside a liquid glass group: the track a lens melts into, and the lens itself. */
  trackSolid: "var(--pv-track, #232324)",
  lensSolid: "var(--pv-lens-solid, #3a3a3c)",
  /** The picked one of several separate glass bubbles (a dock item): a quiet grey on white glass, a lighter grey in dark. */
  pickSolid: "var(--pv-pick, #3a3a3c)",
  badge: { boxShadow: "inset 0 0 0 1px var(--pv-strong, rgba(255,255,255,.2))", background: "transparent" },
} as const;

/** The one shadow a glass piece casts (no stacks, no offsets). */
export const glassShadow = "var(--pv-glass-ring, 0 12px 28px -16px rgba(0,0,0,.8))";

/** A squircle corner for a control `h` tall: about 42% of its height, never a full capsule. Pass the preview's own
 *  stage-unit function (`u`) when `h` is in its units. */
export const squircle = (h: number, unit?: (n: number) => string) => (unit ? unit(h * 0.42) : `${+(h * 0.42).toFixed(2)}px`);

/** Corner radii (px at the 560 px docs stage; scale with cqw in previews). */
export const radius = { sm: 12, md: 18, lg: 22, xl: 30 } as const;

/** Type: SF Pro stack. Two weights: regular (400) and medium (500); size sets the hierarchy (Clear glass look). */
export const font = {
  stack: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
  rounded: 'ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif',
  mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace',
  displayWeight: 500,
  displayTracking: "-0.03em",
  numeralWeight: 400,
} as const;
