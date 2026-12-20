"use client";
import { useEffect } from "react";
import { isLite, isScrolling, onScrollState } from "@/lib/scroll-idle";

/**
 * Not the first scroll or wheel turn (2026-12-20): that started every loop on the page at the moment the
 * scroll most needs the main thread. A page that is only scrolled opens on the idle path below.
 */
const EVENTS = ["pointerdown", "pointermove", "keydown", "touchstart"] as const;
/**
 * Phones (lib/scroll-idle.ts) open only on the idle path below, never on the first touch or scroll:
 * that started every loop on the page at the same moment as the visitor's first swipe, the moment
 * the scroll most needs the device to itself.
 */
const LITE_EVENTS = ["keydown"] as const;

/**
 * How long after the page has loaded the gate opens on its own, if nobody has interacted yet. Then
 * the browser is asked for an idle moment (up to AUTO_IDLE_MS more), so the first frames of motion
 * never compete with late loading work. The first paint still settles still, which is what the gate
 * exists for; the page just no longer waits for the mouse to come alive.
 */
const AUTO_OPEN_MS = 1200;
const AUTO_IDLE_MS = 1000;

/**
 * The motion gate. The first screen's endless loops (the ticker, the Pro count shimmer, the hero
 * mark) hold still until the visitor first interacts, or until the page has loaded and gone idle, so the
 * page paints complete and settled. Then this sets `data-motion` on <html>, which CSS reads
 * (globals.css), and fires `sp:motion`, which the hero canvas listens for.
 *
 * A client component rather than a script tag: it rides in the bundle the page already loads, so it
 * costs no request, no preload and no inline HTML.
 */
export function MotionGate() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.motion) return;
    const events: readonly string[] = isLite() ? LITE_EVENTS : EVENTS;
    const go = () => {
      if (root.dataset.motion) return;
      root.dataset.motion = "on";
      events.forEach((e) => window.removeEventListener(e, go));
      window.dispatchEvent(new Event("sp:motion"));
    };
    events.forEach((e) => window.addEventListener(e, go, { passive: true }));
    // Open by itself once the page has loaded and gone idle, so a refresh or a typed URL never
    // leaves the hero frozen until the pointer moves.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    let offScroll: (() => void) | undefined;
    // On a phone, a scroll still in progress when the moment comes gets to finish first.
    const settledGo = () => {
      if (!isLite() || !isScrolling()) return go();
      offScroll = onScrollState((scrolling) => {
        if (scrolling) return;
        offScroll?.();
        go();
      });
    };
    const soon = () => {
      timer = setTimeout(() => {
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(settledGo, { timeout: AUTO_IDLE_MS });
        else settledGo();
      }, AUTO_OPEN_MS);
    };
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      events.forEach((e) => window.removeEventListener(e, go));
      window.removeEventListener("load", soon);
      clearTimeout(timer);
      offScroll?.();
      if (idle !== undefined && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
    };
  }, []);
  return null;
}
