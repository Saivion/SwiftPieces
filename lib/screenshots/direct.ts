// Moving a shot's pieces by hand on the canvas: what a drag, a corner pull or a turn of the handle
// does to the shot's own numbers. Pure, so the canvas, the side panel's sliders and an export all
// read one placement. Everything here works in the canvas's own pixels (render.ts' `Hit`s).
import { DEFAULT_POP, DEFAULT_TEXT, NO_PLACE, type Shot } from "./model";
import type { Hit } from "./render";

export type Gesture =
  | "move"
  /** A corner: the piece grows or shrinks round its centre. */
  | "scale"
  | "rotate"
  /** A side of the words: how wide they run. */
  | "west" | "east"
  /** The top or foot of a pop-out: how much of the screen it lifts. */
  | "north" | "south";

/** What a piece can do besides move. */
export const canRotate = (key: string) => key === "device" || key.startsWith("overlay:");
export const sides = (key: string): Gesture[] => (key === "text" ? ["west", "east"] : key.startsWith("pop:") ? ["north", "south"] : []);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, places = 4) => Number(v.toFixed(places));

/** A drag on screen, in the units of the space a piece moves in. */
function local(hit: Hit, dx: number, dy: number): [number, number] {
  const [a, b, c, d] = hit.m;
  const det = a * d - b * c || 1;
  return [(d * dx - c * dy) / det, (-b * dx + a * dy) / det];
}

/**
 * The same shot as a "Placed by hand" one, with the words and the device exactly where its layout
 * had drawn them: a layout fixes the words, so moving them by hand starts here.
 */
export function freeShot(shot: Shot, hits: Hit[], w: number, h: number): Shot {
  if (shot.layout === "free") return shot;
  const words = hits.find((x) => x.key === "text");
  const device = hits.find((x) => x.key === "device");
  return {
    ...shot,
    layout: "free",
    text: words?.text ? { ...words.text, x: round(words.text.x), y: round(words.text.y), w: round(words.text.w) } : DEFAULT_TEXT,
    bare: device ? undefined : true,
    // A panorama's second half showed the shot before it: it still does.
    prev: shot.layout === "pan-left" ? true : shot.prev,
    place: device ? { x: round(device.cx / w - 0.5), y: round(device.cy / h - 0.5), scale: round(device.w / (0.8 * w)), rotate: Math.round(device.rotate) } : shot.place,
  };
}

export type Drag = {
  /** The shot, the piece and every piece's place as the gesture began. */
  shot: Shot; hit: Hit; hits: Hit[];
  gesture: Gesture;
  /** The shot's size and where the pointer went down, in canvas pixels. */
  w: number; h: number; x: number; y: number;
};

/** Lines a centre snaps to, as fractions across the shot. */
const SNAP_X = [0.5];

/**
 * The shot after a gesture has travelled to (x, y). `fine` (Shift) holds a turn to steps of 15°;
 * `snap` holds a centre to the shot's middle when it comes close.
 * `guide`: the line the piece snapped to, for the canvas to show.
 */
export function dragged(g: Drag, x: number, y: number, fine = false, snap = true): { shot: Shot; guide?: number } {
  const { hit, w, h } = g;
  const key = hit.key;
  const dx = x - g.x;
  const dy = y - g.y;
  // Growth: how far the pointer now is from the piece's centre, against where it started.
  const grow = Math.hypot(x - hit.cx, y - hit.cy) / Math.max(4, Math.hypot(g.x - hit.cx, g.y - hit.cy));
  const turn = ((Math.atan2(y - hit.cy, x - hit.cx) - Math.atan2(g.y - hit.cy, g.x - hit.cx)) * 180) / Math.PI;
  const turned = (from: number) => {
    let v = from + turn;
    v = ((((v + 180) % 360) + 360) % 360) - 180;
    if (fine) return Math.round(v / 15) * 15;
    const near = Math.round(v / 45) * 45;
    return Math.abs(v - near) < 3 ? near : Math.round(v);
  };
  let guide: number | undefined;
  /** A centre's place across the shot, held to the middle when it comes close. */
  const snapX = (fx: number) => {
    const to = snap ? SNAP_X.find((s) => Math.abs(s - fx) < 0.012) : undefined;
    if (to !== undefined) guide = to;
    return to ?? fx;
  };

  if (key === "device") {
    const place = { ...NO_PLACE, ...g.shot.place };
    if (g.gesture === "scale") return { shot: { ...g.shot, place: { ...place, scale: round(clamp(place.scale * grow, 0.3, 2.6), 3) } } };
    if (g.gesture === "rotate") return { shot: { ...g.shot, place: { ...place, rotate: turned(place.rotate) } } };
    const [lx, ly] = local(hit, dx, dy);
    // The device's centre is its layout's own place plus this offset: snap the centre, keep the rest.
    const centre = snapX((hit.cx + dx) / w);
    const nx = guide !== undefined ? place.x + lx / w + (centre - (hit.cx + dx) / w) : place.x + lx / w;
    return { shot: { ...g.shot, place: { ...place, x: round(clamp(nx, -1.2, 1.2)), y: round(clamp(place.y + ly / h, -1.2, 1.2)) } }, guide };
  }

  if (key === "text") {
    const base = freeShot(g.shot, g.hits, w, h);
    const text = { ...DEFAULT_TEXT, ...base.text };
    if (g.gesture === "scale") {
      const k = clamp(grow, 14 / text.size, 90 / text.size);
      return { shot: { ...base, text: { ...text, size: round(text.size * k, 1), sub: round(clamp(text.sub * k, 8, 50), 1) } } };
    }
    if (g.gesture === "west" || g.gesture === "east") {
      const out = ((g.gesture === "east" ? dx : -dx) / w) * (text.align === "center" ? 2 : 1);
      const nw = clamp(text.w + out, 0.3, 1);
      // Pulling the side the words line up on moves that edge with it.
      const anchored = (text.align === "left" && g.gesture === "west") || (text.align === "right" && g.gesture === "east");
      const shift = anchored ? (g.gesture === "west" ? -(nw - text.w) : nw - text.w) : 0;
      return { shot: { ...base, text: { ...text, w: round(nw), x: round(clamp(text.x + shift, 0, 1)) } } };
    }
    // The words line up on `x`: their centre is half their width off it unless they are centred.
    const off = text.align === "center" ? 0 : text.align === "left" ? text.w / 2 : -text.w / 2;
    const centre = snapX(text.x + dx / w + off);
    return { shot: { ...base, text: { ...text, x: round(clamp(centre - off, 0, 1)), y: round(clamp(text.y + dy / h, 0, 0.95)) } }, guide };
  }

  if (key.startsWith("overlay:")) {
    const id = key.slice(8);
    const patch = (fn: (o: NonNullable<Shot["overlays"]>[number]) => NonNullable<Shot["overlays"]>[number]) => ({ ...g.shot, overlays: g.shot.overlays?.map((o) => (o.id === id ? fn(o) : o)) });
    if (g.gesture === "scale") return { shot: patch((o) => ({ ...o, scale: round(clamp(o.scale * grow, 0.3, 4), 3) })) };
    if (g.gesture === "rotate") return { shot: patch((o) => ({ ...o, rotate: turned(o.rotate) })) };
    return { shot: patch((o) => ({ ...o, x: round(clamp(snapX(o.x + dx / w), -0.1, 1.1)), y: round(clamp(o.y + dy / h, -0.1, 1.1)) })), guide };
  }

  if (key.startsWith("pop:")) {
    const at = Number(key.slice(4));
    const screen = hit.screen ?? { w, h };
    const [lx, ly] = local(hit, dx, dy);
    const patch = (fn: (p: NonNullable<Shot["pops"]>[number]) => NonNullable<Shot["pops"]>[number]) => ({ ...g.shot, pops: g.shot.pops?.map((p, i) => (i === at ? fn({ ...DEFAULT_POP, ...p }) : p)) });
    if (g.gesture === "scale") return { shot: patch((p) => ({ ...p, scale: round(clamp(p.scale * grow, 0.6, 2.2), 3) })) };
    if (g.gesture === "north" || g.gesture === "south") {
      // The card shows its band larger than life (by the pop's scale), and grows from its middle.
      return { shot: patch((p) => ({ ...p, size: round(clamp(p.size + (2 * (g.gesture === "south" ? ly : -ly)) / (p.scale * screen.h), 0.04, 0.7), 3) })) };
    }
    return { shot: patch((p) => ({ ...p, at: round(clamp(p.at + ly / screen.h, 0.03, 0.97), 3), side: round(clamp(p.side + lx / (screen.w * 0.16), -2.5, 2.5), 3) })) };
  }
  return { shot: g.shot };
}

/** A nudge from the arrow keys: one step is a five-hundredth of the shot. */
export function nudged(shot: Shot, hit: Hit, hits: Hit[], w: number, h: number, dx: number, dy: number): Shot {
  const step = 0.002;
  return dragged({ shot, hit, hits, gesture: "move", w, h, x: 0, y: 0 }, dx * step * w, dy * step * h, false, false).shot;
}

/** The shot without a piece: an overlay or a pop-out can be deleted, the device hidden. */
export function without(shot: Shot, key: string): Shot | null {
  if (key.startsWith("overlay:")) return { ...shot, overlays: shot.overlays?.filter((o) => o.id !== key.slice(8)) };
  if (key.startsWith("pop:")) return { ...shot, pops: shot.pops?.filter((_, i) => i !== Number(key.slice(4))) };
  return null;
}
