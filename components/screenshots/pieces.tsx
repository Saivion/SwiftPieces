"use client";
// A shot's pieces, picked up straight off the canvas: the device, the words, each overlay and each
// pop-out can be dragged where it should sit, pulled by a corner to size it and turned by the handle
// above it. The numbers that change are the shot's own, so the side panel's sliders follow.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { canRotate, dragged, nudged, sides, without, type Drag, type Gesture, type Guides } from "@/lib/screenshots/direct";
import { badgeOf, type Shot } from "@/lib/screenshots/model";
import type { Hit } from "@/lib/screenshots/render";
import { cn } from "@/lib/cn";

/** Whether a point (canvas pixels) is on a piece, with a little slack for small ones. */
function inside(hit: Hit, x: number, y: number, slack: number) {
  const r = (-hit.rotate * Math.PI) / 180;
  const dx = x - hit.cx;
  const dy = y - hit.cy;
  const lx = dx * Math.cos(r) - dy * Math.sin(r);
  const ly = dx * Math.sin(r) + dy * Math.cos(r);
  return Math.abs(lx) <= hit.w / 2 + slack && Math.abs(ly) <= hit.h / 2 + slack;
}

/** What sits on top: overlays, then pop-outs, then the words, then the device. */
const rank = (key: string) => (key.startsWith("overlay:") ? 3 : key.startsWith("pop:") ? 2 : key === "text" ? 1 : 0);

function pieceAt(hits: Hit[], x: number, y: number, slack: number, picked: string | null): Hit | null {
  const on = hits.map((h, i) => ({ h, i })).filter(({ h }) => h.key !== "screen" && inside(h, x, y, slack)).sort((a, b) => rank(b.h.key) - rank(a.h.key) || b.i - a.i).map(({ h }) => h);
  if (!on.length) return null;
  // The piece already in hand keeps the pointer where it and another large piece overlap.
  const held = on.find((h) => h.key === picked);
  return held && rank(on[0].key) < 2 ? held : on[0];
}

const NAMES: Record<string, string> = { device: "Device", text: "Words" };
const nameOf = (key: string, shot: Shot) => {
  if (NAMES[key]) return NAMES[key];
  if (key.startsWith("pop:")) return "Pop-out";
  const o = shot.overlays?.find((x) => `overlay:${x.id}` === key);
  return (o && badgeOf(o)?.name) ?? (o?.kind ?? "Piece").replace(/^./, (c) => c.toUpperCase());
};

const CURSOR: Record<Gesture, string> = { move: "move", scale: "nwse-resize", rotate: "grab", west: "ew-resize", east: "ew-resize", north: "ns-resize", south: "ns-resize" };
const BLUE = "#2f7bff";
let gestures = 0;

export function Pieces({ shot, hits, k, width, height, picked, onPick, onChange, held }: {
  shot: Shot;
  /** Where the shot's pieces were last drawn, in canvas pixels, and how many of those make a CSS pixel. */
  hits: Hit[]; k: number;
  width: number; height: number;
  picked: string | null;
  onPick: (key: string | null) => void;
  /** The shot after a gesture, and a key that folds one gesture into one undo step. */
  onChange: (next: Shot, key: string) => void;
  /** True while a piece is in hand: the shot itself must not start a reorder drag. */
  held: RefObject<boolean>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<(Drag & { id: string; moved: boolean }) | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [guides, setGuides] = useState<Guides | null>(null);
  const [busy, setBusy] = useState<Gesture | null>(null);
  const w = width * k;
  const h = height * k;
  const at = (e: { clientX: number; clientY: number }) => {
    const r = root.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  };
  const live = hits.find((x) => x.key === picked) ?? null;

  // Arrow keys nudge the piece in hand; Delete removes an overlay or a pop-out; Escape lets go.
  const state = useRef({ shot, hits, live, w, h });
  state.current = { shot, hits, live, w, h };
  useEffect(() => {
    if (!picked) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const s = state.current;
      if (!s.live) return;
      const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (arrow) {
        e.preventDefault();
        const by = e.shiftKey ? 10 : 1;
        onChange(nudged(s.shot, s.live, s.hits, s.w, s.h, arrow[0] * by, arrow[1] * by), `drag:nudge:${picked}`);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        const next = without(s.shot, picked);
        if (!next) return;
        e.preventDefault();
        onChange(next, `drag:remove:${++gestures}`);
        onPick(null);
      } else if (e.key === "Escape") onPick(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picked, onChange, onPick]);

  const begin = (e: ReactPointerEvent, hit: Hit, gesture: Gesture) => {
    const p = at(e);
    drag.current = { shot, hit, hits, gesture, w, h, x: p.x, y: p.y, id: `drag:${++gestures}`, moved: false };
    held.current = true;
    setBusy(gesture);
    root.current?.setPointerCapture(e.pointerId);
  };

  const onDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    const handle = (e.target as HTMLElement).closest<HTMLElement>("[data-gesture]")?.dataset.gesture as Gesture | undefined;
    if (handle && live) return begin(e, live, handle);
    const p = at(e);
    const hit = pieceAt(hits, p.x, p.y, 4 * k, picked);
    onPick(hit?.key ?? null);
    if (hit) begin(e, hit, "move");
  };
  const onMove = (e: ReactPointerEvent) => {
    const p = at(e);
    const g = drag.current;
    if (!g) return setHover(pieceAt(hits, p.x, p.y, 4 * k, picked)?.key ?? null);
    // A click that wobbles a pixel or two is still a click.
    if (!g.moved && Math.hypot(p.x - g.x, p.y - g.y) < 3 * k) return;
    g.moved = true;
    const out = dragged(g, p.x, p.y, e.shiftKey, !e.altKey);
    setGuides(out.guides ?? null);
    onChange(out.shot, g.id);
  };
  const end = (e: ReactPointerEvent) => {
    if (!drag.current) return;
    drag.current = null;
    held.current = false;
    setBusy(null);
    setGuides(null);
    if (root.current?.hasPointerCapture(e.pointerId)) root.current.releasePointerCapture(e.pointerId);
  };

  const box = (hit: Hit) => ({ left: hit.cx / k, top: hit.cy / k, width: hit.w / k, height: hit.h / k, transform: `translate(-50%, -50%) rotate(${hit.rotate}deg)` });
  const over = !busy && hover && hover !== picked ? hits.find((x) => x.key === hover) : null;
  const dot = "pointer-events-auto absolute size-[11px] rounded-full bg-[#fff] shadow-[0_0_0_1.5px_var(--pc),0_1px_3px_rgb(0_0_0/0.35)]";

  return (
    <div
      ref={root}
      className="absolute inset-0 touch-pan-x select-none"
      style={{ cursor: busy ? (busy === "rotate" ? "grabbing" : CURSOR[busy]) : hover ? "move" : undefined, ["--pc" as string]: BLUE }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => !drag.current && setHover(null)}
    >
      {guides?.x !== undefined ? <span aria-hidden data-guide="x" className="pointer-events-none absolute inset-y-0 w-px bg-[#ff3ea5]" style={{ left: guides.x * width }} /> : null}
      {guides?.y !== undefined ? <span aria-hidden data-guide="y" className="pointer-events-none absolute inset-x-0 h-px bg-[#ff3ea5]" style={{ top: guides.y * height }} /> : null}
      {over ? <span aria-hidden className="pointer-events-none absolute rounded-[3px] outline outline-1 outline-[var(--pc)]/70" style={box(over)} /> : null}
      {live ? (
        <span className="pointer-events-none absolute rounded-[3px] outline outline-[1.5px] outline-[var(--pc)]" style={box(live)} data-piece={live.key}>
          {!busy ? <span className="absolute -top-[22px] left-0 rounded-[6px] bg-[var(--pc)] px-1.5 py-px text-[10.5px] leading-[15px] font-semibold whitespace-nowrap text-white">{nameOf(live.key, shot)}</span> : null}
          {([["-left-[6px] -top-[6px]", "nwse-resize"], ["-right-[6px] -top-[6px]", "nesw-resize"], ["-left-[6px] -bottom-[6px]", "nesw-resize"], ["-right-[6px] -bottom-[6px]", "nwse-resize"]] as const).map(([pos, cursor]) => (
            <span key={pos} data-gesture="scale" className={cn(dot, pos)} style={{ cursor }} />
          ))}
          {sides(live.key).map((side) => (
            <span
              key={side}
              data-gesture={side}
              className={cn(dot, side === "west" || side === "east" ? "top-1/2 h-[18px] w-[7px] -translate-y-1/2" : "left-1/2 h-[7px] w-[18px] -translate-x-1/2", side === "west" ? "-left-[4px]" : side === "east" ? "-right-[4px]" : side === "north" ? "-top-[4px]" : "-bottom-[4px]")}
              style={{ cursor: CURSOR[side] }}
            />
          ))}
          {canRotate(live.key) ? (
            <>
              <span aria-hidden className="absolute -top-[20px] left-1/2 h-[20px] w-px -translate-x-1/2 bg-[var(--pc)]" />
              <span data-gesture="rotate" className={cn(dot, "-top-[30px] left-1/2 -translate-x-1/2")} style={{ cursor: busy === "rotate" ? "grabbing" : "grab" }} />
            </>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
