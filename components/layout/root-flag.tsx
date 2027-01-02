"use client";
import { useLayoutEffect } from "react";

export type RootFlagName = "promo" | "docs" | "landing";

/**
 * Says on <html> that this part of the site is on the page: `data-promo` (the announcement bar),
 * `data-docs` (the docs layout), `data-landing` (the landing frame). app/globals.css keys its page-level
 * rules off the attribute.
 *
 * Those rules used to ask the page itself, with `:root:has(.docs-studio)`, `body:has(.landing-frame)` and
 * the like. A `:has()` on the root makes the browser re-check the root, and then restyle everything under
 * it, whenever an element is added or removed anywhere. Live previews, the promo countdown and the
 * sidebar mount and unmount nodes all the time, so an idle /components page spent ~300 ms of every second
 * on style recalc. Keep `:has()` off `html`, `body` and `main` (same fix as Pro's root-flag.tsx).
 *
 * On a full page load the attribute is set by a blocking script (public/root-flag.js) where this sits,
 * so the first paint already has it, like promo-boot.js. On a navigation inside the app scripts don't
 * run, so the layout effect sets it, and takes it off again when this part leaves the page.
 */
export function RootFlag({ flag }: { flag: RootFlagName }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute(`data-${flag}`, "");
    return () => {
      root.removeAttribute(`data-${flag}`);
    };
  }, [flag]);
  return <script src="/root-flag.js" data-flag={flag} />;
}
