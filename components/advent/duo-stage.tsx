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

/**
 * The iPhone Duo simulator (github.com/doan-labs/duo, MIT). It only takes a pose (hinge angle, turn)
 * by postMessage from a page on its own origin, or from localhost to localhost, so the real unfold
 * needs the shell served beside this page (NEXT_PUBLIC_DUO_SHELL). In development that is a local
 * copy on :4800. Anywhere the hinge can't be driven, the open phone is a second frame that is
 * revealed instead.
 */
const HOSTED = "https://duo.doan-labs.com/device/";
const SHELL =
  process.env.NEXT_PUBLIC_DUO_SHELL ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:4800/device/"
    : HOSTED);
/**
 * Where the simulator loads the advent app from (advent/duo/README.md in the Pro repo). Production is
 * Pro; in development it is the Pro dev server, which sends CORS for /release.json and /apps/* (Pro's
 * next.config.ts).
 */
const APP_ORIGIN =
  process.env.NEXT_PUBLIC_ADVENT_APP_ORIGIN ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:3200"
    : "https://pro.swiftpieces.com");
const APP_ID = "com.swiftpieces.advent";
const FREE = "https://swiftpieces.com";
const PRO = "https://pro.swiftpieces.com";

/** The closed phone turns a little to the right (radians, the shell's whole-phone yaw). */
const CLOSED_YAW = -0.35;
/** The shell frames the closed phone at about this share of the frame's height, this wide for its height. */
const CLOSED_HEIGHT = 0.75;
const CLOSED_ASPECT = 0.69;
/** How long the shell's hinge takes to swing, ms. */
const HINGE_MS = 750;
const FLY_MS = 620;


/**
 * The simulator is a whole phone: Home, the switcher, Safari, the App Store. On our page it may only
 * run the advent, so its frames get no popups, no top navigation, no forms and no camera, microphone
 * or location, and when the calendar leaves the screen the page covers the phone and reloads it
 * straight into the calendar (see `bounce` below).
 */
const SANDBOX = "allow-scripts allow-same-origin";
const ALLOW =
  "fullscreen; camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; display-capture 'none'";
/** How long the calendar may be off screen while open before the phone is brought back to it, ms. */
const AWAY_MS = 250;

const src = (shell: string, deg: number, yaw: number, arg?: string) =>
  `${shell}?${new URLSearchParams({ dev: APP_ORIGIN, app: APP_ID, deg: String(deg), yaw: String(yaw), hud: "0", ...(arg ? { arg } : {}) })}`;

/** The slow float: a few pixels up and back, with the shadow below tightening as the phone rises. */
const FLOAT_CSS = `@keyframes duo-float{0%,100%{translate:0 0}50%{translate:0 -9px}}
@keyframes duo-shadow{0%,100%{transform:scale(1)}50%{transform:scale(.82)}}
@keyframes duo-wait{50%{opacity:.15}}`;

type Phase = "closed" | "flying" | "open" | "closing" | "returning";

/** Sizes for the open stage, the frame that renders it and the closed phone in the corner. */
function geometry() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sm = vw >= 640;
  const restH = sm ? 300 : 180;
  const restW = restH * CLOSED_ASPECT;
  const margin = sm ? 32 : 16;
  const stageW = Math.min(1180, (vh - 180) * 1.6, vw - 32);
  const stageH = stageW / 1.6;
  // The frame is drawn at least big enough that the corner phone is a scale-down, never a blurry scale-up.
  const k = Math.max(1, restH / (CLOSED_HEIGHT * stageH));
  const w = stageW * k;
  const h = stageH * k;
  const cy = vh * 0.46;
  const dx = vw - margin - restW / 2 - vw / 2;
  const dy = vh - margin - restH / 2 - cy;
  const s = restH / (CLOSED_HEIGHT * h);
  return {
    frame: { left: (vw - w) / 2, top: cy - h / 2, width: w, height: h },
    stage: { left: (vw - stageW) / 2, top: cy - stageH / 2, width: stageW, height: stageH },
    // The open phone fills about two thirds of the stage's width and three quarters of its height.
    phone: {
      left: vw / 2 - stageW * 0.33,
      width: stageW * 0.66,
      bottom: cy + stageH * 0.38,
    },
    open: `scale(${1 / k})`,
    rest: `translate(${dx}px, ${dy}px) scale(${s}) rotate(6deg)`,
    launcher: { right: margin, bottom: margin, width: restW, height: restH },
    // The soft shadow the floating phone casts on the page.
    shadow: {
      right: margin + restW * 0.14,
      bottom: margin - 22,
      width: restW * 0.72,
      height: 26,
    },
  };
}
type Geo = ReturnType<typeof geometry>;

/**
 * Calls `done` once the page draws smoothly again (a few quick frames in a row), at the latest after
 * `maxMs`. A stall in between, such as the GPU catching up on a 3D frame that just woke, restarts the count.
 */
function whenSmooth(done: () => void, minMs = 120, maxMs = 1500) {
  const t0 = performance.now();
  let last = t0;
  let quick = 0;
  const step = (now: number) => {
    quick = now - last < 40 ? quick + 1 : 0;
    last = now;
    if ((now - t0 >= minMs && quick >= 4) || now - t0 >= maxMs) done();
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * The advent itself: the calendar app running in the real iPhone Duo simulator. The phone waits closed
 * in the bottom-right corner, turned a little, with today's door on its cover. A click flies it to the
 * middle of the screen and swings it open on its own hinge, where every door, logo and showcase happens.
 * When a door is opened there, the app tells this page which one (postMessage
 * `swiftpieces-advent-open`) and the line under the device links to that drop.
 */
export function DuoStage({
  site,
  inline = false,
  startOpen = false,
  prewarm = false,
  openSignal = 0,
  onUp,
  onAwake,
}: {
  site: "free" | "pro";
  /** Only the phone, no "Open the calendar" row: the home page's corner phone, opened in place. */
  inline?: boolean;
  /** Unfold as soon as the phone is up (the corner phone was tapped). */
  startOpen?: boolean;
  /** Boot the open simulator too while the phone waits, so a tap opens it at once. */
  prewarm?: boolean;
  /** Bumped by the corner still when tapped before the live phone is up: open as soon as it is. */
  openSignal?: number;
  /** The live phone is on screen in the corner. */
  onUp?: () => void;
  /**
   * The corner phone only: the live phone is showing (true) or asleep behind the corner's still (false).
   * Folded in the corner it is a full-size 3D scene scaled down, so it sleeps there (opacity 0, which
   * Chrome stops drawing) and the still stands in for it until a tap.
   */
  onAwake?: (awake: boolean) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [shell, setShell] = useState(SHELL);
  /** The hinge answers this page: one frame, folded and unfolded by pose messages. */
  const [hinge, setHinge] = useState(false);
  const [arg, setArg] = useState<string | undefined>();
  const [today, setToday] = useState(0);
  const [day, setDay] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  /** The shell has drawn (`ready`); the advent app itself is on screen (`appUp`), past the boot screen. */
  const [ready, setReady] = useState(false);
  const [appUp, setAppUp] = useState(false);
  /** Without the hinge: the open simulator, mounted on first intent so the page stays light. */
  const [warm, setWarm] = useState(startOpen || prewarm);
  const [openReady, setOpenReady] = useState(false);
  /** The open frame's app is on screen, past the shell's boot screen: only then is it revealed. */
  const [openAppUp, setOpenAppUp] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const openFrame = useRef<HTMLIFrameElement>(null);
  const timers = useRef<number[]>([]);
  const reduce = useRef(false);
  /** The calendar left the screen while open: the phone is covered until it is back. */
  const [away, setAway] = useState(false);
  /** Bumped to reload the interactive simulator straight into the calendar. */
  const [gen, setGen] = useState(0);
  /**
   * Bumped when the advent app's release changes under an open page (a deploy while the tab was away).
   * The simulator keeps one install per origin for every tab and frame, so the first frame to boot the new
   * release ends the sessions still running the old one, which then show the shell's "updating" sheet.
   * Coming back to the tab, a changed release reloads both frames instead.
   */
  const [rel, setRel] = useState(0);
  const phaseRef = useRef<Phase>("closed");
  phaseRef.current = phase;
  const hingeRef = useRef(false);
  hingeRef.current = hinge;
  const bouncing = useRef(false);
  const awayTimer = useRef<number | undefined>(undefined);
  /** Each calendar view (cover, inner) the interactive simulator runs, and whether it is on screen. */
  const views = useRef(new Map<MessageEventSource, boolean>());
  /** Came from the corner phone on another page (`?open=1`): open once the phone is on screen. */
  const autoOpen = useRef(startOpen);
  /** Showing, not asleep behind the corner's still (see `onAwake`). Only the corner phone ever sleeps. */
  const [awake, setAwake] = useState(!inline);
  const awakeRef = useRef(!inline);
  awakeRef.current = awake;
  /** Tapped: both frames are waking behind the still, and the phone flies once they have caught up. */
  const [waking, setWaking] = useState(false);
  /**
   * Asked to open before everything it needs is up: the folded phone, and without the hinge the open
   * frame too. Nothing moves until all of it is, so an open always runs end to end (fly, unfold, screen);
   * meanwhile the phone shows it is loading. Gives up quietly if the simulator never comes up.
   */
  const [pending, setPending] = useState(false);
  /** The float's phase from the wall clock, so the live phone and the corner's still bob in step. */
  const [floatDelay] = useState(() => `-${Date.now() % 6500}ms`);
  /**
   * The corner phone has drawn its 3D scene at least once. Until then it sleeps at a nearly-0 opacity, not
   * 0: Chrome doesn't draw a cross-origin frame it treats as hidden, so a phone asleep from the start would
   * only build its scene on the first tap and that open would skip the fly-in and unfold.
   */
  const [drawn, setDrawn] = useState(!inline);

  useEffect(() => {
    const shellUrl = new URL(SHELL, window.location.href);
    const local = (h: string) => h === "localhost" || h === "127.0.0.1";
    setShell(shellUrl.href);
    setHinge(
      shellUrl.origin === window.location.origin ||
        (local(shellUrl.hostname) && local(window.location.hostname)),
    );
    setMounted(true);
    setGeo(geometry());
    setToday(adventDay());
    reduce.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // `?day=9` pins the calendar to a day while developing (the app reads it as its deep-link arg).
    if (process.env.NODE_ENV === "development") {
      const d = new URLSearchParams(window.location.search).get("day");
      if (d && /^\d{1,2}$/.test(d)) setArg(d);
    }
    // `?open=1`: arriving from the corner phone on another page, so open as soon as the phone is up.
    const params = new URLSearchParams(window.location.search);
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
      const d =
        (e.data as { type?: string; day?: unknown; ready?: unknown } | null) ??
        null;
      if (!d || typeof d !== "object") return;
      if (
        d.type === "swiftpieces-advent-open" &&
        typeof d.day === "number" &&
        Number.isInteger(d.day)
      )
        setDay(d.day);
      // The app posts from its own frame inside the shell, so its origin is the shell's or opaque.
      // The shell cross-fades out of its boot screen as the app appears: wait for that to finish.
      // The interactive simulator: the one frame with the hinge, the open frame without it.
      const live = () =>
        (hingeRef.current ? frame.current : openFrame.current)?.contentWindow ??
        null;
      // The app runs in a frame inside the shell, so its parent says which simulator it is in.
      const inLive = () => {
        try {
          return !!e.source && (e.source as Window).parent === live();
        } catch {
          return false;
        }
      };
      if (d.type === "swiftpieces-advent-ready") {
        // Which simulator the app is in: the open frame's boot must not count for the folded phone.
        let inOpen = false;
        try {
          inOpen =
            !!e.source &&
            !!openFrame.current &&
            (e.source as Window).parent === openFrame.current.contentWindow;
        } catch {}
        window.setTimeout(() => (inOpen ? setOpenAppUp(true) : setAppUp(true)), 1100);
        if (bouncing.current && inLive())
          window.setTimeout(() => {
            bouncing.current = false;
            setAway(false);
          }, 1100);
      }
      if (
        d.type === "swiftpieces-advent-visible" &&
        typeof (d as { visible?: unknown }).visible === "boolean" &&
        e.source &&
        inLive() &&
        !bouncing.current
      ) {
        const seen = views.current;
        seen.set(e.source, (d as { visible: boolean }).visible);
        for (const w of seen.keys())
          if ((w as Window).parent !== live()) seen.delete(w);
        if ([...seen.values()].some(Boolean)) {
          window.clearTimeout(awayTimer.current);
          setAway(false);
        } else if (phaseRef.current === "open") {
          // Home, the switcher or the lock screen: cover the phone now, and if the calendar isn't back
          // at once, reload the simulator straight into it.
          setAway(true);
          window.clearTimeout(awayTimer.current);
          awayTimer.current = window.setTimeout(() => {
            bouncing.current = true;
            seen.clear();
            setGen((g) => g + 1);
            // If the reloaded calendar never says it is up, uncover the phone anyway.
            window.setTimeout(() => {
              bouncing.current = false;
              setAway(false);
            }, 12000);
          }, AWAY_MS);
        }
      }
      if (e.origin === shellUrl.origin && d.ready === true) {
        if (e.source === frame.current?.contentWindow) {
          setReady(true);
          // If the app never says it is up, show the phone anyway.
          window.setTimeout(() => setAppUp(true), 8000);
        }
        if (e.source === openFrame.current?.contentWindow) setOpenReady(true);
      }
    };
    window.addEventListener("message", on);
    window.addEventListener("resize", resize);
    const pending = timers.current;
    return () => {
      window.removeEventListener("message", on);
      window.removeEventListener("resize", resize);
      for (const t of pending) window.clearTimeout(t);
      window.clearTimeout(awayTimer.current);
    };
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(
      window.setTimeout(fn, reduce.current ? Math.min(ms, 50) : ms),
    );
  }, []);

  /** Poses the phone: the hinge (0 closed, 180 open) and its turn. */
  const pose = useCallback(
    (p: { deg?: number; yaw?: number }) =>
      frame.current?.contentWindow?.postMessage(
        p,
        new URL(shell, window.location.href).origin,
      ),
    [shell],
  );

  const fly = useCallback(() => {
    if (phase !== "closed") return;
    // The corner target hides while open; don't leave a focus ring on it.
    (document.activeElement as HTMLElement | null)?.blur();
    setWarm(true);
    setWaking(false);
    setPhase("flying");
    if (hinge) {
      // Straighten on the way in, then swing it open once it has landed.
      pose({ yaw: 0 });
      later(() => pose({ deg: 180 }), FLY_MS);
      later(
        () => setPhase((p) => (p === "flying" ? "open" : p)),
        FLY_MS + HINGE_MS,
      );
    }
  }, [phase, hinge, pose, later]);

  /**
   * Wake the sleeping corner phone (and the open frame) behind its still, and fly once the page draws
   * smoothly again. Waking a 3D frame floods the GPU for up to a second while it rebuilds; flown through
   * that, the phone froze mid-air and the open screen snapped in. The still covers the wait.
   */
  const open = useCallback(() => {
    if (phase !== "closed" || waking) return;
    if (!(ready && appUp && (hinge || (openReady && openAppUp)))) {
      setWarm(true);
      autoOpen.current = true;
      setPending(true);
      return;
    }
    const asleep = !awakeRef.current;
    // Without the hinge the open frame sleeps once booted, and wakes here too.
    if (!asleep && (hinge || !openAppUp)) return fly();
    awakeRef.current = true;
    setAwake(true);
    setWaking(true);
    whenSmooth(() => {
      if (asleep) onAwake?.(true);
      fly();
    });
  }, [phase, waking, ready, appUp, hinge, openReady, openAppUp, fly, onAwake]);

  // Back in the corner: the still takes over again and the live phone goes back to sleep.
  useEffect(() => {
    // Not while it is waking for a tap (see `open`).
    if (!inline || phase !== "closed" || !awake || waking) return;
    const t = window.setTimeout(() => {
      onAwake?.(false);
      requestAnimationFrame(() => requestAnimationFrame(() => setAwake(false)));
    }, 200);
    return () => window.clearTimeout(t);
  }, [inline, phase, awake, waking, onAwake]);

  useEffect(() => {
    if (openSignal > 0) autoOpen.current = true;
  }, [openSignal]);

  useEffect(() => {
    if (!autoOpen.current || phase !== "closed") return;
    if (!(ready && appUp && (hinge || (openReady && openAppUp)))) {
      setWarm(true);
      setPending(true);
      return;
    }
    autoOpen.current = false;
    const t = window.setTimeout(() => {
      setPending(false);
      open();
    }, reduce.current ? 0 : 350);
    return () => window.clearTimeout(t);
  }, [ready, appUp, hinge, openReady, openAppUp, phase, open, openSignal]);

  // A pending open that never gets everything up is dropped, rather than opening half a phone.
  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => {
      autoOpen.current = false;
      setPending(false);
    }, 20_000);
    return () => window.clearTimeout(t);
  }, [pending]);

  useEffect(() => {
    if (ready && appUp) onUp?.();
  }, [ready, appUp, onUp]);

  // Coming back to the tab: if the app's release changed meanwhile, reload both simulators on it.
  useEffect(() => {
    if (!shell) return;
    let booted: string | undefined;
    const current = () =>
      fetch(`${APP_ORIGIN}/release.json`, { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ build?: { hash?: string } }>) : null))
        .then((j) => j?.build?.hash)
        .catch(() => undefined);
    void current().then((h) => (booted = h));
    const back = () => {
      if (document.visibilityState !== "visible") return;
      void current().then((h) => {
        if (!h || !booted || h === booted || phaseRef.current !== "closed") return;
        booted = h;
        setReady(false);
        setAppUp(false);
        setOpenReady(false);
        setOpenAppUp(false);
        setDrawn(!inline);
        setRel((n) => n + 1);
      });
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [shell, inline]);

  useEffect(() => {
    if (drawn || !ready || !appUp) return;
    const t = window.setTimeout(() => setDrawn(true), 2500);
    return () => window.clearTimeout(t);
  }, [drawn, ready, appUp]);

  // Without the hinge: reveal the open frame once the phone has landed and that frame has drawn.
  useEffect(() => {
    if (hinge || phase !== "flying") return;
    const t = window.setTimeout(
      () => setPhase((p) => (p === "flying" && openReady && openAppUp ? "open" : p)),
      reduce.current ? 0 : FLY_MS,
    );
    const fallback = window.setTimeout(
      () => setPhase((p) => (p === "flying" ? "open" : p)),
      FLY_MS + 7000,
    );
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(fallback);
    };
  }, [hinge, phase, openReady, openAppUp]);

  const close = useCallback(() => {
    if (phase === "closed" || phase === "closing" || phase === "returning")
      return;
    setPhase("closing");
    if (hinge) pose({ deg: 0 });
    // Fold first, then turn it and send it back to its corner.
    later(
      () => {
        if (hinge) pose({ yaw: CLOSED_YAW });
        setPhase("returning");
      },
      hinge ? HINGE_MS : 300,
    );
    later(
      () => {
        setPhase("closed");
        if (!hinge && !prewarm) {
          setWarm(false);
          setOpenReady(false);
          setOpenAppUp(false);
        }
      },
      (hinge ? HINGE_MS : 300) + FLY_MS,
    );
  }, [phase, hinge, pose, later, prewarm]);

  useEffect(() => {
    if (phase === "closed") return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    // A tap in the simulator moves focus into it, where Escape means the Duo's own Home. Taps don't
    // need focus, so it comes straight back here and Escape keeps closing the calendar.
    const refocus = () =>
      window.setTimeout(() => {
        const el = document.activeElement;
        if (el && (el === frame.current || el === openFrame.current)) {
          (el as HTMLElement).blur();
          window.focus();
        }
      }, 0);
    window.addEventListener("blur", refocus);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", refocus);
    };
  }, [phase, close]);

  // Only a door that is open today links anywhere, whatever the frame says.
  const door = day && day >= 1 && day <= today ? DOORS[day - 1] : undefined;
  const href = door?.href
    ? door.href.startsWith("http") || door.site === site
      ? door.href
      : `${door.site === "free" ? FREE : PRO}${door.href}`
    : undefined;

  const active = phase !== "closed";
  const unfolded = phase === "open";
  const centred = phase === "flying" || phase === "open" || phase === "closing";
  const motion = reduce.current ? "none" : undefined;
  const ease = "cubic-bezier(.2,.8,.2,1)";
  // Without the hinge the open frame covers the folded one once it is revealed.
  const revealed = !hinge && (phase === "open" || phase === "closing");
  // At rest the folded phone drifts up and down, slowly, as if floating; it stops for the flight.
  const floating = phase === "closed" && !reduce.current;
  const float = floating ? `duo-float 6.5s ease-in-out ${floatDelay} infinite` : "none";

  return (
    <>
      {inline ? null : (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-[15px] text-muted">
        <button
          type="button"
          onClick={open}
          onPointerEnter={() => setWarm(true)}
          onFocus={() => setWarm(true)}
          className="inline-flex h-11 items-center rounded-[18px] bg-foreground px-5 text-[14.5px] font-semibold text-background"
        >
          {pending ? "Loading the calendar…" : "Open the calendar"}
        </button>
        <span>
          {today
            ? "Or tap the Duo in the corner. A new door opens every midnight Pacific."
            : "Or tap the Duo in the corner. The first door opens December 1 at midnight Pacific."}
        </span>
      </div>
      )}

      {/* On <body>, so no ancestor's transform or stacking context can trap position: fixed. */}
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
                  opacity: ready && appUp && awake && phase === "closed" ? 1 : 0,
                  animation: floating
                    ? `duo-shadow 6.5s ease-in-out ${floatDelay} infinite`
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

              {/* The phone: one simulator that waits folded in the corner, flies to the middle and unfolds. */}
              <div
                className="pointer-events-none fixed"
                style={{
                  // Folded in the corner it sits under the site's pop-ups (z-60); open, it is the pop-up.
                  zIndex: active ? 61 : 50,
                  ...geo.frame,
                  transform: centred ? geo.open : geo.rest,
                  animation: float,
                  opacity: ready && appUp && awake && !revealed ? 1 : drawn ? 0 : 0.001,
                  // The corner phone swaps with its still in place, so it wakes and sleeps without a fade.
                  transition:
                    motion ??
                    `transform ${FLY_MS}ms ${ease}, opacity ${revealed ? ".25s .2s" : inline ? "0s" : ".5s"}`,
                }}
              >
                <iframe
                  key={`${hinge ? gen : 0}-${rel}`}
                  ref={frame}
                  // A reload while open (see `bounce`) boots the phone already open and facing us.
                  src={
                    hinge && gen > 0
                      ? src(shell, 180, 0, arg)
                      : src(shell, 0, CLOSED_YAW, arg)
                  }
                  title="The SwiftPieces advent, running in the iPhone Duo simulator"
                  className="absolute inset-0 size-full border-0"
                  style={{
                    pointerEvents: unfolded && hinge ? "auto" : "none",
                    // The shell is a light page: a dark page around a frame of another scheme paints it opaque white.
                    colorScheme: "light",
                  }}
                  tabIndex={unfolded && hinge ? 0 : -1}
                  sandbox={SANDBOX}
                  allow={ALLOW}
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Without the hinge: the open simulator, revealed over the folded one. */}
              {!hinge && warm ? (
                <div
                  className="fixed z-[61]"
                  style={{
                    ...geo.stage,
                    clipPath: revealed
                      ? "inset(0% 0% 0% 0% round 28px)"
                      : "inset(0% 32% 0% 32% round 28px)",
                    // Nearly 0, not 0, until its calendar is up: Chrome stops drawing a cross-origin frame it treats
                    // as hidden, so the phone would only boot its 3D scene once revealed and the first open would skip
                    // the unfold. Once booted it goes to 0, so a second full-size 3D scene isn't drawn the whole time
                    // the page is open. It wakes (back to 0.001) on the tap, with the corner phone and before either moves
                    // (see `open`); woken later, its rebuild froze the flight and the open screen snapped in.
                    opacity: revealed ? 1 : openAppUp && phase === "closed" && !waking ? 0 : 0.001,
                    pointerEvents: revealed ? "auto" : "none",
                    transition:
                      motion ??
                      `clip-path .8s ${ease}, opacity .35s`,
                  }}
                >
                  <iframe
                    key={`${gen}-${rel}`}
                    ref={openFrame}
                    src={src(shell, 180, 0, arg)}
                    title="The SwiftPieces advent, open"
                    className="absolute inset-0 size-full border-0"
                    tabIndex={revealed ? 0 : -1}
                    style={{ colorScheme: "light" }}
                    sandbox={SANDBOX}
                    allow={ALLOW}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : null}

              {/* The line under the open Duo: above the phone, whose frame reaches past its edges and would
                  otherwise sit over these links. */}
              <div
                className="fixed z-[62] flex min-h-11 flex-wrap items-center justify-between gap-3 text-[14.5px]"
                aria-live="polite"
                style={{
                  left: geo.phone.left,
                  width: geo.phone.width,
                  top: geo.phone.bottom + 14,
                  opacity: unfolded ? 1 : 0,
                  pointerEvents: unfolded ? "auto" : "none",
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
                  <Link href="/advent" className="group mx-auto inline-flex h-10 items-center gap-1.5 font-semibold">
                    <span>
                      Check out the{" "}
                      <span className="underline decoration-accent decoration-2 underline-offset-4 transition-colors group-hover:text-accent">
                        SwiftPieces Advent Calendar
                      </span>
                    </span>
                    <span aria-hidden className="text-accent transition-transform group-hover:translate-x-0.5">→</span>
                  </Link>
                ) : null}
              </div>

              {/* While the calendar is off screen: a cover over the phone until it is back. */}
              <div
                aria-hidden={!(away && active)}
                className="fixed z-[63] flex items-center justify-center rounded-[28px] bg-background text-[14.5px] text-muted"
                style={{
                  ...geo.stage,
                  opacity: away && active ? 1 : 0,
                  pointerEvents: away && active ? "auto" : "none",
                  transition: motion ?? "opacity .2s",
                }}
              >
                Back to the calendar…
              </div>

              {/* The corner phone's click target, over the folded phone only. */}
              <button
                type="button"
                onClick={open}
                onPointerEnter={() => setWarm(true)}
                onFocus={() => setWarm(true)}
                aria-label="Open the SwiftPieces advent calendar"
                tabIndex={active ? -1 : 0}
                className="fixed z-[51] cursor-pointer rounded-[30px] outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
                style={{
                  ...geo.launcher,
                  transform: "rotate(6deg)",
                  animation: float,
                  pointerEvents: active ? "none" : "auto",
                } as CSSProperties}
              >
                {pending ? (
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-[30px] bg-background/40 [animation:duo-wait_1.2s_ease-in-out_infinite]"
                  />
                ) : null}
              </button>
            </>,
            document.body,
          )
        : null}
    </>
  );
}
