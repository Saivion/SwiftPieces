"use client";
// Paints a canvas when it is on screen or near it, and not before. The studio's galleries hold far
// more canvases than show at once (Templates: ~190, of which ~10 are in view; the Background tab:
// ~115), and drawing every one in the commit that mounts them froze the page for one to several
// seconds. A canvas asks to be painted; the paint runs at once when the canvas is near the view, and
// otherwise waits until scrolling brings it near.
//
// Nothing visible changes: canvases in view (measured against the nearest scroller) are painted
// before the first frame that shows them, in one pass that reads every position before any canvas
// is drawn, so the browser lays the page out once rather than once per canvas. Canvases within a
// screen and a half of the view are painted right after, a few at a time between frames, so they are
// ready long before a scroll brings them in; further ones are painted as they come within that margin.
import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * How far past the scroller's edges a canvas counts as near, in window heights (and widths): a
 * small scroller (the phone's bottom sheet) still gets a screen and a half of lead.
 */
const NEAR = 1.5;
/** How far past them a canvas is painted at once, in the frame that shows it, rather than just after. */
const NOW = 0.25;
/** How long one slice of the just-after paints may run before the page gets a frame. */
const SLICE_MS = 8;

type Handle = {
  el: Element | null;
  /** On or near screen; null until first measured. */
  near: boolean | null;
  /** The latest paint asked for while the canvas was far, run when it comes near. */
  pending: (() => void) | null;
};

const queue = new Set<Handle>();
let scheduled = false;
const roots = new WeakMap<Element, Element | null>();
// One observer per scroller (weakly held, so a gallery that unmounts takes its observer with it).
const observers = new WeakMap<Element, IntersectionObserver>();
let windowObserver: IntersectionObserver | null = null;
const handles = new WeakMap<Element, Handle>();

const scrolls = (v: string) => v === "auto" || v === "scroll" || v === "overlay";

/** The nearest ancestor that scrolls (null: the window), the same root the observer watches against. */
function scrollRoot(el: Element): Element | null {
  const parent = el.parentElement;
  if (!parent) return null;
  const known = roots.get(parent);
  if (known !== undefined) return known;
  const css = getComputedStyle(parent);
  const root = scrolls(css.overflowY) || scrolls(css.overflowX) ? parent : scrollRoot(parent);
  roots.set(parent, root);
  return root;
}

function run(h: Handle) {
  const paint = h.pending;
  h.pending = null;
  paint?.();
}

/** Near-but-not-in-view paints, run in short slices between frames, in the order they came near. */
const later = new Set<Handle>();
let slicing = false;
function soon(h: Handle) {
  later.add(h);
  if (slicing) return;
  slicing = true;
  setTimeout(slice, 0);
}
function slice() {
  const until = performance.now() + SLICE_MS;
  for (const h of later) {
    later.delete(h);
    run(h);
    if (performance.now() > until) break;
  }
  if (later.size) setTimeout(slice, 0);
  else slicing = false;
}

type Box = { top: number; bottom: number; left: number; right: number };
/** Whether `r` lies within `share` of the window's size past the box's edges. */
function within(r: Box, box: Box, share: number) {
  const my = window.innerHeight * share;
  const mx = window.innerWidth * share;
  return r.bottom >= box.top - my && r.top <= box.bottom + my && r.right >= box.left - mx && r.left <= box.right + mx;
}

/** Measures every canvas queued in this task (all reads, then all paints) and paints the near ones. */
function flush() {
  scheduled = false;
  const list = [...queue];
  queue.clear();
  const boxes = new Map<Element | null, Box>();
  const near = list.map((h) => {
    const el = h.el;
    if (!el || !el.isConnected) return "far";
    const root = scrollRoot(el);
    let box = boxes.get(root);
    if (!box) {
      box = root ? root.getBoundingClientRect() : { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };
      boxes.set(root, box);
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return "far";
    return within(r, box, NOW) ? "now" : within(r, box, NEAR) ? "soon" : "far";
  });
  list.forEach((h, i) => {
    if (h.near === null) h.near = near[i] !== "far";
    if (!h.near) return;
    if (near[i] === "now") run(h);
    else soon(h);
  });
}

function observerFor(root: Element | null): IntersectionObserver {
  const my = Math.round(window.innerHeight * NEAR);
  const mx = Math.round(window.innerWidth * NEAR);
  // The margin is in pixels of the window as it was when the scroller's observer was made.
  let io = root ? observers.get(root) : windowObserver;
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const h = handles.get(e.target);
          if (!h) continue;
          h.near = e.isIntersecting;
          if (!h.near || !h.pending) continue;
          // rootBounds is the scroller grown by the margin on every side: shrink it back to the scroller.
          const b = e.rootBounds;
          const view = b ? { top: b.top + my, bottom: b.bottom - my, left: b.left + mx, right: b.right - mx } : null;
          if (!view || within(e.boundingClientRect, view, NOW)) run(h);
          else soon(h);
        }
      },
      { root, rootMargin: `${my}px ${mx}px` },
    );
    if (root) observers.set(root, io);
    else windowObserver = io;
  }
  return io;
}

/**
 * Returns `request(paint)`: call it where the canvas would have painted. With `enabled` false it
 * paints at once, as before. The paint is a closure over the render that asked; a newer request
 * replaces an older one still waiting.
 */
export function useDeferredPaint(ref: RefObject<Element | null>, enabled = true): (paint: () => void) => void {
  const handle = useRef<Handle>({ el: null, near: null, pending: null });

  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === "undefined") return;
    const el = ref.current;
    if (!el) return;
    const h = handle.current;
    h.el = el;
    handles.set(el, h);
    const io = observerFor(scrollRoot(el));
    io.observe(el);
    return () => {
      io.unobserve(el);
      handles.delete(el);
      queue.delete(h);
      later.delete(h);
      h.pending = null;
      h.near = null;
    };
  }, [ref, enabled]);

  return useCallback(
    (paint: () => void) => {
      const h = handle.current;
      if (!enabled || typeof IntersectionObserver === "undefined" || h.near) {
        h.pending = null;
        paint();
        return;
      }
      h.pending = paint;
      if (h.near === null) {
        h.el = ref.current;
        queue.add(h);
        if (!scheduled) {
          scheduled = true;
          queueMicrotask(flush);
        }
      }
    },
    [ref, enabled],
  );
}
