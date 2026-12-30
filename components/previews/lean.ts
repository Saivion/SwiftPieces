/**
 * Kill switch for the cheaper ways the previews draw the same frames (2026-12-30): a rolling figure's width read
 * after the browser's own layout instead of in the commit (data.tsx), and the home wall keeping its wells' CSS
 * transition and animation events away from React (landing/glass-wall.tsx). Build with
 * NEXT_PUBLIC_PREVIEW_LEAN=off to go back to the old way; what the previews show is the same either way.
 */
export const LEAN = process.env.NEXT_PUBLIC_PREVIEW_LEAN !== "off";
