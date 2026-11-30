/**
 * The advent door logos, the same hand-drawn strokes as the calendar app on the Duo (advent/duo/sketch.ts
 * in the Pro repo; keep the two in step). Board is 100 x 100, ink only.
 */

type Pt = [number, number]
type Prim =
  | { t: "line"; a: Pt; b: Pt }
  | { t: "box"; x: number; y: number; w: number; h: number }
  | { t: "circle"; cx: number; cy: number; r: number }
  | { t: "arc"; cx: number; cy: number; r: number; from: number; to: number }
  | { t: "dot"; cx: number; cy: number }

const L = (x1: number, y1: number, x2: number, y2: number): Prim => ({ t: "line", a: [x1, y1], b: [x2, y2] })
const B = (x: number, y: number, w: number, h: number): Prim => ({ t: "box", x, y, w, h })
const O = (cx: number, cy: number, r: number): Prim => ({ t: "circle", cx, cy, r })
const A = (cx: number, cy: number, r: number, from: number, to: number): Prim => ({ t: "arc", cx, cy, r, from, to })
const D = (cx: number, cy: number): Prim => ({ t: "dot", cx, cy })
/** An open polyline as separate strokes. */
const P = (...xy: number[]): Prim[] => {
  const out: Prim[] = []
  for (let i = 0; i + 3 < xy.length; i += 2) out.push(L(xy[i] ?? 0, xy[i + 1] ?? 0, xy[i + 2] ?? 0, xy[i + 3] ?? 0))
  return out
}
/** A watch: body, straps and crown; the screen is about 38..62 x 36..64. */
const WATCH: Prim[] = [B(32, 28, 36, 44), ...P(39, 28, 41, 14, 59, 14, 61, 28), ...P(39, 72, 41, 86, 59, 86, 61, 72), L(70, 44, 70, 54)]

const ICONS: Prim[][] = [
  // 1 Step Tray: a phone"s lower tray, three step dots and its button.
  [B(28, 12, 44, 76), B(32, 46, 36, 38), D(42, 54), D(50, 54), D(58, 54), L(38, 64, 62, 64), B(38, 72, 24, 8)],
  // 2 Camera: the body, its lens and the shutter.
  [B(16, 32, 68, 44), B(30, 24, 16, 8), O(50, 54, 14), O(50, 54, 6), D(74, 40)],
  // 3 Flip Countdown: two split-flap cards on their hinge.
  [B(16, 26, 32, 48), B(52, 26, 32, 48), L(16, 50, 48, 50), L(52, 50, 84, 50), A(32, 40, 6, 200, 380), L(26, 60, 38, 60), L(68, 34, 68, 66)],
  // 4 Tangle: four pins joined with nothing crossing.
  [L(28, 30, 66, 25), L(72, 29, 75, 64), L(71, 72, 33, 74), L(27, 69, 25, 35), L(29, 34, 71, 67), O(24, 30, 5), O(70, 24, 5), O(76, 69, 5), O(28, 74, 5)],
  // 5 Watch faces: a face with hands.
  [...WATCH, L(50, 50, 50, 41), L(50, 50, 57, 54), D(50, 37), D(50, 63), D(39, 50), D(61, 50)],
  // 6 Split Button: one pill parting in two, a pause glyph and a stop square.
  [B(12, 38, 40, 24), B(60, 38, 28, 24), L(52, 46, 60, 46), L(52, 54, 60, 54), L(28, 44, 28, 56), L(36, 44, 36, 56), B(69, 45, 10, 10)],
  // 7 Photo Editor: a photo with a hill and sun, and its crop corners.
  [B(24, 24, 52, 52), ...P(28, 68, 42, 50, 52, 62, 60, 54, 72, 68), O(62, 38, 5), ...P(14, 26, 14, 14, 26, 14), ...P(74, 86, 86, 86, 86, 74)],
  // 8 Pull to Search: a list pulled down, a drop at its edge and the glass.
  [B(22, 38, 56, 48), L(30, 52, 70, 52), L(30, 64, 64, 64), L(30, 76, 58, 76), O(50, 22, 8), L(56, 28, 62, 34), A(50, 38, 6, 180, 360)],
  // 9 Video Editor: the player and its timeline of clips under a playhead.
  [B(18, 18, 64, 38), ...P(44, 28, 58, 37, 44, 46, 44, 28), B(14, 66, 30, 12), B(46, 66, 40, 12), L(56, 60, 56, 84)],
  // 10 Mention Field: a field with an @ and a name token.
  [B(12, 36, 76, 28), O(27, 50, 4), A(27, 50, 9, 10, 330), B(42, 43, 38, 14)],
  // 11 Gift Card: a card coming out of an envelope.
  [B(28, 20, 44, 30), L(36, 30, 52, 30), B(18, 42, 64, 38), ...P(18, 42, 50, 64, 82, 42)],
  // 12 Add-on deal: a swinging tag with a percent.
  [...P(34, 36, 50, 22, 66, 36, 66, 82, 34, 82, 34, 36), O(50, 34, 3), L(50, 22, 50, 10), O(44, 52, 3.5), O(56, 68, 3.5), L(59, 48, 41, 72)],
  // 13 Airmail: an envelope with its stamp, address and par avion stripe.
  [B(14, 26, 72, 48), B(66, 32, 14, 16), L(26, 46, 52, 46), L(26, 55, 46, 55), L(20, 74, 26, 68), L(32, 74, 38, 68), L(44, 74, 50, 68), L(56, 74, 62, 68), L(68, 74, 74, 68)],
  // 14 App Icon Picker: four icons, one picked.
  [B(22, 22, 24, 24), B(54, 22, 24, 24), B(22, 54, 24, 24), B(54, 54, 24, 24), ...P(60, 66, 64, 71, 72, 61)],
  // 15 Reschedule Drag: a day"s hours with an event lifted to a new slot.
  [L(26, 16, 26, 84), L(22, 30, 30, 30), L(22, 50, 30, 50), L(22, 70, 30, 70), B(36, 20, 40, 16), B(42, 58, 40, 16), L(58, 40, 58, 52), ...P(53, 47, 58, 53, 63, 47)],
  // 16 Dye: a drop falling on cloth, its colour spreading in rings.
  [B(18, 34, 64, 50), O(50, 62, 7), A(50, 62, 16, 200, 340), A(50, 62, 16, 20, 160), L(50, 10, 44.5, 22), L(50, 10, 55.5, 22), A(50, 24, 6, -15, 195)],
  // 17 Rime and Polar: two style swatches, one with a curtain of light.
  [B(14, 22, 32, 56), B(54, 22, 32, 56), L(20, 36, 40, 36), L(20, 46, 34, 46), ...P(58, 60, 64, 40, 70, 58, 76, 38, 82, 56), D(30, 66)],
  // 18 Face ID Button: the scan frame closing into a check.
  [...P(22, 36, 22, 22, 36, 22), ...P(64, 22, 78, 22, 78, 36), ...P(22, 64, 22, 78, 36, 78), ...P(64, 78, 78, 78, 78, 64), ...P(38, 50, 46, 58, 62, 42)],
  // 19 Widgets: a small, a medium and a large widget.
  [B(16, 20, 30, 30), B(52, 20, 32, 30), B(16, 56, 68, 26), L(24, 70, 56, 70), O(31, 35, 7), L(58, 30, 76, 30)],
  // 20 Undo Pill: a row struck out and the pill that brings it back.
  [B(16, 18, 68, 14), B(16, 38, 68, 14), L(22, 45, 70, 45), B(24, 62, 52, 20), A(40, 72, 6, -180, 90), L(34, 72, 31, 67), L(34, 72, 38, 68), L(52, 72, 68, 72)],
  // 21 Wishlist: a heart in its glow.
  [A(41, 44, 10, 150, 360), A(59, 44, 10, 180, 390), L(32, 49, 50, 68), L(68, 49, 50, 68), A(50, 50, 32, 200, 340), A(50, 50, 32, 20, 160)],
  // 22 Giftlist: a clipboard with ticks.
  [B(26, 18, 48, 66), B(41, 13, 18, 9), ...P(33, 36, 36, 39, 41, 32), L(46, 36, 66, 36), ...P(33, 52, 36, 55, 41, 48), L(46, 52, 66, 52), B(33, 64, 7, 7), L(46, 68, 62, 68)],
  // 23 Live Activities: the island grown into an activity, and its lock screen card.
  [B(24, 18, 52, 16), O(33, 26, 3.5), L(42, 26, 66, 26), B(18, 48, 64, 30), L(26, 58, 50, 58), L(26, 68, 74, 68), D(54, 68)],
  // 24 Christmas deal: the clock on the three days.
  [O(50, 54, 25), L(50, 54, 50, 39), L(50, 54, 61, 60), D(50, 34), D(70, 54), D(50, 74), D(30, 54), L(40, 25, 34, 20), L(60, 25, 66, 20)],
  // 25 Daily Doors: a door swung wide open, a star inside.
  [
    B(30, 14, 44, 72), L(10, 86, 90, 86),
    ...P(30, 14, 14, 22, 14, 80, 30, 86), D(20, 52),
    ...P(51.0, 35.0, 53.9, 43.0, 62.4, 43.3, 55.8, 48.5, 58.1, 56.7, 51.0, 52.0, 43.9, 56.7, 46.2, 48.5, 39.6, 43.3, 48.1, 43.0, 51.0, 35.0)
  ]
]

/** Small deterministic PRNG, so a door"s strokes wobble the same way on every render. */
function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 10000) / 10000
  }
}

/** A hand-drawn segment: a gentle curve through a jittered midpoint, slightly overshooting its ends. */
function roughLine(a: Pt, b: Pt, r: () => number): string {
  const j = (n: number) => n + (r() - 0.5) * 1.6
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  const over = Math.min(1.4, len * 0.04)
  const ux = dx / len
  const uy = dy / len
  const s: Pt = [j(a[0] - ux * over * r()), j(a[1] - uy * over * r())]
  const e: Pt = [j(b[0] + ux * over * r()), j(b[1] + uy * over * r())]
  const bow = (r() - 0.5) * Math.min(3.2, len * 0.06)
  const mx = (s[0] + e[0]) / 2 - uy * bow
  const my = (s[1] + e[1]) / 2 + ux * bow
  return `M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`
}

/** A hand-drawn circle or arc: points around the radius with a small wander, not quite closing. */
function roughArc(cx: number, cy: number, radius: number, from: number, to: number, r: () => number): string {
  const steps = Math.max(10, Math.round((to - from) / 18))
  const pts: string[] = []
  const drift = (r() - 0.5) * 0.12
  for (let i = 0; i <= steps; i++) {
    const t = (from + ((to - from) * i) / steps) * (Math.PI / 180)
    const rad = radius * (1 + drift * (i / steps)) + (r() - 0.5) * 0.9
    pts.push(`${(cx + Math.cos(t) * rad).toFixed(1)} ${(cy + Math.sin(t) * rad).toFixed(1)}`)
  }
  return `M${pts[0]} L${pts.slice(1).join(" L")}`
}

export type Stroke = { d: string; dot?: boolean }

/** Day `n`"s strokes (1-25). Same seed, same drawing, every load. */
export function strokes(n: number): Stroke[] {
  const prims = ICONS[(n - 1) % ICONS.length] ?? []
  const r = rng(n * 7919 + 25)
  return prims.flatMap((p): Stroke[] => {
    if (p.t === "line") return [{ d: roughLine(p.a, p.b, r) }]
    if (p.t === "dot") return [{ d: roughArc(p.cx, p.cy, 1.1, 0, 360, r), dot: true }]
    if (p.t === "circle") return [{ d: roughArc(p.cx, p.cy, p.r, -90 + r() * 30, 285 + r() * 20, r) }]
    if (p.t === "arc") return [{ d: roughArc(p.cx, p.cy, p.r, p.from, p.to, r) }]
    const { x, y, w, h } = p
    return [
      roughLine([x, y], [x + w, y], r),
      roughLine([x + w, y], [x + w, y + h], r),
      roughLine([x + w, y + h], [x, y + h], r),
      roughLine([x, y + h], [x, y], r)
    ].map((d) => ({ d }))
  })
}

/** Short labels under the icons, as in the app's grid. */
export const SHORT = [
  "Step Tray", "Camera", "Flip", "Tangle", "Watch", "Split", "Photos", "Search", "Video", "Mention",
  "Gift card", "Add-on", "Airmail", "Icons", "Move", "Dye", "Styles", "Face ID", "Widgets", "Undo",
  "Wishlist", "Giftlist", "Live", "Christmas", "Doors",
];
