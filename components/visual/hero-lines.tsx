"use client";
import { useEffect, useRef } from "react";
import { isLite, onScrollState } from "@/lib/scroll-idle";
import { createRibbon, HERO_VEIL, TAIL, type RibbonMessage, type RibbonShape, type RibbonVeil } from "@/components/visual/hero-ribbon";

/** Where the ribbon clears for the copy: an ellipse's centre and radii, as shares of the canvas. */
export type HeroLinesVeil = RibbonVeil;

/**
 * The landing hero's ground, the same file as Pro's (keep the two in step): a twisting ribbon of
 * hairlines. Fine, dense threads, a faint echo ribbon behind for depth,
 * surges that carry a soft glow, and a ribbon that leans and turns toward the cursor, the way the
 * page's dot field answers it. The drawing itself is in hero-ribbon.ts.
 *
 * Same rules as Free: no waiting for the motion gate. It starts on mount, each line drawing itself
 * across the screen behind a glowing tip, then flows. Nothing runs while off screen or in a hidden
 * tab, and Reduce Motion gets the finished ribbon, still. The fade behind the copy is drawn into the
 * canvas, since a CSS mask on a full-size canvas is re-composited every frame.
 *
 * It draws in a worker (hero-lines.worker.ts) on a canvas handed over with
 * transferControlToOffscreen. On the page's own thread the ribbon never stopped: a frame is about
 * half a millisecond on a fast Mac, but PageSpeed's desktop machine is about 3.5 times slower and
 * rasterises the canvas on the main thread, so every frame became a long task for as long as the page
 * was open (TBT 700 ms, Speed Index 6.3 s). Browsers that can't hand a canvas to a worker draw on
 * the page as before.
 *
 * The canvas is made here rather than rendered: a canvas can be handed over only once, and React's
 * development double mount would try twice on the same element.
 *
 * `tail`, `veil` and `className` let a framed panel use the same ribbon (the sign-in page's,
 * components/auth/auth-shell.tsx): no tail past its edge, the clearing where its copy sits, and the
 * panel's own box. Left out, they are the hero's. `tide` lays the ribbon flat across the box (the
 * Games hero, games-hero-tide.tsx).
 */
export function HeroLines({ tail = TAIL, veil = HERO_VEIL, tide, className }: { tail?: number; veil?: HeroLinesVeil; tide?: number; className?: string } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const { x: vx, y: vy, rx: vrx, ry: vry } = veil;

  useEffect(() => {
    // Phones draw at 2x and 30fps, and hold still while the page scrolls (lib/scroll-idle.ts).
    const lite = isLite();
    const shape: RibbonShape = { tail, veil: { x: vx, y: vy, rx: vrx, ry: vry }, lite, tide };
    const host = ref.current;
    if (!host) return;
    // The aura behind, a sixth of the hero's size and scaled up by the browser; the threads in front.
    const backdrop = document.createElement("canvas");
    const canvas = document.createElement("canvas");
    backdrop.className = canvas.className = "absolute inset-0 block h-full w-full";
    host.appendChild(backdrop);
    host.appendChild(canvas);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The site's theme (next-themes puts `dark` on <html>): the aura adds light on dark and tints on light.
    const isDark = () => document.documentElement.classList.contains("dark");
    // Started from the ResizeObserver's first report, which carries the canvas's size, so mounting
    // never forces a layout of its own.
    let engine: Engine | null = null;
    let onScreen = true;
    const ro = new ResizeObserver(([e]) => {
      const size = { w: e.contentRect.width, h: e.contentRect.height, dpr: window.devicePixelRatio || 1 };
      if (engine) engine.post({ type: "resize", ...size });
      else engine = "transferControlToOffscreen" in canvas && typeof Worker !== "undefined" ? inWorker(canvas, backdrop, reduced, shape, size, isDark()) : onPage(canvas, backdrop, reduced, shape, size, isDark());
    });
    ro.observe(canvas);

    const onPointer = (e: PointerEvent) => {
      if (!engine) return;
      const r = canvas.getBoundingClientRect();
      engine.post({
        type: "aim",
        x: Math.min(0.5, Math.max(-0.5, (e.clientX - r.left) / Math.max(1, r.width) - 0.5)),
        y: Math.min(0.5, Math.max(-0.5, (e.clientY - r.top) / Math.max(1, r.height) - 0.5)),
      });
    };
    const onLeave = () => engine?.post({ type: "aim", x: 0, y: 0 });
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // On a phone a scroll in progress pauses the ribbon, so the scroll gets the GPU to itself (and the
    // glass navbar has nothing moving to re-blur); it picks up where it was once the scroll settles.
    let scrolling = false;
    const show = () => engine?.post({ type: "visible", visible: onScreen && !document.hidden && !scrolling });
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      show();
    });
    io.observe(canvas);
    const offScroll = lite
      ? onScrollState((s) => {
          scrolling = s;
          show();
        })
      : null;
    const onVisibility = show;
    document.addEventListener("visibilitychange", onVisibility);
    let dark = isDark();
    const theme = new MutationObserver(() => {
      if (isDark() === dark) return;
      dark = isDark();
      engine?.post({ type: "tone", dark });
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      io.disconnect();
      ro.disconnect();
      offScroll?.();
      theme.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      engine?.stop();
      backdrop.remove();
      canvas.remove();
    };
  }, [tail, vx, vy, vrx, vry, tide]);

  return (
    <div
      ref={ref}
      aria-hidden
      // Starts a navbar's height above the hero and runs up behind the fixed navbar, so the ribbon
      // leaves through the top of the window instead of stopping at a hard edge under the bar. It
      // ends TAIL (160px) below the hero, where the ribbon has faded out.
      className={className ?? "pointer-events-none absolute inset-x-0 -top-[var(--nav-h)] z-0 h-[calc(100%+var(--nav-h)+160px)] w-full"}
    />
  );
}

type Engine = { post: (m: Exclude<RibbonMessage, { type: "init" }>) => void; stop: () => void };
type Size = { w: number; h: number; dpr: number };

/** The ribbon in a worker. Null if the worker can't start, so the page draws it instead. */
function inWorker(canvas: HTMLCanvasElement, backdrop: HTMLCanvasElement, reduced: boolean, shape: RibbonShape, size: Size, dark: boolean): Engine | null {
  let worker: Worker;
  try {
    worker = new Worker(new URL("./hero-lines.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return onPage(canvas, backdrop, reduced, shape, size, dark);
  }
  const offscreen = canvas.transferControlToOffscreen();
  const offscreenBackdrop = backdrop.transferControlToOffscreen();
  worker.postMessage({ type: "init", canvas: offscreen, backdrop: offscreenBackdrop, reduced, shape, ...size, dark } satisfies RibbonMessage, [offscreen, offscreenBackdrop]);
  return { post: (m) => worker.postMessage(m), stop: () => worker.terminate() };
}

/** The ribbon on the page's own thread, for browsers that can't hand a canvas to a worker. */
function onPage(canvas: HTMLCanvasElement, backdrop: HTMLCanvasElement, reduced: boolean, shape: RibbonShape, size: Size, dark: boolean): Engine | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const ribbon = createRibbon(canvas, ctx, reduced, shape, dark, backdrop, backdrop.getContext("2d"));
  ribbon.resize(size.w, size.h, size.dpr);
  let raf = 0;
  let visible = true;
  const tick = (now: number) => {
    raf = 0;
    if (visible && ribbon.frame(now)) raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!raf && visible) raf = requestAnimationFrame(tick);
  };
  start();
  return {
    post: (m) => {
      if (m.type === "aim") ribbon.aimAt(m.x, m.y);
      else if (m.type === "tone") {
        ribbon.setDark(m.dark);
        ribbon.redraw(performance.now());
      } else if (m.type === "resize") {
        ribbon.resize(m.w, m.h, m.dpr);
        ribbon.redraw(performance.now());
      } else {
        visible = m.visible;
        start();
      }
    },
    stop: () => cancelAnimationFrame(raf),
  };
}
