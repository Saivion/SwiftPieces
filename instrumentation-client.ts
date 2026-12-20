import { startAnalytics, startDatabuddy } from "@/lib/analytics";
import { guardForeignDomEdits } from "@/lib/dom-guard";

// Before hydration, so a translated page can't crash React's first update (lib/dom-guard.ts).
guardForeignDomEdits();

// PostHog starts on the visitor's first interaction rather than at page load (lib/analytics.ts), the
// way the first screen holds its loops until then: nothing third-party runs before first paint.
// A scroll is still a first interaction, but PostHog's download, parse and start wait until the page
// has stopped scrolling: they used to land on the first frames of the visitor's first scroll.
const FIRST = ["pointerdown", "pointermove", "keydown", "touchstart", "scroll"] as const;
/** How long after the last scroll event the scroll counts as over, in ms. */
const SCROLL_REST_MS = 200;

let rest: ReturnType<typeof setTimeout> | undefined;

function start(e: Event) {
  if (e.type !== "scroll") {
    FIRST.forEach((name) => window.removeEventListener(name, start));
    clearTimeout(rest);
    void startAnalytics();
    return;
  }
  // Each further scroll event pushes the start back, until the scroll has rested.
  clearTimeout(rest);
  rest = setTimeout(() => {
    FIRST.forEach((name) => window.removeEventListener(name, start));
    void startAnalytics();
  }, SCROLL_REST_MS);
}

FIRST.forEach((e) => window.addEventListener(e, start, { passive: true }));

// Databuddy waits for the page to load and the browser to go idle instead, so a visit that never
// interacts still counts (lib/analytics.ts).
function startWhenIdle() {
  if ("requestIdleCallback" in window) window.requestIdleCallback(startDatabuddy, { timeout: 2000 });
  else setTimeout(startDatabuddy, 1000);
}

if (document.readyState === "complete") startWhenIdle();
else window.addEventListener("load", startWhenIdle, { once: true });
