"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent, useCallback, useEffect, useState } from "react";
import { adventDay } from "@/lib/advent";

/** The corner phone leaves once the season is over: New Year's Day, midnight Pacific. */
const UNTIL = Date.UTC(2027, 0, 1, 8);

/** The real simulator: booted behind the still once the page is idle, so a tap opens it at once. */
const DuoStage = dynamic(() => import("./duo-stage").then((m) => m.DuoStage), { ssr: false });

const FLOAT_CSS = `@keyframes duo-float{0%,100%{translate:0 0}50%{translate:0 -9px}}
@keyframes duo-wait{50%{opacity:.55}}
@keyframes duo-shadow{0%,100%{transform:scale(1)}50%{transform:scale(.82)}}`;

/**
 * The folded advent Duo in the bottom-right corner of the home page. It starts as a picture
 * (public/advent/duo/closed-<day>.webp, about 15 KB, today's cover) so the page paints without it.
 * Once that is up and the page has settled, the real simulator boots behind it, folded and open both,
 * and takes over the corner when ready, so a tap unfolds it in place at once. A tap before then opens
 * it as soon as it is up. A new-tab click goes to /advent?open=1.
 */
export function AdventCorner({ site }: { site: "free" | "pro" }) {
  const pathname = usePathname();
  const [day, setDay] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [still, setStill] = useState(false);
  /** The real phone is booting behind the still; it takes over the corner once it is up. */
  const [live, setLive] = useState(false);
  /** Taps on the still before the real phone is up: it opens as soon as it is. */
  const [taps, setTaps] = useState(0);
  const [up, setUp] = useState(false);
  const onUp = useCallback(() => setUp(true), []);

  useEffect(() => {
    if (Date.now() >= UNTIL) return;
    const d = adventDay();
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // After the page itself: the phone is never what a visitor waits for.
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setDay(d), { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(() => setDay(d), 1200);
    return () => window.clearTimeout(t);
  }, []);

  // Once the still is showing and the page has settled, boot the real phone behind it. Skipped when
  // the visitor asked to save data; then the first tap boots it.
  useEffect(() => {
    if (!loaded || live || pathname !== "/") return;
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (c?.saveData) return;
    const t = window.setTimeout(() => setLive(true), 1500);
    return () => window.clearTimeout(t);
  }, [loaded, live, pathname]);

  // The home page only: elsewhere it would sit over the work people came for.
  if (day === null || pathname !== "/") return null;

  const tap = (e: MouseEvent) => {
    // A plain tap opens it here; a new-tab click still goes to /advent.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setLive(true);
    setTaps((n) => n + 1);
  };
  const float = still
    ? "none"
    : `duo-float 6.5s ease-in-out infinite${taps > 0 && !up ? ", duo-wait 1.2s ease-in-out infinite" : ""}`;
  const label =
    day === 0
      ? "The SwiftPieces advent calendar starts December 1. Open it"
      : `SwiftPieces advent, day ${day} of 25. Open the calendar`;

  return (
    <>
    {live ? <DuoStage site={site} inline prewarm openSignal={taps} onUp={onUp} /> : null}
    <div
      className="group fixed right-4 bottom-4 z-40 h-[180px] w-[124px] sm:right-8 sm:bottom-8 sm:h-[300px] sm:w-[207px] print:hidden"
      style={{
        opacity: loaded && !up ? 1 : 0,
        pointerEvents: up ? "none" : undefined,
        transition: "opacity .5s",
      }}
    >
      <style>{FLOAT_CSS}</style>
      {/* The phone's soft shadow on the page, tightening as it rises. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[22px] left-[14%] h-[26px] w-[72%] rounded-[50%]"
        style={{
          background:
            "radial-gradient(closest-side, rgb(0 0 0 / .22), rgb(0 0 0 / 0))",
          animation: still ? "none" : "duo-shadow 6.5s ease-in-out infinite",
        }}
      />
      <Link
        href="/advent?open=1"
        aria-label={label}
        onClick={tap}
        aria-busy={taps > 0 && !up}
        className="absolute inset-0 block rounded-[30px] outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
        style={{ transform: "rotate(6deg)", animation: float }}
      >
        {/* biome-ignore lint/performance/noImgElement: a fixed, decorative still; next/image would add a request hop for nothing */}
        <img
          src={`/advent/duo/closed-${day}.webp`}
          alt=""
          width={410}
          height={600}
          decoding="async"
          fetchPriority="low"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className="size-full object-contain select-none"
        />
      </Link>
    </div>
    </>
  );
}
