"use client";

import Link from "next/link";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { DOORS, kindLabel } from "@/lib/advent-doors";
import { adventDay } from "@/lib/advent";
import { Advent } from "./advent-app";
import { Shadow, mirror } from "./shadow";

const FREE = "https://swiftpieces.com";
const PRO = "https://pro.swiftpieces.com";

/**
 * The phone, in scene pixels. Two halves of W x H, each T thick, hinged on a vertical spine. The inner
 * screen runs edge to edge across both halves (2 x SW by SH) with a bezel on the outside only, so the two
 * pages meet at the crease. The cover screen sits on the back of the left half, which opens like a book.
 */
const W = 440;
const H = 624;
const T = 13;
const BEZEL = 12;
const SW = W - BEZEL;
const SH = H - 2 * BEZEL;
const R = 58;
const SR = R - BEZEL;
/** The corners on the spine side, softer than square, as on a real fold. */
const HR = 22;
/** The gap the screens keep when folded shut; the hinge axis sits in the middle of it. */
const GAP = 2;
/** Layers that build each half's frame, so its rounded edge shows when the phone turns. */
const LAYERS = 8;

/** The folded phone in the corner turns a little to the right and tilts, like the Duo it replaces. */
const CLOSED_YAW = -26;
const FLY_MS = 640;
const HINGE_MS = 820;
/** The hinge starts swinging this long before the phone lands, so fly and unfold read as one move. */
const OVERLAP_MS = 180;
const EASE = "cubic-bezier(.2,.8,.2,1)";
const SWING = "cubic-bezier(.45,0,.2,1)";

const FLOAT_CSS = `@keyframes fold-float{0%,100%{translate:0 0}50%{translate:0 -9px}}
@keyframes fold-shadow{0%,100%{transform:scale(1)}50%{transform:scale(.82)}}`;

type Phase = "closed" | "flying" | "unfolding" | "open" | "folding" | "returning";

/** Where the rig sits: centred and open, or folded in the bottom-right corner. */
function geometry() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sm = vw >= 640;
  const restH = sm ? 264 : 180;
  const restW = restH * (W / H);
  const margin = sm ? 32 : 16;
  const openS = Math.min(1.2, (vw - 40) / (2 * W), (vh - 190) / H);
  const cy = vh * 0.46;
  const restS = restH / H;
  // The rig's origin is the phone's middle: the hinge when open, the folded phone's centre when shut.
  const restX = vw - margin - restW / 2;
  const restY = vh - margin - restH / 2;
  return {
    open: `translate(${vw / 2}px, ${cy}px) scale(${openS})`,
    rest: `translate(${restX}px, ${restY}px) scale(${restS}) rotate(6deg)`,
    launcher: { right: margin, bottom: margin, width: restW, height: restH },
    shadow: {
      right: margin + restW * 0.14,
      bottom: margin - 22,
      width: restW * 0.72,
      height: 26,
    },
    line: {
      left: vw / 2 - SW * openS,
      width: 2 * SW * openS,
      top: cy + (H / 2) * openS + 14,
    },
  };
}
type Geo = ReturnType<typeof geometry>;

/** One half's frame: a stack of rounded plates from its back (z = -T) to its face (z = 0). */
function Frame({ side }: { side: "left" | "right" }) {
  const radius =
    side === "left" ? `${R}px ${HR}px ${HR}px ${R}px` : `${HR}px ${R}px ${R}px ${HR}px`;
  return (
    <>
      {Array.from({ length: LAYERS }, (_, i) => {
        const k = i / (LAYERS - 1);
        // Brushed aluminium: brighter in the middle of the band, as a rounded edge catches light.
        const light = 78 + Math.round(Math.sin(k * Math.PI) * 14);
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed stack
            key={i}
            className="absolute inset-0"
            style={{
              borderRadius: radius,
              background: `hsl(240 4% ${light}%)`,
              transform: `translateZ(${-T + k * T}px)`,
            }}
          />
        );
      })}
    </>
  );
}

/**
 * The advent calendar on a 3D foldable phone, drawn with CSS 3D transforms. It waits folded in the
 * bottom-right corner with today's cover; a click flies it to the middle and swings it open on its hinge,
 * where the calendar runs live across both pages. Everything that moves is a transform, so the browser's
 * compositor runs the whole open and close: no WebGL, no frames, nothing to boot.
 *
 * The inner screen is one live calendar laid flat over both halves once the phone is open. While the hinge
 * swings, each half shows a copy of its page (a DOM clone taken as the swing starts), so the screen you
 * see unfolding is the one you then use, and closing folds away exactly what was on it.
 */
export function FoldStage({
  site,
  inline = false,
  openSignal = 0,
  onUp,
}: {
  site: "free" | "pro";
  /** Only the phone, no "Open the calendar" row: the home page's corner phone, opened in place. */
  inline?: boolean;
  /** Bumped by the corner still when tapped before the phone is up: open as soon as it is. */
  openSignal?: number;
  /** The phone is on screen in the corner. */
  onUp?: () => void;
  /** Kept for the old Duo's callers; the 3D phone never sleeps. */
  prewarm?: boolean;
  onAwake?: (awake: boolean) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const [arg, setArg] = useState<string | undefined>();
  const [today, setToday] = useState(0);
  const [day, setDay] = useState<number | null>(null);
  /** The live inner calendar is mounted (from the tap until the phone is back in its corner). */
  const [live, setLive] = useState(0);
  const [floatDelay] = useState(() => `-${Date.now() % 6500}ms`);
  const reduce = useRef(false);
  /** Development only: `?slow=4` stretches the open and close, for recording them frame by frame. */
  const slow = useRef(1);
  const timers = useRef<number[]>([]);
  const liveRef = useRef<HTMLDivElement | null>(null);
  const leftPage = useRef<HTMLDivElement>(null);
  const rightPage = useRef<HTMLDivElement>(null);
  const autoOpen = useRef(false);

  useEffect(() => {
    setMounted(true);
    setGeo(geometry());
    setToday(adventDay());
    reduce.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const params = new URLSearchParams(window.location.search);
    if (process.env.NODE_ENV === "development") {
      const d = params.get("day");
      if (d && /^\d{1,2}$/.test(d)) setArg(d);
      slow.current = Math.max(1, Number(params.get("slow")) || 1);
    }
    // `?open=1`: arriving from the corner phone on another page, so open as soon as it is up.
    if (params.get("open") === "1") {
      autoOpen.current = true;
      params.delete("open");
      const q = params.toString();
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`,
      );
    }
    const resize = () => setGeo(geometry());
    const on = (e: MessageEvent) => {
      if (e.source !== window) return;
      const d = e.data as { type?: string; day?: unknown } | null;
      if (
        d?.type === "swiftpieces-advent-open" &&
        typeof d.day === "number" &&
        Number.isInteger(d.day)
      )
        setDay(d.day);
    };
    window.addEventListener("resize", resize);
    window.addEventListener("message", on);
    const pending = timers.current;
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("message", on);
      for (const t of pending) window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (mounted) onUp?.();
  }, [mounted, onUp]);

  /** Fades the phone in on its first frame instead of popping in: there is no still under it any more. */
  const [appeared, setAppeared] = useState(false);
  useEffect(() => {
    if (!mounted) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setAppeared(true));
    });
    return () => cancelAnimationFrame(id);
  }, [mounted]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(
      window.setTimeout(fn, reduce.current ? Math.min(ms, 30) : ms * slow.current),
    );
  }, []);

  /** Copies the live calendar onto both halves: the left page on the left, the right page on the right. */
  const snap = useCallback(() => {
    const src = liveRef.current;
    for (const [page, x] of [
      [leftPage.current, 0],
      [rightPage.current, -SW],
    ] as const) {
      if (!page) continue;
      mirror(page, src, `position:absolute;top:0;left:${x}px;width:${2 * SW}px;height:${SH}px`);
    }
  }, []);

  const open = useCallback(() => {
    if (phase !== "closed") return;
    (document.activeElement as HTMLElement | null)?.blur();
    setLive((n) => n + 1);
    setPhase("flying");
    later(() => setPhase("unfolding"), FLY_MS - OVERLAP_MS);
    later(() => setPhase("open"), FLY_MS - OVERLAP_MS + HINGE_MS);
  }, [phase, later]);

  // The live calendar has just mounted (still asleep): copy it onto the pages before the hinge swings.
  // A frame later, once the calendar has rendered into its shadow root.
  useEffect(() => {
    if (phase !== "flying") return;
    const id = requestAnimationFrame(snap);
    return () => cancelAnimationFrame(id);
  }, [phase, snap]);

  const close = useCallback(() => {
    if (phase !== "open") return;
    snap();
    setPhase("folding");
    later(() => setPhase("returning"), HINGE_MS - 120);
    later(() => {
      setPhase("closed");
      setLive(0);
    }, HINGE_MS - 120 + FLY_MS);
  }, [phase, snap, later]);

  useEffect(() => {
    if (openSignal > 0) autoOpen.current = true;
  }, [openSignal]);
  useEffect(() => {
    if (!autoOpen.current || !mounted || phase !== "closed") return;
    autoOpen.current = false;
    const t = window.setTimeout(open, reduce.current ? 0 : 250);
    return () => window.clearTimeout(t);
  }, [mounted, phase, open, openSignal]);

  useEffect(() => {
    if (phase === "closed") return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", key);
    };
  }, [phase, close]);

  const door = day && day >= 1 && day <= today ? DOORS[day - 1] : undefined;
  const href = door?.href
    ? door.href.startsWith("http") || door.site === site
      ? door.href
      : `${door.site === "free" ? FREE : PRO}${door.href}`
    : undefined;

  const active = phase !== "closed";
  const isOpen = phase === "open";
  const centred = phase !== "closed" && phase !== "returning";
  const unfolded = phase === "unfolding" || phase === "open";
  const motion = reduce.current ? "none" : undefined;
  // The inner faces meet square at the crease once open; shut, their spine-side corners follow the frame's.
  const seam = unfolded ? 0 : HR;
  const floating = phase === "closed" && !reduce.current;
  const float = floating
    ? `fold-float 6.5s ease-in-out ${floatDelay} infinite`
    : "none";
  const vars = {
    "--grain": "url(/brand/plan-cover.webp)",
  } as CSSProperties;

  const pageStyle = (side: "left" | "right"): CSSProperties => ({
    position: "absolute",
    top: BEZEL - 1.5,
    left: side === "left" ? BEZEL - 1.5 : 0,
    width: SW,
    height: SH,
    overflow: "hidden",
    borderRadius: side === "left" ? `${SR}px 0 0 ${SR}px` : `0 ${SR}px ${SR}px 0`,
    background: "#f5f4f1",
    // The live calendar covers the pages once open; the copies only show while the hinge moves.
    visibility: isOpen ? "hidden" : "visible",
  });

  return (
    <>
      {inline ? null : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-[15px] text-muted">
          <button
            type="button"
            onClick={open}
            className="inline-flex h-11 items-center rounded-[18px] bg-foreground px-5 text-[14.5px] font-semibold text-background"
          >
            Open the calendar
          </button>
          <span>
            {today
              ? "Or tap the phone in the corner. A new door opens every midnight Pacific."
              : "Or tap the phone in the corner. The first door opens December 1 at midnight Pacific."}
          </span>
        </div>
      )}

      {mounted && geo
        ? createPortal(
            <>
              <style>{FLOAT_CSS}</style>
              {/* The floating phone's shadow on the page, breathing with the float. */}
              <div
                aria-hidden
                className="pointer-events-none fixed z-50 rounded-[50%]"
                style={{
                  ...geo.shadow,
                  background:
                    "radial-gradient(closest-side, rgb(0 0 0 / .22), rgb(0 0 0 / 0))",
                  opacity: phase === "closed" && appeared ? 1 : 0,
                  animation: floating
                    ? `fold-shadow 6.5s ease-in-out ${floatDelay} infinite`
                    : "none",
                  transition: motion ?? "opacity .4s",
                }}
              />
              {/* Backdrop and close button. */}
              <div
                aria-hidden={!active}
                className="fixed inset-0 z-[60]"
                style={{
                  opacity: active && phase !== "returning" ? 1 : 0,
                  // Hidden outright while closed: at opacity 0 its full-screen backdrop blur was still a
                  // layer over every page for the browser to carry through each scroll.
                  visibility: active ? "visible" : "hidden",
                  pointerEvents: active ? "auto" : "none",
                  transition: motion ?? "opacity .5s",
                }}
              >
                <button
                  type="button"
                  tabIndex={active ? 0 : -1}
                  aria-label="Close the calendar"
                  onClick={close}
                  className="absolute inset-0 cursor-default bg-background/70 backdrop-blur-sm"
                />
                <button
                  type="button"
                  tabIndex={active ? 0 : -1}
                  onClick={close}
                  className="absolute top-5 right-5 z-10 inline-flex h-10 items-center rounded-[17px] border border-border bg-background px-4 text-[14px] font-semibold"
                >
                  Close
                </button>
              </div>

              {/* The rig: its origin is the hinge's middle. Flies between the corner and the centre. */}
              <div
                className="pointer-events-none fixed top-0 left-0"
                style={{
                  zIndex: active ? 61 : 50,
                  width: 0,
                  height: 0,
                  transform: centred ? geo.open : geo.rest,
                  opacity: appeared ? 1 : 0,
                  transition: motion ?? `transform ${FLY_MS}ms ${EASE}, opacity .5s ease-out`,
                  perspective: 2600,
                }}
              >
                <div style={{ animation: float, transformStyle: "preserve-3d" }}>
                  {/* Turn: the folded phone faces a little right; it straightens as it flies in. */}
                  <div
                    style={{
                      transformStyle: "preserve-3d",
                      transform: `rotateY(${centred ? 0 : CLOSED_YAW}deg)`,
                      transition: motion ?? `transform ${FLY_MS}ms ${EASE}`,
                    }}
                  >
                    {/* Slide: folded, the phone's middle is half a width right of the hinge. */}
                    <div
                      style={{
                        transformStyle: "preserve-3d",
                        transform: `translateX(${unfolded ? 0 : -W / 2}px)`,
                        transition: motion ?? `transform ${HINGE_MS}ms ${SWING}`,
                      }}
                    >
                      {/* Right half: fixed. */}
                      <div
                        className="absolute"
                        style={{
                          left: 0,
                          top: -H / 2,
                          width: W,
                          height: H,
                          transformStyle: "preserve-3d",
                        }}
                      >
                        <Frame side="right" />
                        <div
                          className="absolute"
                          style={{
                            inset: "1.5px 1.5px 1.5px 0",
                            borderRadius: `${seam}px ${R - 1.5}px ${R - 1.5}px ${seam}px`,
                            background: "#0b0b0c",
                            transform: "translateZ(0.5px)",
                            backfaceVisibility: "hidden",
                          }}
                        >
                          <div ref={rightPage} inert style={{ ...pageStyle("right"), ...vars }} />
                        </div>
                      </div>

                      {/* Left half: the cover. Swings open to the left on the hinge (its right edge, in the
                          middle of the folded gap), like a book. */}
                      <div
                        className="absolute"
                        style={{
                          left: -W,
                          top: -H / 2,
                          width: W,
                          height: H,
                          transformStyle: "preserve-3d",
                          transformOrigin: `100% 50% ${GAP / 2 + 0.5}px`,
                          transform: `rotateY(${unfolded ? 0 : 180}deg)`,
                          transition: motion ?? `transform ${HINGE_MS}ms ${SWING}`,
                        }}
                      >
                        <Frame side="left" />
                        {/* Inner face: the left page. */}
                        <div
                          className="absolute overflow-hidden"
                          style={{
                            inset: "1.5px 0 1.5px 1.5px",
                            borderRadius: `${R - 1.5}px ${seam}px ${seam}px ${R - 1.5}px`,
                            background: "#0b0b0c",
                            transform: "translateZ(0.5px)",
                            backfaceVisibility: "hidden",
                          }}
                        >
                          <div ref={leftPage} inert style={{ ...pageStyle("left"), ...vars }} />
                          {/* Shade on the swinging page, lifting as it comes flat. */}
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                "linear-gradient(270deg, rgb(0 0 0 / .35), rgb(0 0 0 / .1))",
                              opacity: unfolded ? 0 : 1,
                              transition: motion ?? `opacity ${HINGE_MS}ms ${SWING}`,
                            }}
                          />
                        </div>
                        {/* Outer face: the cover screen, facing out when folded. */}
                        <div
                          className="absolute"
                          style={{
                            // Mirrored by its own turn, so its spine-side corners are on its left.
                            borderRadius: `${HR}px ${R}px ${R}px ${HR}px`,
                            background: "#0b0b0c",
                            inset: 1.5,
                            transform: `translateZ(${-T - 0.5}px) rotateY(180deg)`,
                            backfaceVisibility: "hidden",
                          }}
                        >
                          <div
                            className="absolute overflow-hidden"
                            style={{
                              ...vars,
                              inset: BEZEL - 1.5,
                              borderRadius: SR,
                              background: "#f5f4f1",
                            }}
                          >
                            <Shadow style={{ position: "absolute", inset: 0 }}>
                              <Advent os={{ display: "cover", arg }} />
                            </Shadow>
                            {/* Darkens as the cover turns away. */}
                            <div
                              className="absolute inset-0 bg-black"
                              style={{
                                opacity: unfolded ? 0.5 : 0,
                                transition: motion ?? `opacity ${HINGE_MS}ms ${SWING}`,
                              }}
                            />
                          </div>
                        </div>
                        {/* The spine: a brushed strip across the folded edge. */}
                        <div
                          className="absolute top-0"
                          style={{
                            right: 0,
                            width: 2 * T + GAP + 1,
                            height: H,
                            borderRadius: 6,
                            background:
                              "linear-gradient(270deg, hsl(240 4% 70%), hsl(240 4% 92%) 45%, hsl(240 4% 80%) 60%, hsl(240 4% 66%))",
                            transformOrigin: "100% 50%",
                            transform: `translateZ(${-T}px) rotateY(90deg)`,
                            opacity: isOpen ? 0 : 1,
                          }}
                        />
                      </div>

                      {/* The live calendar, flat across both pages once the phone is open. */}
                      {live ? (
                        <div
                          className="absolute overflow-hidden"
                          style={{
                            ...vars,
                            left: -SW,
                            top: -SH / 2,
                            width: 2 * SW,
                            height: SH,
                            borderRadius: SR,
                            transform: "translateZ(1px)",
                            visibility: isOpen ? "visible" : "hidden",
                            pointerEvents: isOpen ? "auto" : "none",
                          }}
                        >
                          <Shadow rootRef={liveRef} style={{ position: "absolute", inset: 0 }}>
                            <Advent
                              key={live}
                              os={{ display: "inner", arg, wake: isOpen }}
                            />
                          </Shadow>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              {/* The line under the open phone. */}
              <div
                className="fixed z-[62] flex min-h-11 flex-wrap items-center justify-between gap-3 text-[14.5px]"
                aria-live="polite"
                style={{
                  ...geo.line,
                  opacity: isOpen ? 1 : 0,
                  pointerEvents: isOpen ? "auto" : "none",
                  transition: motion ?? "opacity .4s .1s",
                }}
              >
                {door ? (
                  <>
                    <span>
                      <span className="text-muted">
                        Day {door.day} · {kindLabel[door.kind]} ·{" "}
                      </span>
                      <span className="font-semibold">{door.title}</span>
                      <span className="text-muted"> {door.line}</span>
                    </span>
                    {href ? (
                      <Link
                        href={href}
                        className="inline-flex h-10 items-center rounded-[17px] bg-foreground px-4 font-semibold text-background"
                      >
                        Open {door.title}
                      </Link>
                    ) : null}
                  </>
                ) : inline ? (
                  <Link
                    href="/advent"
                    className="group mx-auto inline-flex h-10 items-center gap-1.5 font-semibold"
                  >
                    <span>
                      Check out the{" "}
                      <span className="underline decoration-accent decoration-2 underline-offset-4 transition-colors group-hover:text-accent">
                        SwiftPieces Advent Calendar
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="text-accent transition-transform group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </Link>
                ) : null}
              </div>

              {/* The folded phone's click target. */}
              <button
                type="button"
                onClick={open}
                aria-label="Open the SwiftPieces advent calendar"
                tabIndex={active ? -1 : 0}
                className="fixed z-[51] cursor-pointer rounded-[30px] outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
                style={{
                  ...geo.launcher,
                  transform: "rotate(6deg)",
                  animation: float,
                  pointerEvents: active ? "none" : "auto",
                }}
              />
            </>,
            document.body,
          )
        : null}
    </>
  );
}
