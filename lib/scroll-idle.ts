import { useEffect, useState } from "react";

/**
 * Phones and scrolling (2026-12-15). On a phone the page's own work competes with the scroll for the
 * same CPU and GPU, so the heavy, purely decorative work (the hero ribbon, live previews mounting and
 * unmounting) waits while a scroll is in progress and resumes once it settles.
 *
 * `LITE_QUERY` is what counts as a phone here: a touch-first pointer, or a narrow window.
 * `onScrollState` reports when scrolling starts and when it has settled, from one shared, passive
 * listener (in the capture phase, so a scroll inside an inner scroller counts too).
 */
export const LITE_QUERY = "(pointer: coarse), (max-width: 767px)";

/** How long after the last scroll event a scroll counts as settled, in ms. */
const IDLE_MS = 160;

let scrolling = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let bound = false;
const subs = new Set<(scrolling: boolean) => void>();

function onScroll() {
  if (!scrolling) {
    scrolling = true;
    subs.forEach((fn) => fn(true));
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    scrolling = false;
    subs.forEach((fn) => fn(false));
  }, IDLE_MS);
}

/** Whether this is a phone-class device (see LITE_QUERY). False on the server. */
export function isLite(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(LITE_QUERY).matches;
}

/** Starts the one shared listener. Until it runs nothing is tracked, so everything that asks calls it first. */
function bind() {
  if (bound || typeof window === "undefined") return;
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  bound = true;
}

/** Whether a scroll is in progress right now. */
export function isScrolling(): boolean {
  bind();
  return scrolling;
}

/** Calls `fn(true)` when a scroll starts and `fn(false)` when it settles. Returns the unsubscribe. */
export function onScrollState(fn: (scrolling: boolean) => void): () => void {
  bind();
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

/**
 * `value`, except that a change waits until the page stops scrolling. Mounting a live preview (its
 * code, its canvas, its frame loop) or tearing one down mid-scroll is main-thread work the scroll has
 * to wait for, and a long grid did that for every card it passed. Phones first (2026-12-15), then
 * every device (2026-12-20): on a desktop the same scroll down /components spent 22 s of main-thread
 * work with previews mounting as they passed and 7 s without.
 */
export function useSettled(value: boolean): boolean {
  const [settled, setSettled] = useState(value);
  // Bound as soon as anything uses this, so the first scroll is already being tracked when it starts.
  useEffect(bind, []);
  useEffect(() => {
    if (!isScrolling()) {
      setSettled(value);
      return;
    }
    return onScrollState((scrolling) => {
      if (!scrolling) setSettled(value);
    });
  }, [value]);
  return settled;
}
