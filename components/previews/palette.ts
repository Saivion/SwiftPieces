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

/** Ink: main text, the main action fill and on-states (Clear glass look, 2026-12-16). Follows the theme. */
export const ink = "var(--pv-ink, #fafafa)";

/** Signal: the main action. Clear glass: ink fill with the page colour as its label, never red. */
export const signal = { fill: "var(--pv-ink, #fafafa)", on: "var(--pv-ink-on, #0a0a0a)" } as const;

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
export type BlockName = keyof typeof blocks;
export const blockList: string[] = Object.values(blocks);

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
