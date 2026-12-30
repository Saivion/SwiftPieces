import { memo } from "react";
/**
 * A preview's own keyframes and `@property` rules, as one style sheet in <head> that is added once and never removed
 * (React 19 hoists a `<style href precedence>`, keeps one copy per `href`, and leaves it in place on unmount).
 *
 * An inline <style> inside a preview added a style sheet on every mount and removed it on every unmount, and Chrome
 * restyles the whole document when a sheet with `@property` rules comes or goes: about 50 ms at 1x on a docs page,
 * 300–400 ms at 4x with the Code tab open, each time a preview scrolled in or out (2026-12-28).
 * The `href` is a hash of the CSS, so two different texts never share a sheet. Every name a preview defines is
 * already unique across previews (keyframes and properties were audited on every page, 2026-12-28): keep new names
 * prefixed with the piece's own short prefix.
 */
export const PreviewStyle = memo(function PreviewStyle({ children }: { children: string }) {
  return (
    <style href={`sp-pv-${hash(children)}`} precedence="sp-preview">
      {children}
    </style>
  );
});

/** FNV-1a, 32-bit, in base 36: a short stable key for a CSS text. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
