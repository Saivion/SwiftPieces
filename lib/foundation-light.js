// @ts-nocheck: framework-free module, kept byte-for-byte in step with Pro lib/brand/foundation-light.js.
/*
 * Foundation Light: the SwiftPieces accent ground (replaces the Signature/ember grain).
 * Locked 2026-12-15 by Saivion: shader "Chrome iris", Pro badge colours, Peach moment (9.3 s),
 * Slow motion (0.15x of the 10 s schedule, so a 67 s loop), Steady rhythm (no blackouts).
 * 2026-12-17 Saivion picked "B Chrome red" for more accent: the light fields lean to #ff0000 (accent 0.8), the
 * thin-film sheen is tinted red (film 0.35), relief rises to 0.5 and the pale veil in globals.css drops to ~20%.
 * Source of truth for the look: /mnt/project-files/foundation-shader/ (rounds 1-9). Framework free, no deps.
 * The look and the drawing live in foundation-light-core.js; this file places surfaces on the page.
 *
 *   import { mount } from "./foundation-light.js";
 *   const stop = mount(el, { mode: "still" | "move", seed: "pricing-cover" });   // el is a positioned box
 *   stop();                                                                       // on unmount
 *
 * One WebGL2 context draws every surface on the page, then copies into each surface's 2D canvas, so 20
 * surfaces cost one context. That context lives in a worker (workerMain in foundation-light-core.js) wherever the
 * browser can hand a canvas to one: compiling the shader and drawing took one 500-700 ms task on the page's own thread.
 * Elsewhere (or with `worker: false`) it draws on the page, at an idle moment, as before. Stills paint once
 * (and on resize); moving surfaces share one loop that sleeps when the tab is hidden or the surface is off
 * screen. prefers-reduced-motion = still. No WebGL2 = CSS fallback gradient in the same colours.
 */
import { engine, workerMain } from "./foundation-light-core.js";

const { LOCKED, FALLBACK, createRenderer, createLoop, hashSeed } = engine();
export { LOCKED, FALLBACK };

/** Drawing on the page's own thread (browsers that can't draw in a worker, and paintStill). */
let page = null;
function onPage() {
  if (!page) { const r = createRenderer(() => document.createElement("canvas")); page = { r, loop: createLoop(r, requestAnimationFrame) }; page.loop.hidden(document.hidden); }
  return page;
}

/**
 * Whether this browser can draw WebGL2 in a worker, decided on the spot before any canvas is handed over (handing one
 * over can't be undone), so a browser that can't takes the page path at once instead of after a round trip to the
 * worker. Safari 16.4-16.x has OffscreenCanvas but no WebGL in it (that came in Safari 17), and every iOS browser
 * is Safari underneath; a WebGL2 probe on the page would cost 7-32 ms of the page's own time, so it's the version.
 * localStorage "foundation-light-worker" = "off" turns the worker off in a running browser (the build-time switch is
 * NEXT_PUBLIC_FOUNDATION_LIGHT_WORKER=off). Both sites' head scripts already read localStorage (the theme), so this read
 * is free there (measured 0.0-0.1 ms at 4x); on a page that hasn't touched it yet, opening it costs ~10 ms at 4x.
 */
export function canDrawInWorker(nav = navigator, store = globalThis.localStorage) {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof HTMLCanvasElement === "undefined" || !("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return false;
  try { if (store?.getItem("foundation-light-worker") === "off") return false; } catch {}
  return !oldWebKit(nav.userAgent || "");
}
/** WebKit (Safari, or any iOS browser) before 17. */
export function oldWebKit(ua) {
  if (!/AppleWebKit\//.test(ua) || /Chrome\/|Chromium\/|Android/.test(ua)) return false;
  const v = /\bVersion\/(\d+)/.exec(ua) || /\bOS (\d+)_\d+(?:_\d+)? like Mac OS X/.exec(ua);
  return !v || +v[1] < 17;
}

/** A surface that has had no first frame from the worker after this long (counted while the page is visible) moves to the page. */
const WATCHDOG_MS = 8000;

/** The shared worker, started on the first mount; false where a canvas can't be handed to a worker. */
let W = null, ids = 0;
function worker() {
  if (W !== null) return W;
  if (!canDrawInWorker()) return (W = false);
  // Started from the engine's own source (already on the page), so the first frame waits for no download. Both sites'
  // CSP allow blob: workers (worker-src 'self' blob:); where one doesn't, the error below moves the surfaces to the page.
  let w, url;
  try {
    url = URL.createObjectURL(new Blob([`(${workerMain})((${engine})(), self);`], { type: "text/javascript" }));
    w = new Worker(url);
  } catch { if (url) URL.revokeObjectURL(url); return (W = false); }
  const surfaces = new Map();
  // The worker can't draw (no WebGL2 there, it failed to load, or it went quiet): every surface it held moves to
  // the page, each on a fresh canvas.
  let dog = 0;
  const fail = () => {
    if (!W) return;
    W = false; w.terminate(); clearInterval(dog);
    for (const s of surfaces.values()) s.toPage();
    surfaces.clear();
  };
  // Watchdog: a surface still waiting for its first frame WATCHDOG_MS after it was handed over means the worker isn't
  // drawing. Time the page was hidden, frozen or too busy to run this check doesn't count (the worker's frames wait then too).
  // It runs only while a surface is waiting.
  let seen = 0;
  const watch = () => {
    if (dog) return;
    seen = performance.now();
    dog = setInterval(() => {
      const now = performance.now(), skipped = now - seen > 2500;
      let waiting = 0;
      seen = now;
      for (const s of surfaces.values()) {
        if (s.shown) continue;
        waiting++;
        if (document.hidden || skipped) s.since = now;
        else if (now - s.since > WATCHDOG_MS) return fail();
      }
      if (!waiting) { clearInterval(dog); dog = 0; }
    }, 1000);
  };
  w.onmessage = ({ data: m }) => {
    if (url) { URL.revokeObjectURL(url); url = undefined; }
    if (m.type === "nogl") fail();
    else if (m.type === "ready") surfaces.get(m.id)?.ready();
    else if (m.type === "drawn") surfaces.get(m.id)?.drawn(m.w, m.h);
  };
  w.onerror = fail;
  w.onmessageerror = fail;
  w.postMessage({ type: "hidden", v: document.hidden });
  return (W = { w, surfaces, fail, watch });
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  page?.loop.hidden(document.hidden);
  if (W) {
    W.w.postMessage({ type: "hidden", v: document.hidden });
    if (!document.hidden) for (const s of W.surfaces.values()) s.since = performance.now();
  }
});

/**
 * Whether the frame the worker drew into this (handed-over) canvas is what the page shows: the canvas scaled into one
 * pixel must be opaque (every frame is). Once per page, ~0.7 ms. Unreadable counts as not shown.
 */
function onScreen(cv) {
  try {
    const k = document.createElement("canvas"); k.width = k.height = 1;
    const x = k.getContext("2d", { willReadFrequently: true });
    x.drawImage(cv, 0, 0, 1, 1);
    return x.getImageData(0, 0, 1, 1).data[3] > 0;
  } catch { return false; }
}

/** Runs `fn` when the browser has a spare moment, soon either way. Returns a cancel. */
function whenIdle(fn) {
  if (typeof requestIdleCallback === "function") { const id = requestIdleCallback(fn, { timeout: 400 }); return () => cancelIdleCallback(id); }
  const id = setTimeout(fn, 60); return () => clearTimeout(id);
}
const canvas = () => {
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true");
  Object.assign(cv.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", pointerEvents: "none" });
  return cv;
};

/**
 * Mount the ground into a positioned element. Returns an unmount function. `onReady` runs once the first
 * frame is on screen. `worker: false` draws on the page's own thread.
 * @param {HTMLElement} el
 * @param {{ mode?: string, seed?: string, moment?: number, onReady?: () => void, worker?: boolean }} [options]
 */
export function mount(el, { mode = "still", seed = "foundation", moment = LOCKED.moment, onReady, worker: useWorker = true } = {}) {
  let cv = canvas();
  el.style.background = FALLBACK; el.prepend(cv);
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const move = mode === "move" && !reduce;
  const sd = hashSeed(seed);
  const px = () => { const dpr = Math.min(window.devicePixelRatio || 1, 2); return [Math.round(el.offsetWidth * dpr * LOCKED.scale), Math.round(el.offsetHeight * dpr * LOCKED.scale)]; };
  let ro = null, io = null, gone = false, cancel = () => {}, sink = null;
  // Until the first frame the canvas is clear, so the CSS stand-in or the pre-painted still under it shows.
  const shown = () => { if (gone) return; el.style.background = ""; onReady?.(); };
  const observe = () => {
    ro = new ResizeObserver(() => { const [w, h] = px(); sink?.size(w, h); }); ro.observe(el);
    if (move) { io = new IntersectionObserver((es) => sink?.vis(es[0].isIntersecting), { rootMargin: "120px" }); io.observe(el); }
  };
  const unobserve = () => { ro?.disconnect(); io?.disconnect(); ro = io = null; };

  // On the page: the first paint (which also compiles the shader, once per page) waits for an idle moment
  // instead of running inside hydration, where it held up the page's first interactions.
  function drawOnPage() {
    cancel = whenIdle(() => {
      if (gone) return;
      const { r, loop } = onPage();
      let raf = 0;
      cancel = () => cancelAnimationFrame(raf);
      r.whenReady((ok) => {
        if (gone) return;
        if (!ok) { cv.remove(); return; }
        const [w, h] = px();
        const s = { cv, seed: sd, moment, w, h, vis: true };
        loop.still(s); shown();
        sink = { size: (w, h) => loop.size(s, w, h), vis: (v) => { s.vis = v; }, stop: () => loop.drop(s) };
        observe();
        if (move) loop.move(s);
      }, (f) => { raf = requestAnimationFrame(() => f()); });
    });
  }
  // A canvas handed to the worker can never draw on the page again: whenever the page path takes over, it gets a
  // fresh canvas, with the CSS stand-in back under it until its first frame.
  function toPage() {
    if (gone) return;
    cancel(); unobserve(); sink = null;
    el.style.background = FALLBACK;
    const n = canvas(); cv.replaceWith(n); cv = n;
    drawOnPage();
  }
  // In the worker: the canvas is handed over at once; the surface's size comes from the ResizeObserver's first
  // report (no layout read here), and the first frame is drawn as soon as the shader is ready. A surface the
  // ResizeObserver doesn't report yet (inside a content-visibility: auto section off screen) is measured at the next
  // idle moment, as before, so it is painted ahead of the scroll.
  function drawInWorker(W) {
    const id = ++ids;
    let sized = false, want = "", fit = 0;
    const s = {
      since: performance.now(), shown: false,
      // Two page frames after the worker's frame went out, so the still or stand-in steps aside only once it's covered.
      // The first surface with a real size is checked on the page before that: if its frame can't be seen there, every
      // surface goes back to the page path, so a browser whose worker drawing doesn't reach the screen keeps today's look.
      ready: () => {
        s.shown = true;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (gone) return;
          if (!W.checked && !/^[01]x|x[01]$|^$/.test(want)) { if (!onScreen(cv)) return W.fail(); W.checked = true; }
          shown();
        }));
      },
      // The frame at the latest size is on screen: back to filling the box exactly (same pixels as the page path).
      drawn: (w, h) => { if (w + "x" + h !== want) return; const f = ++fit; requestAnimationFrame(() => requestAnimationFrame(() => { if (f === fit && w + "x" + h === want) cv.style.objectFit = ""; })); },
      toPage,
    };
    try {
      const off = cv.transferControlToOffscreen();
      W.surfaces.set(id, s); W.watch();
      W.w.postMessage({ type: "add", id, canvas: off, seed: sd, moment, move }, [off]);
    } catch (e) { W.surfaces.delete(id); throw e; }
    sink = {
      size: (w, h) => {
        // Until the worker's frame at the new size arrives, the old frame keeps its own shape (scaled to cover, from the
        // centre, as the shader lays out) instead of being stretched to the new box.
        if (sized && w + "x" + h !== want) { fit++; cv.style.objectFit = "cover"; }
        sized = true; want = w + "x" + h; W.w.postMessage({ type: "size", id, w, h });
      },
      vis: (v) => W.w.postMessage({ type: "vis", id, v }),
      stop: () => { W.w.postMessage({ type: "remove", id }); W.surfaces.delete(id); },
    };
    observe();
    cancel = whenIdle(() => { if (!gone && !sized && sink) { const [w, h] = px(); sink.size(w, h); } });
  }

  const w = useWorker ? worker() : false;
  if (w) {
    // Anything going wrong while handing the canvas over leaves it unusable on the page: start the page path on a fresh one.
    try { drawInWorker(w); } catch { toPage(); }
  } else drawOnPage();
  return () => { gone = true; cancel(); unobserve(); sink?.stop(); cv.remove(); };
}

/** Paint one still at a given CSS size (for pre-rendered stills like the pricing cover). Returns a canvas. */
export function paintStill(width, height, { seed = "foundation", moment = LOCKED.moment, dpr = 2 } = {}) {
  const cv = document.createElement("canvas");
  onPage().r.paint(cv, hashSeed(seed), moment, 0, Math.round(width * dpr), Math.round(height * dpr));
  return cv;
}
if (typeof window !== "undefined") window.FoundationLight = { mount, paintStill, LOCKED, FALLBACK };
