"use client";
import { useEffect, useRef } from "react";
import { ground, groundHex } from "./palette";

/** Accent pass 3: both fields carry the house red, the Foundation Light way. Silk is a red silk (#ff0000) with a blush
 *  sheen (#ffc1d6) in either theme, and Touch Grid's dots lift from the theme's ink into the red under the finger. */
const SILK = "#ff0000";
const SHEEN = "#ffc1d6";
/** The accent red as an rgb triple for the canvas (the same #FF0000 as `accent.main`). */
const LIFT_RGB = "255,0,0";
import { reduced, roles, type Spring } from "./piece-motion";
import { createSilk, type SilkLook, type SilkMessage, type SilkReply } from "./silk-shader";

/* Backgrounds. Each preview is the field itself, full bleed, with nothing on top of it: these pieces are surfaces,
   so any card, headline or button in front of them would be previewing something that is not the component. */

const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// MARK: - Silk

/** Silk's low-resolution field (silk-shader.ts), upscaled with smoothing. */
const SILK_W = 128, SILK_H = 96;

/** Silk, in the house red: a red fabric with a blush sheen, filling the stage. The fabric is the piece, so the folds
    and the sheen are the whole preview. Like the piece, the folds ease up from rest each time the stage appears.

    The field is drawn per pixel, so it draws in a worker (silk.worker.ts) on a canvas handed over with
    transferControlToOffscreen: on the page's own thread it took about a third of the main thread at 60 fps, and all of
    it on a slow machine. Browsers that can't hand a canvas to a worker draw on the page as before. The canvas is made
    here rather than rendered: a canvas can be handed over only once, and React's development double mount would try
    twice on the same element. */
export function SilkPreview() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const make = () => {
      const c = document.createElement("canvas");
      c.className = "absolute inset-0 h-full w-full";
      c.setAttribute("data-motion", "");
      c.setAttribute("aria-hidden", "true");
      host.appendChild(c);
      return c;
    };
    const look: SilkLook = { tint: hexRgb(SILK), sheen: hexRgb(SHEEN), depth: 0.3, shine: 22, scale: 2.6, light: { x: 0.25, y: 0.15 } };
    const reduce = reduced();
    let canvas = make(), still: HTMLCanvasElement | null = null, stop: (() => void) | null = null;
    const dropStill = () => {
      still?.remove();
      still = null;
    };
    // A worker that fails to load, or can't draw, after its canvas went over leaves that canvas blank: draw on a fresh
    // one here.
    const fallBack = () => {
      stop?.();
      dropStill();
      canvas.remove();
      canvas = make();
      stop = silkOnPage(canvas, look, reduce);
    };
    try {
      stop = silkInWorker(canvas, look, reduce, fallBack, dropStill);
    } catch {
      // The canvas went over but never reached the worker: the page draws on a fresh one.
      canvas.remove();
      canvas = make();
    }
    if (stop) {
      // The worker's script loads before its first frame, so until that frame is up the same rest pose shows beneath
      // it, drawn once here, as quickly as the page drew it before.
      still = make();
      host.insertBefore(still, canvas);
      const ctx = still.getContext("2d");
      if (ctx) createSilk(still, ctx, SILK_W, SILK_H, look, true).frame(0);
    } else stop = silkOnPage(canvas, look, reduce);
    return () => {
      stop?.();
      dropStill();
      canvas.remove();
    };
  }, []);
  return <div ref={ref} className="absolute inset-0 overflow-hidden" style={{ background: SILK }} />;
}

/** Silk in a worker, paused with a hidden tab as requestAnimationFrame would be. Null where a canvas can't be handed
    to a worker, so the page draws it instead; throws if the canvas went over but couldn't be sent. `onDrawn` runs once
    the worker's first frame is on screen. */
function silkInWorker(canvas: HTMLCanvasElement, look: SilkLook, reduce: boolean, onError: () => void, onDrawn: () => void): (() => void) | null {
  if (!("transferControlToOffscreen" in canvas) || typeof Worker === "undefined") return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL("./silk.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
  let offscreen: OffscreenCanvas;
  try {
    offscreen = canvas.transferControlToOffscreen();
  } catch {
    worker.terminate();
    return null;
  }
  worker.addEventListener("error", onError);
  worker.addEventListener("message", (e: MessageEvent<SilkReply>) => {
    if (e.data?.type === "drawn") onDrawn();
    else if (e.data?.type === "failed") onError();
  });
  try {
    worker.postMessage({ type: "init", canvas: offscreen, w: SILK_W, h: SILK_H, look, reduce } satisfies SilkMessage, [offscreen]);
  } catch (e) {
    worker.terminate();
    throw e;
  }
  const onVisibility = () => worker.postMessage({ type: "visible", visible: !document.hidden } satisfies SilkMessage);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    worker.terminate();
  };
}

/** Silk on the page's own thread, for browsers that can't hand a canvas to a worker. */
function silkOnPage(canvas: HTMLCanvasElement, look: SilkLook, reduce: boolean): (() => void) | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const silk = createSilk(canvas, ctx, SILK_W, SILK_H, look, reduce);
  let raf = 0;
  const draw = (now: number) => {
    raf = silk.frame(now) ? requestAnimationFrame(draw) : 0;
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}

// MARK: - Touch Grid

/** A spring from 0 toward `target`, leaving at `v0` per second: position and velocity `t` seconds in. The general form
    of piece-motion's `springValue`, for a lift that carries the swell's speed. */
function springAt(s: Spring, target: number, v0: number, t: number): [number, number] {
  const w = (2 * Math.PI) / s.duration, z = 1 - Math.min(Math.max(s.bounce, 0), 0.99), a = -target;
  if (z >= 1) { const b = v0 + w * a, e = Math.exp(-w * t); return [target + e * (a + b * t), e * (b - w * (a + b * t))]; }
  const wd = w * Math.sqrt(1 - z * z), b = (v0 + z * w * a) / wd, e = Math.exp(-z * w * t), c = Math.cos(wd * t), sn = Math.sin(wd * t);
  return [target + e * (a * c + b * sn), e * ((b * wd - z * w * a) * c - (a * wd + z * w * b) * sn)];
}

/** Touch Grid, `.standard` style: resting dots are the text color at 0.18 and lift into the accent red under the finger,
    swelling 3.2x with a smoothstep falloff. As in the piece, the field swells in on the press spring, springs back on
    the release spring with a slight dip below rest, coasts on along a flick, and a tap sends one ripple out (under
    Reduce Motion it glows in place). A lifted field plays out where it was let go while a new touch swells. The grid
    fills the stage; a scripted probe sweeps, releases in place and taps until a real pointer takes over. */
export function TouchGridPreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!;
    const reduce = reduced(), cycle = 7000;
    // Under Reduce Motion a lift settles on a short spring with no dip and no coast, as PieceMotion's still settle.
    const spring: Spring = reduce ? { duration: 0.25, bounce: 0 } : roles.release;
    type P = { x: number; y: number };
    type Lifted = P & { at: number; from: number; speed: number; dx: number; dy: number; life: number };
    type Ripple = P & { at: number; bloom: boolean };
    let raf = 0, w = 0, h = 0, touch: P | null = null, touchAt = 0, moved = 0, lifted: Lifted[] = [], ripples: Ripple[] = [], pointer = false, hold = 0, drewIdle = false;
    let trail: (P & { at: number })[] = [];
    const resize = () => { const dpr = Math.min(2, window.devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drewIdle = false; };
    const metrics = () => { const spacing = Math.max(12, w / 26); return { spacing, radius: spacing * 5.2 }; };
    // The field sits on the finger at every frame; only its strength eases in, on the press spring (no overshoot).
    const swell = (now: number) => springAt(roles.press, 1, 0, Math.max(now - touchAt, 0) / 1000);
    const press = (x: number, y: number) => { if (touch) moved += Math.hypot(x - touch.x, y - touch.y); else { touchAt = performance.now(); moved = 0; } touch = { x, y }; };
    /** How far a flick at (vx, vy) px/s coasts: projected at a detent's 0.99 deceleration, eased toward half the radius. */
    const coast = (vx: number, vy: number): [number, number] => {
      const tx = vx * 0.099, ty = vy * 0.099, length = Math.hypot(tx, ty), reach = metrics().radius * 0.5;
      if (reduce || length <= 0.5) return [0, 0];
      const k = (reach * Math.tanh(length / reach)) / length;
      return [tx * k, ty * k];
    };
    /** Lets go: the field springs back from the strength it reached, carrying a quick tap's rise, and coasts along (vx, vy). */
    const lift = (tappable = true, vx = 0, vy = 0) => {
      if (!touch) return;
      const now = performance.now(), [from, rising] = swell(now), cap = ((2 * Math.PI) / spring.duration) * 1.5 * from;
      const speed = Math.min(Math.max(rising, -cap), cap), [dx, dy] = coast(vx, vy);
      let life = 0;
      for (let t = 0; t < 2.5; t += 0.004) if (Math.abs(from + springAt(spring, -from, speed, t)[0]) > 0.005) life = t + 0.004;
      lifted = lifted.filter((f) => now - f.at < f.life * 1000);
      lifted.push({ ...touch, at: now, from, speed, dx, dy, life });
      if (lifted.length > 4) lifted.shift();
      if (tappable && moved < 8 && now - touchAt < 300) { ripples.push({ ...touch, at: now, bloom: reduce }); if (ripples.length > 3) ripples.shift(); }
      touch = null;
    };
    // Releases from the probe spring back in place, with no coast, as the piece's `probe` does.
    const probe = (now: number) => {
      const s = (now % cycle) / 1000;
      if (s < 2.4) { const p = s / 2.4; press(w * (0.24 + p * 0.55), h * (0.7 - Math.sin(p * Math.PI) * 0.4)); }
      else if (s < 3.6) lift();
      else if (s < 3.75) press(w * 0.5, h * 0.5);
      else lift();
    };
    // The dots follow the theme's text colour; a change of theme forces one redraw.
    let tan = "", dot = "", frame = 0;
    const ink = () => {
      if ((frame++ & 31) && dot) return;
      const v = getComputedStyle(canvas).getPropertyValue("--pv-text").trim();
      const rgb = hexRgb(/^#[0-9a-f]{6}$/i.test(v) ? v : groundHex.text).map((c) => Math.round(c * 255)).join(",");
      if (rgb !== dot) { dot = rgb; tan = LIFT_RGB; drewIdle = false; }
    };
    const draw = (now: number) => {
      if (!pointer && now > hold && !reduce) probe(now);
      ink();
      lifted = lifted.filter((f) => now - f.at < f.life * 1000);
      ripples = ripples.filter((r) => now - r.at < (r.bloom ? 450 : 1100));
      // Nothing pressed, springing or rippling: the last frame drawn is still true, so skip the redraw.
      const idle = !touch && !lifted.length && !ripples.length;
      if (idle && drewIdle) { raf = requestAnimationFrame(draw); return; }
      drewIdle = idle;
      ctx.clearRect(0, 0, w, h);
      const { spacing, radius } = metrics(), size = spacing * 0.16, base = 0.18;
      // Every field adds, like dents in one membrane: each lifted one springing back as it coasts, and the finger's.
      const fields = lifted.map((f) => {
        const t = (now - f.at) / 1000, coasted = 1 - 0.99 ** (t * 1000);
        return { x: f.x + f.dx * coasted, y: f.y + f.dy * coasted, s: f.from + springAt(spring, -f.from, f.speed, t)[0] };
      });
      if (touch) fields.push({ ...touch, s: swell(now)[0] });
      for (let y = spacing / 2; y < h + spacing; y += spacing) for (let x = spacing / 2; x < w + spacing; x += spacing) {
        let l = 0, glow = 0;
        for (const f of fields) { const k = Math.max(0, 1 - Math.hypot(x - f.x, y - f.y) / radius); l += k * k * (3 - 2 * k) * f.s; }
        for (const r of ripples) {
          const d = Math.hypot(x - r.x, y - r.y);
          if (r.bloom) {
            // Colour only: warms in over the first 75ms, then fades, all in place.
            const p = (now - r.at) / 450, k = Math.max(0, 1 - d / (radius * 1.6));
            glow += k * k * (3 - 2 * k) * Math.min(p * 6, 1) * (1 - p) ** 2 * 0.8;
            continue;
          }
          const p = (now - r.at) / 1100, eased = 1 - (1 - p) ** 3, band = spacing * (1.2 + eased * 2);
          l += Math.exp(-(((d - eased * radius * 2.4) / band) ** 2)) * (1 - p) * 0.7;
        }
        l = Math.min(Math.max(l, -0.12), 1);
        const rise = Math.min(Math.max(l, 0) + glow, 1), s = (size * (1 + l * 2.2)) / 2;
        ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dot},${base * (1 - rise)})`; ctx.fill();
        if (rise > 0.01) { ctx.fillStyle = `rgba(${tan},${Math.min(1, 0.25 + rise * 0.9)})`; ctx.fill(); }
      }
      raf = requestAnimationFrame(draw);
    };
    const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const track = (x: number, y: number) => { const now = performance.now(); trail.push({ x, y, at: now }); trail = trail.filter((p) => now - p.at < 100); };
    // The finger's speed over its last 100ms; a finger that stopped before lifting has none.
    const velocity = (): [number, number] => {
      const now = performance.now(), recent = trail.filter((p) => now - p.at < 100);
      if (recent.length < 2) return [0, 0];
      const a = recent[0], b = recent[recent.length - 1], dt = (b.at - a.at) / 1000;
      return dt > 0.008 ? [(b.x - a.x) / dt, (b.y - a.y) / dt] : [0, 0];
    };
    // A real touch lets the probe's field go where it was rather than cutting it short.
    const down = (e: PointerEvent) => { lift(false); pointer = true; trail = []; const [x, y] = at(e); track(x, y); press(x, y); };
    const move = (e: PointerEvent) => { if (!pointer) return; const [x, y] = at(e); track(x, y); press(x, y); };
    const end = (tappable: boolean) => { if (!pointer) return; lift(tappable, ...(tappable ? velocity() : [0, 0])); pointer = false; const now = performance.now(); hold = now + cycle - (now % cycle); };
    const up = () => end(true);
    // A touch the browser cancels lets go like a lift, with no tap and no coast.
    const cancel = () => end(false);
    resize(); const ro = new ResizeObserver(resize); ro.observe(canvas);
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointerleave", up); canvas.addEventListener("pointercancel", cancel);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointerleave", up); canvas.removeEventListener("pointercancel", cancel); };
  }, []);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: ground.bg }}>
      <canvas ref={ref} data-motion className="absolute inset-0 h-full w-full touch-none" aria-hidden />
    </div>
  );
}
