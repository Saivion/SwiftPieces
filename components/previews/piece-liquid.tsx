"use client";
// The SwiftPieces liquid glass language for the web previews: the same merge distance, rest gaps, bud cycle and
// letter morph as registry/foundation/PieceLiquid.swift, so a preview melts and buds the way its piece does.
// The rules are in LIQUID_GLASS.md at the repo root.
//
// The web has no Liquid Glass, so a `LiquidGroup` draws its glass twice. The glass pass draws every `Liquid`
// shape as a plain fill (content hidden but still laid out) through an SVG goo filter: a blur, then an alpha
// threshold, so shapes closer than the merge distance melt into one through a smooth neck of clear glass, traced by a
// hairline edge, with a light rim and a soft lift. The content pass draws the same shapes clear on top, with their icons and labels crisp. Both passes are the
// same children with the same props, so they move in step: keep a group's state above it, never inside it.
import { memo, createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { t as tr, type Spring } from "./piece-motion";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/** The language's values, mirroring PieceLiquid in Swift. Lengths are in iOS points. */
export const liquid = {
  /** Shapes closer than this share a neck. */
  merge: 20,
  /** Parts of one control rest joined: the neck holds, short and smooth, about two thirds of their height. */
  joined: 4,
  /** Separate actions rest apart: they only goo while budding or melting. */
  apart: 26,
  /** How far a bubble shrinks while it is home inside its parent. */
  homeScale: 0.72,
  /** A bubble leaving its parent. */
  split: { duration: 0.62, bounce: 0.22 } satisfies Spring,
  /** A bubble going home: no bounce, so it never pokes out through the far side of its parent. */
  home: { duration: 0.5, bounce: 0 } satisfies Spring,
} as const;

/** The glass material, following the site theme (app/globals.css, --pv-glass*). The body is translucent, so what is
 *  behind a group shows through it; `solid` is the same glass as one opaque colour, for mixing into a tint. */
export const glass = {
  /** The translucent body. */
  fill: "var(--pv-glass, rgba(38,38,41,.62))",
  /** The body as one opaque colour over the stage, for `color-mix` with a tint. */
  solid: "var(--pv-glass-solid, #2a2a2d)",
  /** The lens shade that gathers toward the inside of the edge. */
  shade: "var(--pv-glass-shade, rgba(0,0,0,.24))",
  /** The light the top of the lens catches. */
  light: "var(--pv-glass-light, #3d3d3d)",
  /** The soft shadow outside a group. */
  lift: "var(--pv-glass-lift, rgba(0,0,0,.45))",
  /** The hairline traced around a group's merged outline. */
  edge: "var(--pv-glass-edge, rgba(255,255,255,.12))",
  /** Kept for callers that drew their own rim. */
  rim: "var(--pv-glass-rim, rgba(255,255,255,.16))",
} as const;

/**
 * The glass material as two lookup tables over the blurred outline (0 far outside, 0.5 on the edge, 1 deep inside),
 * one per site theme: what colour and how much cover each band gets. Just inside the edge a fine outline, then a
 * soft shade that fades into the translucent body; light glass is milky white, dark glass smoky. One lookup in place
 * of separate fills, shades and outlines keeps a page of moving glass at full frame rate.
 */
// Clear glass D1 (2026-12-16): an opaque white body (dark: #262627) with a hairline ring traced just outside the
// edge and a bright rim just inside it. Nothing shows through: no backdrop sits behind a piece.
const MATERIAL = {
  light: lookup([[0, 0, 0], [0.4, 0.04, 0.05], [0.45, 0.04, 0.11], [0.5, 0.9, 0.96], [0.55, 1, 1], [0.6, 0.995, 1], [0.7, 0.99, 1]]),
  dark: lookup([[0, 0, 0], [0.4, 0, 0.25], [0.45, 0, 0.5], [0.5, 0.22, 1], [0.55, 0.17, 1], [0.6, 0.155, 1], [0.7, 0.15, 1]]),
} as const;

/** Steps of [from, grey, cover] as 21-entry feFunc tables. */
function lookup(steps: Array<[number, number, number]>) {
  const tone: number[] = [], cover: number[] = [];
  for (let i = 0; i <= 20; i++) {
    const h = i / 20;
    const [, g, a] = steps.reduce((at, step) => (h >= step[0] - 1e-9 ? step : at), steps[0]);
    tone.push(g); cover.push(a);
  }
  return { tone: tone.join(" "), cover: cover.join(" ") };
}

type Pass = "glass" | "content";
const PassContext = createContext<Pass | null>(null);
/** The CSS length of one iOS point inside the current group, so shapes and offsets can be written in points. */
const UnitContext = createContext("1px");

/**
 * Whether this browser is WebKit: Safari, and every browser on iPhone and iPad. WebKit drops an SVG reference filter
 * (`filter: url(#…)`) from an element once anything inside it runs on its own GPU layer, and a running transform or
 * opacity transition (a bud, a toggle, a morph) puts the shape on one. The goo pass would then paint its raw input.
 * So on WebKit the goo pass runs no transitions or animations of its own (`.pv-glass-sync`, app/globals.css): while
 * the content pass animates, `useGlassSync` copies each element's live geometry onto its twin in the goo pass every
 * frame. Plain style writes make no GPU layer, so the filter holds and the glass melts as it does in Chrome.
 * Read once, after hydration; Chrome, Edge and Firefox keep the transitions in both passes.
 */
let webkit: boolean | undefined;
export function isWebKit(): boolean {
  if (webkit !== undefined) return webkit;
  const ua = navigator.userAgent;
  // Every iOS browser is WebKit, whatever its name (CriOS, FxiOS, EdgiOS carry no "Chrome/"); on the desktop, Safari
  // is the WebKit browser that names no Blink engine.
  webkit = /AppleWebKit/.test(ua) && !/(Chrome|Chromium|Edg|OPR|SamsungBrowser)\//.test(ua);
  return webkit;
}

/** What the goo pass copies from the content pass while it moves: everything that changes a shape's outline. */
const SYNCED = ["transform", "translate", "scale", "rotate", "opacity", "width", "height", "top", "right", "bottom", "left", "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"] as const;

/** The elements of a pass in document order. The goo pass's content-hiding wrappers are skipped, so both lists pair up. */
const elementsOf = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>("*:not([data-pv-skip])")).filter((el) => el instanceof HTMLElement);

/**
 * Every group's sync shares one frame loop that reads first and writes after (2026-12-26). Each group used to run its
 * own loop that read its content pass's live styles and wrote them onto its goo pass at once, so with many groups on a
 * page (the home wall has dozens) each group's read made the browser restyle everything the previous group had just
 * written: a phone spent seconds a frame doing that when the wall came back into view. Read all, then write all, gives
 * the same values on the same frame with one restyle.
 */
type Write = [HTMLElement, string, string];
/**
 * `root` is the group's content pass. `read` returns the live writes while the group moves (`moving`), or null once it
 * has settled; `done` then gives the last writes.
 */
type GlassSync = { root: HTMLElement; read: (moving: boolean) => Write[] | null; done: () => Write[] };
const glassSyncs = new Set<GlassSync>();
let glassFrame = 0;

/**
 * The groups whose content pass has an animation or transition, as `root.getAnimations({ subtree: true })` answers for
 * each, from one look at the page's animations a frame (2026-12-28). Each subtree query walks every animation on the
 * page, so asking all the groups on the home wall (about 40, over 300 animations) took about half the sync's time on
 * an iPhone. Null where the browser can't list the page's animations; each group then asks for itself, as before.
 */
function movingRoots(syncs: GlassSync[]): Set<Element> | null {
  if (typeof document.getAnimations !== "function") return null;
  const roots = new Set<Element>(syncs.map((sync) => sync.root)), moving = new Set<Element>();
  for (const animation of document.getAnimations()) {
    const effect = animation.effect;
    // An animation on an element or one of its pseudo-elements counts for every group that holds the element.
    for (let el = effect instanceof KeyframeEffect ? effect.target : null; el; el = el.parentElement) if (roots.has(el)) moving.add(el);
  }
  return moving;
}

function glassTick() {
  glassFrame = 0;
  const writes: Write[][] = [];
  const syncs = [...glassSyncs];
  let moving: Set<Element> | null = null;
  try { moving = movingRoots(syncs); } catch { moving = null; }
  for (const sync of syncs) {
    // One group failing stops only that group, as its own loop did.
    try {
      const list = sync.read(moving ? moving.has(sync.root) : sync.root.getAnimations({ subtree: true }).length > 0);
      if (list) writes.push(list);
      else { glassSyncs.delete(sync); writes.push(sync.done()); }
    } catch { glassSyncs.delete(sync); }
  }
  for (const list of writes) for (const [el, p, v] of list) el.style.setProperty(p, v);
  if (glassSyncs.size && !glassFrame) glassFrame = requestAnimationFrame(glassTick);
}
function startGlassSync(sync: GlassSync) {
  glassSyncs.add(sync);
  if (!glassFrame) glassFrame = requestAnimationFrame(glassTick);
}
function stopGlassSync(sync: GlassSync) {
  glassSyncs.delete(sync);
  if (!glassSyncs.size && glassFrame) { cancelAnimationFrame(glassFrame); glassFrame = 0; }
}

/**
 * WebKit only (see isWebKit): while anything in the content pass transitions or animates, mirror its live geometry onto
 * the goo pass each frame; when it all settles, hand each property back to the value React set, read off the content
 * twin, which has the same props.
 */
function useGlassSync(glassRef: React.RefObject<HTMLDivElement | null>, contentRef: React.RefObject<HTMLDivElement | null>) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(isWebKit()), []);
  useEffect(() => {
    const glassRoot = glassRef.current, contentRoot = contentRef.current;
    if (!on || !glassRoot || !contentRoot || typeof contentRoot.getAnimations !== "function") return;
    const pairs = () => {
      const g = elementsOf(glassRoot), c = elementsOf(contentRoot);
      return g.length === c.length ? g.map((el, i) => [el, c[i]] as const) : null;
    };
    // What has to change on the goo pass: the live values while moving, React's own once settled. Reads only.
    const diff = (live: boolean) => {
      const out: Write[] = [];
      const list = pairs();
      if (!list) return out;
      for (const [g, c] of list) {
        const from = live ? getComputedStyle(c) : c.style;
        for (const p of SYNCED) {
          const v = from.getPropertyValue(p);
          if (g.style.getPropertyValue(p) !== v) out.push([g, p, v]);
        }
      }
      return out;
    };
    const sync: GlassSync = {
      root: contentRoot,
      read: (moving) => (moving ? diff(true) : null),
      done: () => diff(false),
    };
    const start = () => startGlassSync(sync);
    const events = ["transitionrun", "animationstart"] as const;
    for (const e of events) contentRoot.addEventListener(e, start);
    start();
    return () => {
      stopGlassSync(sync);
      for (const e of events) contentRoot.removeEventListener(e, start);
    };
  }, [on, glassRef, contentRef]);
  return on;
}

/** A length in points as CSS, against `unit` (one point). */
const len = (points: number, unit: string) => `calc(${unit} * ${+points.toFixed(3)})`;

/**
 * A group of glass shapes that merge into one liquid surface, like `PieceLiquidGroup`. `unit` is the CSS length of
 * one iOS point in this preview (`"0.19cqw"` on the 4:3 stage); the goo is sized from it, so the neck is the same
 * width at every preview size. Lay the shapes out inside `children` exactly as the piece does.
 */
export function LiquidGroup({ unit, merge = liquid.merge, axis = "x", lift = true, appearance, className, style, children }: {
  unit: string;
  merge?: number;
  /** Pins the glass to one appearance whatever the site theme, for chrome over a dark photo or scrim. */
  appearance?: "light" | "dark";
  /** The direction the shapes line up in. The goo reaches far along it and barely across it. */
  axis?: "x" | "y" | "both";
  lift?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const id = `sp-goo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const probe = useRef<HTMLSpanElement>(null);
  // One point in pixels, measured once the preview has a size. 2px is a fair first guess for the server render.
  const [px, setPx] = useState(2);
  useEffect(() => {
    const el = probe.current;
    if (!el) return;
    // Layout pixels, not screen pixels: a filter works in the element's own space, before any scale on the stage.
    const read = () => setPx(Math.max(el.offsetWidth / 100, 0.25));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // A Gaussian goo that reached the full merge distance in every direction would also swell every edge, so it
  // reaches far along the row and barely across it (shapes keep their height). At the joined gap that gives a short,
  // smooth neck about two thirds of the shapes' height, the way Liquid Glass joins two shapes; it thins as they part
  // and snaps short of the merge distance. The crisp shapes are drawn on top, so nothing ever shrinks.
  const along = merge * 0.55 * px, across = merge * 0.15 * px;
  const deviation = axis === "x" ? `${along} ${across}` : axis === "y" ? `${across} ${along}` : `${merge * 0.35 * px}`;
  const r = (n: number) => +n.toFixed(3);
  const glassRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const synced = useGlassSync(glassRef, contentRef);
  return (
    <UnitContext.Provider value={unit}>
      <div className={`relative ${className ?? ""}`} style={style}>
        <span ref={probe} aria-hidden className="pointer-events-none absolute left-0 top-0 h-0" style={{ width: len(100, unit), visibility: "hidden" }} />
        <svg aria-hidden width="0" height="0" className="absolute">
          {(["light", "dark"] as const).map((theme) => (
            <filter key={theme} id={`${id}-${theme}`} x="-30%" y="-60%" width="160%" height="220%" colorInterpolationFilters="sRGB">
              {/* The outline only: every shape is drawn opaque in this pass, so the goo reads alpha and colour never blurs. */}
              <feGaussianBlur in="SourceAlpha" stdDeviation={deviation} result="blur" />
              {/* Threshold at exactly half: a straight edge stays where it was. */}
              <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 30 -14.5" result="goo" />
              <feComposite in="SourceAlpha" in2="goo" operator="over" result="mask" />
              {/* The outline softened a little, copied into every channel, then looked up: outline, shade and body. */}
              <feGaussianBlur in="mask" stdDeviation={r(2.5 * px)} result="soft" />
              <feColorMatrix in="soft" type="matrix" values="0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 1 0" result="depth" />
              <feComponentTransfer in="depth">
                <feFuncR type="table" tableValues={MATERIAL[theme].tone} />
                <feFuncG type="table" tableValues={MATERIAL[theme].tone} />
                <feFuncB type="table" tableValues={MATERIAL[theme].tone} />
                <feFuncA type="table" tableValues={MATERIAL[theme].cover} />
              </feComponentTransfer>
            </filter>
          ))}
        </svg>
        <PassContext.Provider value="glass">
          {/* Hidden as a whole, so text and fills that are not glass never pass through the goo; each `Liquid` turns
              its own fill back on, nested ones included. */}
          <div ref={glassRef} aria-hidden className={`pv-glass-pass pointer-events-none absolute inset-0${synced ? " pv-glass-sync" : ""}`} style={{
            visibility: "hidden",
            ["--pv-goo-light" as string]: `url(#${id}-light)`,
            ["--pv-goo-dark" as string]: `url(#${id}-dark)`,
            // The lift: a soft shadow under the group, which reads faintly through the glass as depth.
            ["--pv-goo-lift" as string]: lift ? `drop-shadow(0 ${len(6, unit)} ${len(10, unit)} ${glass.lift})` : "drop-shadow(0 0 0 transparent)",
            // A pinned appearance wins over the theme's choice (app/globals.css, .pv-glass-pass).
            ...(appearance ? { filter: `url(#${id}-${appearance}) var(--pv-goo-lift)` } : null),
          }}>
            {children}
          </div>
        </PassContext.Provider>
        <PassContext.Provider value="content">
          {/* At least the group's own height, like the glass pass: shapes placed absolutely against the group's edges
              land in the same place in both passes, so a tint painted here sits exactly on its glass. */}
          <div ref={contentRef} className="relative" style={{ minHeight: "100%" }}>{children}</div>
        </PassContext.Provider>
      </div>
    </UnitContext.Provider>
  );
}

/** Where a bubble sits: `out` at `rest`, otherwise home inside its parent, shrunk. Offsets are in points. */
export type Bud = { out: boolean; rest?: [number, number]; home: [number, number] };

/**
 * One liquid glass shape, like `.pieceLiquid(_:tint:)`. `radius` is its corner radius in points (`"capsule"` for a
 * capsule or circle). Inside a `LiquidGroup` it draws once in each pass; on its own it draws a single glass shape
 * with a rim and lift. `bud` runs the bud cycle on the shape itself. `tint` is an opaque colour with a meaning, painted
 * crisp inside the glass; `"transparent"` is no glass at all, for content that must ride with the group's shapes.
 */
export function Liquid({ radius = "capsule", tint, bud, className, style, children }: {
  /** `"capsule"` is the Clear glass squircle: a corner about 42% of the shape's height (a circle never forms, except
   *  for `"circle"`, kept for avatars, thumbs and dots). */
  radius?: number | "capsule" | "circle";
  tint?: string;
  bud?: Bud;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const pass = useContext(PassContext);
  const unit = useContext(UnitContext);
  const [corner, measure] = useSquircle(radius, unit);
  const placed = bud ? budStyle(bud, unit) : undefined;
  // A bud owns the transform; anything else the caller transitions (a tint easing, a width) runs beside it.
  const transition = [style?.transition, placed?.transition].filter(Boolean).join(", ") || undefined;
  const base: CSSProperties = { borderRadius: corner, ...style, ...placed, transition };
  // `tint="transparent"` lays out content that rides with the glass in both passes without being glass itself.
  const clear = tint === "transparent";
  // A tint is painted inside the glass, crisp to the shape's edge, with the lens's top light and lower shade over it.
  const lens = `inset 0 ${len(1, unit)} 0 rgba(255,255,255,.14)`;
  const tinted: CSSProperties = tint && !clear
    ? { background: tint, boxShadow: [style?.boxShadow, lens].filter(Boolean).join(", ") }
    : { background: "transparent" };
  if (pass === "glass" && clear) {
    return (
      <div ref={measure} className={className} style={{ ...base, background: "transparent", boxShadow: "none", color: "transparent", visibility: "hidden" }}>
        {children}
      </div>
    );
  }
  if (pass === "glass") {
    // The outline alone, opaque so the filter reads it as alpha; the filter makes the glass. The content keeps its
    // space so the outline matches the content pass exactly. Painted the glass's own opaque colour rather than black:
    // the filter reads only alpha, so it changes nothing there, and if a browser ever draws this pass unfiltered it
    // shows as plain glass, never as black pills.
    return (
      <div ref={measure} className={className} style={{ ...base, background: glass.solid, boxShadow: "none", color: "transparent", visibility: "visible" }}>
        <span data-pv-skip style={{ visibility: "hidden", display: "contents" }}>{children}</span>
      </div>
    );
  }
  if (pass === "content") return <div ref={measure} className={className} style={{ ...base, ...tinted }}>{children}</div>;
  // On its own: the Clear glass recipe in CSS (app/globals.css, --pv-glass-bg and --pv-glass-ring): a white body
  // with a bright top edge, a hairline ring and one soft shadow. A tint keeps the ring and shadow.
  return (
    <div ref={measure} className={className} style={{
      ...base,
      background: tint ?? "var(--pv-glass-bg, #262627)",
      boxShadow: "var(--pv-glass-ring, 0 0 0 .5px rgba(0,0,0,.5))",
    }}>
      {children}
    </div>
  );
}

/** A shape's corner: points as given, a circle as 50%, and a "capsule" as the squircle, 42% of the shape's laid-out
 *  height (or width, if narrower), measured so it follows a shape that grows or morphs. Transforms do not change
 *  the layout size, so a bud shrinking home keeps its corner in proportion. */
function useSquircle(radius: number | "capsule" | "circle", unit: string): [string, React.RefObject<HTMLDivElement | null>] {
  const [corner, setCorner] = useState<string | null>(null);
  const node = useRef<HTMLDivElement | null>(null);
  const squircle = radius === "capsule";
  useEffect(() => {
    if (!squircle) return;
    const el = node.current;
    if (!el) return;
    const read = () => { const h = Math.min(el.offsetHeight, el.offsetWidth); if (h > 0) setCorner(`${+(h * 0.42).toFixed(2)}px`); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [squircle]);
  if (radius === "circle") return ["9999px", node];
  if (radius !== "capsule") return [len(radius, unit), node];
  return [corner ?? "9999px", node];
}

/** The transform and transition of a bubble in the bud cycle: out on the split spring, home on the bounceless one. */
export function budStyle({ out, rest = [0, 0], home }: Bud, unit: string): CSSProperties {
  const [x, y] = out ? rest : home;
  return {
    transform: `translate(${len(x, unit)}, ${len(y, unit)}) scale(${out ? 1 : liquid.homeScale})`,
    transition: tr("transform", out ? liquid.split : liquid.home),
  };
}

/** A bubble's own content: gone the moment it heads home, arriving just after it leaves. */
export function BudContent({ out, children, className }: { out: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={className} style={{
      display: "contents",
    }}>
      <span style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        opacity: out ? 1 : 0, filter: `blur(${out ? 0 : 6}px)`,
        transition: out ? "opacity 300ms ease-out 100ms, filter 300ms ease-out 100ms" : "opacity 140ms ease-out, filter 140ms ease-out",
      }}>
        {children}
      </span>
    </span>
  );
}

/**
 * Text that can't be cut into letters without breaking it, as `PieceMorphText.splits` decides: a right-to-left script,
 * a script whose letters join or reorder (Arabic, Hebrew, Devanagari, Thai and their neighbours), or a bidirectional
 * control character.
 */
const UNSPLITTABLE = /[֐-ࣿऀ-෿฀-࿿က-႟ក-៿꣠-ꣿיִ-﷿ﹰ-﻿‎‏‪-‮⁦-⁩\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;

/** A string's letters as people see them (grapheme clusters), so an emoji or an accented letter stays whole. */
let graphemes: Intl.Segmenter | null | undefined;
const letters = (s: string): string[] => {
  // One segmenter for every call: building one is costly, and MorphText cuts its text on every render.
  if (graphemes === undefined) graphemes = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  return graphemes ? Array.from(graphemes.segment(s), (x) => x.segment) : Array.from(s);
};

/**
 * A label that changes letter by letter, like `PieceMorphText`: letters both strings share hold still, the old ones
 * that change blur out where they stood while the new ones blur in a few milliseconds apart (app/globals.css,
 * `pv-lq-in` and `pv-lq-out`), so there is never a blank beat. Screen readers get the whole string.
 * As in Swift, the letters are laid out left to right whatever the page's direction, the order they read in, and text
 * that can't be cut into letters (`UNSPLITTABLE`) changes as one word instead.
 */
export const MorphText = memo(function MorphText({ text, className, style }: { text: string; className?: string; style?: CSSProperties }) {
  const [shown, setShown] = useState(text);
  const [leaving, setLeaving] = useState<string | null>(null);
  useEffect(() => {
    if (text === shown) return;
    setLeaving(shown);
    setShown(text);
    const t = setTimeout(() => setLeaving(null), 280);
    return () => clearTimeout(t);
  }, [text, shown]);
  if (UNSPLITTABLE.test(shown) || (leaving !== null && UNSPLITTABLE.test(leaving))) {
    // One word, keyed by its text so a new string blurs in while the old one blurs out where it stood, at the start edge.
    return (
      <span className={className} style={{ position: "relative", display: "inline-flex", whiteSpace: "pre", ...style }} aria-label={shown}>
        <span key={shown} aria-hidden className="pv-lq-in">{shown}</span>
        {leaving ? <span aria-hidden className="pv-lq-out pointer-events-none absolute top-0" style={{ insetInlineStart: 0, whiteSpace: "pre" }}>{leaving}</span> : null}
      </span>
    );
  }
  const now = letters(shown), before = leaving ? letters(leaving) : [];
  return (
    // Left to right whatever the page's direction: a flex row in a right-to-left page lays its letters out backwards.
    <span className={className} style={{ position: "relative", display: "inline-flex", whiteSpace: "pre", direction: "ltr", unicodeBidi: "isolate", ...style }} aria-label={shown}>
      {now.map((ch, i) => (
        // A letter both strings share keeps its element, so its arrival never plays again.
        <span key={`${i}${ch}`} aria-hidden className="pv-lq-in" style={{ animationDelay: `${i * 22}ms` }}>{ch}</span>
      ))}
      {leaving ? (
        <span aria-hidden className="pointer-events-none absolute left-0 top-0 inline-flex" style={{ whiteSpace: "pre" }}>
          {before.map((ch, i) => (
            <span key={`${leaving}-${i}`} className={now[i] === ch ? undefined : "pv-lq-out"} style={{ display: "inline-block", visibility: now[i] === ch ? "hidden" : undefined }}>{ch}</span>
          ))}
        </span>
      ) : null}
    </span>
  );
});
