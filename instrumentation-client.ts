import { startAnalytics, startDatabuddy } from "@/lib/analytics";
import { guardForeignDomEdits } from "@/lib/dom-guard";
import { isScrolling, onScrollState } from "@/lib/scroll-idle";

// Before hydration, so a translated page can't crash React's first update (lib/dom-guard.ts).
guardForeignDomEdits();

// PostHog starts on the visitor's first interaction rather than at page load (lib/analytics.ts), the
// way the first screen holds its loops until then: nothing third-party runs before first paint.
// A scroll is still a first interaction, but PostHog's download, parse and start wait until that scroll
// has settled (lib/scroll-idle.ts): they used to land on the first frames of the visitor's first scroll.
const FIRST = ["pointerdown", "pointermove", "keydown", "touchstart", "scroll"] as const;

// Asked once up front so the shared scroll listener is in place before the first scroll event arrives.
isScrolling();

function start() {
  FIRST.forEach((e) => window.removeEventListener(e, start));
  if (!isScrolling()) return void startAnalytics();
  const off = onScrollState((scrolling) => {
    if (scrolling) return;
    off();
    void startAnalytics();
  });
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
