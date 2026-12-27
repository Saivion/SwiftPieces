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

/** The shared worker, started on the first mount; false where a canvas can't be handed to a worker. */
let W = null, ids = 0;
function worker() {
  if (W !== null) return W;
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || !("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return (W = false);
  // Started from the engine's own source (already on the page), so the first frame waits for no download. Both sites'
  // CSP allow blob: workers (worker-src 'self' blob:); where one doesn't, the error below moves the surfaces to the page.
  let w, url;
  try {
    url = URL.createObjectURL(new Blob([`(${workerMain})((${engine})(), self);`], { type: "text/javascript" }));
    w = new Worker(url);
  } catch { if (url) URL.revokeObjectURL(url); return (W = false); }
  const surfaces = new Map();
  // The worker can't draw (no WebGL2 there, or it failed to load): every surface it held moves to the page.
  const fail = () => {
    if (!W) return;
    W = false; w.terminate();
    for (const s of surfaces.values()) s.toPage();
    surfaces.clear();
  };
  w.onmessage = ({ data: m }) => { if (url) { URL.revokeObjectURL(url); url = undefined; } if (m.type === "nogl") fail(); else if (m.type === "ready") surfaces.get(m.id)?.ready(); };
  w.onerror = fail;
  w.onmessageerror = fail;
  w.postMessage({ type: "hidden", v: document.hidden });
  return (W = { w, surfaces, fail });
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  page?.loop.hidden(document.hidden);
  if (W) W.w.postMessage({ type: "hidden", v: document.hidden });
});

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
  // In the worker: the canvas is handed over at once; the surface's size comes from the ResizeObserver's first
  // report (no layout read here), and the first frame is drawn as soon as the shader is ready. A surface the
  // ResizeObserver doesn't report yet (inside a content-visibility: auto section off screen) is measured at the next
  // idle moment, as before, so it is painted ahead of the scroll.
  function drawInWorker(W) {
    const id = ++ids, off = cv.transferControlToOffscreen();
    let sized = false;
    W.surfaces.set(id, {
      // Two page frames after the worker's frame went out, so the still or stand-in steps aside only once it's covered.
      ready: () => requestAnimationFrame(() => requestAnimationFrame(shown)),
      toPage: () => { if (gone) return; cancel(); unobserve(); sink = null; const n = canvas(); cv.replaceWith(n); cv = n; drawOnPage(); },
    });
    W.w.postMessage({ type: "add", id, canvas: off, seed: sd, moment, move }, [off]);
    sink = {
      size: (w, h) => { sized = true; W.w.postMessage({ type: "size", id, w, h }); },
      vis: (v) => W.w.postMessage({ type: "vis", id, v }),
      stop: () => { W.w.postMessage({ type: "remove", id }); W.surfaces.delete(id); },
    };
    observe();
    cancel = whenIdle(() => { if (!gone && !sized && sink) { const [w, h] = px(); sink.size(w, h); } });
  }

  const w = useWorker ? worker() : false;
  if (w) drawInWorker(w); else drawOnPage();
  return () => { gone = true; cancel(); unobserve(); sink?.stop(); cv.remove(); };
}

/** Paint one still at a given CSS size (for pre-rendered stills like the pricing cover). Returns a canvas. */
export function paintStill(width, height, { seed = "foundation", moment = LOCKED.moment, dpr = 2 } = {}) {
  const cv = document.createElement("canvas");
  onPage().r.paint(cv, hashSeed(seed), moment, 0, Math.round(width * dpr), Math.round(height * dpr));
  return cv;
}
if (typeof window !== "undefined") window.FoundationLight = { mount, paintStill, LOCKED, FALLBACK };
