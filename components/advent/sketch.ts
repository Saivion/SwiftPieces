// SwiftPieces Advent door logos, drawn in code like the swiftpieces.com changelog sketches: a few
// primitives per drop, roughened with a seeded wobble so each stroke looks drawn by hand, inked
// in stroke by stroke when a door opens. Ink only, no colour. Board is 100 x 100.

type Pt = [number, number];
type Prim =
  | { t: "line"; a: Pt; b: Pt }
  | { t: "box"; x: number; y: number; w: number; h: number }
  | { t: "circle"; cx: number; cy: number; r: number }
  | { t: "arc"; cx: number; cy: number; r: number; from: number; to: number }
  | { t: "dot"; cx: number; cy: number };

const L = (x1: number, y1: number, x2: number, y2: number): Prim => ({
  t: "line",
  a: [x1, y1],
  b: [x2, y2],
});
const B = (x: number, y: number, w: number, h: number): Prim => ({
  t: "box",
  x,
  y,
  w,
  h,
});
const O = (cx: number, cy: number, r: number): Prim => ({
  t: "circle",
  cx,
  cy,
  r,
});
const A = (
  cx: number,
  cy: number,
  r: number,
  from: number,
  to: number,
): Prim => ({ t: "arc", cx, cy, r, from, to });
const D = (cx: number, cy: number): Prim => ({ t: "dot", cx, cy });
/** An open polyline as separate strokes. */
const P = (...xy: number[]): Prim[] => {
  const out: Prim[] = [];
  for (let i = 0; i + 3 < xy.length; i += 2)
    out.push(L(xy[i] ?? 0, xy[i + 1] ?? 0, xy[i + 2] ?? 0, xy[i + 3] ?? 0));
  return out;
};
/** A watch: body, straps and crown; the screen is about 38..62 x 36..64. */
const WATCH: Prim[] = [
  B(32, 28, 36, 44),
  ...P(39, 28, 41, 14, 59, 14, 61, 28),
  ...P(39, 72, 41, 86, 59, 86, 61, 72),
  L(70, 44, 70, 54),
];

const ICONS: Prim[][] = [
  // 1 Gift Reveal: a box with its lid and a bow.
  [
    B(26, 46, 48, 34),
    B(22, 34, 56, 12),
    L(50, 34, 50, 80),
    O(42, 27, 7),
    O(58, 27, 7),
  ],
  // 2 Year in Review: a story card, its progress bars and a burst.
  [
    B(30, 16, 40, 68),
    L(36, 25, 46, 25),
    L(50, 25, 60, 25),
    O(50, 50, 11),
    L(50, 34, 50, 38),
    L(50, 62, 50, 66),
    L(34, 50, 38, 50),
    L(62, 50, 66, 50),
    L(38, 74, 62, 74),
  ],
  // 3 Flip Countdown: two split-flap cards on their hinge.
  [
    B(16, 26, 32, 48),
    B(52, 26, 32, 48),
    L(16, 50, 48, 50),
    L(52, 50, 84, 50),
    A(32, 40, 6, 200, 380),
    L(26, 60, 38, 60),
    L(68, 34, 68, 66),
  ],
  // 4 Winter skins: three swatches fanned.
  [
    B(20, 28, 20, 50),
    B(40, 22, 20, 50),
    B(60, 28, 20, 50),
    D(30, 68),
    D(50, 62),
    D(70, 68),
  ],
  // 5 Watch faces: a face with hands.
  [
    ...WATCH,
    L(50, 50, 50, 41),
    L(50, 50, 57, 54),
    D(50, 37),
    D(50, 63),
    D(39, 50),
    D(61, 50),
  ],
  // 6 Confetti: a popper and its pieces in the air.
  [
    ...P(18, 84, 30, 56, 46, 72, 18, 84),
    L(40, 40, 46, 34),
    L(56, 50, 64, 46),
    L(60, 22, 66, 28),
    L(76, 36, 82, 30),
    O(52, 30, 3),
    O(74, 58, 3),
    D(36, 24),
    D(84, 50),
    D(66, 70),
  ],
  // 7 Seasonal Offer: a paywall with its badge and the struck price.
  [
    B(30, 12, 40, 76),
    O(60, 22, 6),
    L(36, 42, 62, 42),
    L(36, 52, 52, 52),
    L(34, 55, 55, 49),
    B(36, 66, 28, 10),
  ],
  // 8 Scratch to Reveal: a card scratched open.
  [
    B(16, 30, 68, 40),
    ...P(26, 58, 34, 44, 42, 58, 50, 44, 58, 58, 66, 44, 74, 58),
    D(30, 38),
    D(70, 38),
  ],
  // 9 Daily Rewards: a week of days, one ticked.
  [
    B(18, 24, 64, 56),
    L(18, 38, 82, 38),
    D(30, 50),
    D(42, 50),
    D(54, 50),
    D(66, 50),
    D(30, 66),
    D(42, 66),
    ...P(58, 66, 62, 70, 70, 60),
    L(34, 18, 34, 28),
    L(66, 18, 66, 28),
  ],
  // 10 Handwritten Text: a written line and the pen.
  [
    ...P(12, 62, 20, 46, 26, 64, 34, 46, 40, 64, 50, 46, 56, 64),
    L(64, 72, 84, 34),
    L(60, 80, 64, 72),
    L(84, 34, 88, 38),
  ],
  // 11 Gift Cards: a card coming out of an envelope.
  [
    B(28, 20, 44, 30),
    L(36, 30, 52, 30),
    B(18, 42, 64, 38),
    ...P(18, 42, 50, 64, 82, 42),
  ],
  // 12 Halfway deal: a swinging tag with a percent.
  [
    ...P(34, 36, 50, 22, 66, 36, 66, 82, 34, 82, 34, 36),
    O(50, 34, 3),
    L(50, 22, 50, 10),
    O(44, 52, 3.5),
    O(56, 68, 3.5),
    L(59, 48, 41, 72),
  ],
  // 13 Seasonal Update skill: a prompt with a spark.
  [
    B(14, 28, 64, 46),
    ...P(24, 42, 32, 50, 24, 58),
    L(38, 58, 54, 58),
    L(78, 10, 78, 28),
    L(69, 19, 87, 19),
  ],
  // 14 App Icon Picker: four icons, one picked.
  [
    B(22, 22, 24, 24),
    B(54, 22, 24, 24),
    B(22, 54, 24, 24),
    B(54, 54, 24, 24),
    ...P(60, 66, 64, 71, 72, 61),
  ],
  // 15 Dissolve: a shape blowing away as dust.
  [
    L(18, 30, 48, 30),
    L(18, 30, 18, 70),
    L(18, 70, 48, 70),
    D(54, 32),
    D(60, 44),
    D(56, 58),
    D(64, 68),
    D(70, 36),
    D(74, 54),
    D(82, 44),
    D(80, 64),
    D(88, 52),
  ],
  // 16 Wordly winter: four tiles spelling SNOW.
  [
    B(20, 20, 28, 28),
    B(52, 20, 28, 28),
    B(20, 52, 28, 28),
    B(52, 52, 28, 28),
    A(34, 29.5, 5, 0, 270),
    A(34, 38.5, 5, 180, 450),
    ...P(60, 40, 60, 28, 72, 40, 72, 28),
    O(34, 66, 7),
    ...P(57, 60, 61, 73, 66, 64, 71, 73, 75, 60),
  ],
  // 17 Frost style: a snow crystal.
  [
    L(50, 16, 50, 84),
    L(21, 33, 79, 67),
    L(21, 67, 79, 33),
    L(50, 26, 44, 20),
    L(50, 26, 56, 20),
    L(50, 74, 44, 80),
    L(50, 74, 56, 80),
    L(29, 38, 27, 30),
    L(29, 38, 21, 41),
    L(71, 62, 73, 70),
    L(71, 62, 79, 59),
    L(29, 62, 21, 59),
    L(29, 62, 27, 70),
    L(71, 38, 79, 41),
    L(71, 38, 73, 30),
  ],
  // 18 Unlock Door: a door swung open in its frame.
  [
    B(32, 14, 40, 72),
    ...P(32, 14, 54, 22, 54, 78, 32, 86),
    D(49, 52),
    L(72, 86, 84, 86),
  ],
  // 19 Widgets: a small, a medium and a large widget.
  [
    B(16, 20, 30, 30),
    B(52, 20, 32, 30),
    B(16, 56, 68, 26),
    L(24, 70, 56, 70),
    O(31, 35, 7),
    L(58, 30, 76, 30),
  ],
  // 20 Aura style: a control with its glow drawn around it.
  [
    O(50, 50, 17),
    L(50, 50, 50, 37),
    A(50, 50, 27, 200, 340),
    A(50, 50, 35, 215, 325),
    A(50, 50, 27, 20, 160),
  ],
  // 21 Wishlist: a heart in its glow.
  [
    A(41, 44, 10, 150, 360),
    A(59, 44, 10, 180, 390),
    L(32, 49, 50, 68),
    L(68, 49, 50, 68),
    A(50, 50, 32, 200, 340),
    A(50, 50, 32, 20, 160),
  ],
  // 22 Giftlist: a clipboard with ticks.
  [
    B(26, 18, 48, 66),
    B(41, 13, 18, 9),
    ...P(33, 36, 36, 39, 41, 32),
    L(46, 36, 66, 36),
    ...P(33, 52, 36, 55, 41, 48),
    L(46, 52, 66, 52),
    B(33, 64, 7, 7),
    L(46, 68, 62, 68),
  ],
  // 23 Live Activities: the island grown into an activity, and its lock screen card.
  [
    B(24, 18, 52, 16),
    O(33, 26, 3.5),
    L(42, 26, 66, 26),
    B(18, 48, 64, 30),
    L(26, 58, 50, 58),
    L(26, 68, 74, 68),
    D(54, 68),
  ],
  // 24 Eve deal: the clock on the last 24 hours.
  [
    O(50, 54, 25),
    L(50, 54, 50, 39),
    L(50, 54, 61, 60),
    D(50, 34),
    D(70, 54),
    D(50, 74),
    D(30, 54),
    L(40, 25, 34, 20),
    L(60, 25, 66, 20),
  ],
  // 25 The advent app: the 25 doors, ribboned, with a star.
  [
    B(20, 22, 56, 56),
    L(48, 22, 48, 78),
    L(20, 50, 76, 50),
    D(29, 31),
    D(39, 31),
    D(57, 31),
    D(67, 31),
    D(29, 41),
    D(39, 41),
    D(57, 41),
    D(67, 41),
    D(29, 59),
    D(39, 59),
    D(57, 59),
    D(67, 59),
    D(29, 69),
    D(39, 69),
    D(57, 69),
    D(67, 69),
    ...P(
      80,
      10,
      82,
      16,
      88,
      16,
      83,
      20,
      85,
      26,
      80,
      22,
      75,
      26,
      77,
      20,
      72,
      16,
      78,
      16,
      80,
      10,
    ),
  ],
];

/** Small deterministic PRNG, so a door's strokes wobble the same way on every render. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** A hand-drawn segment: a gentle curve through a jittered midpoint, slightly overshooting its ends. */
function roughLine(a: Pt, b: Pt, r: () => number): string {
  const j = (n: number) => n + (r() - 0.5) * 1.6;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const over = Math.min(1.4, len * 0.04);
  const ux = dx / len;
  const uy = dy / len;
  const s: Pt = [j(a[0] - ux * over * r()), j(a[1] - uy * over * r())];
  const e: Pt = [j(b[0] + ux * over * r()), j(b[1] + uy * over * r())];
  const bow = (r() - 0.5) * Math.min(3.2, len * 0.06);
  const mx = (s[0] + e[0]) / 2 - uy * bow;
  const my = (s[1] + e[1]) / 2 + ux * bow;
  return `M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
}

/** A hand-drawn circle or arc: points around the radius with a small wander, not quite closing. */
function roughArc(
  cx: number,
  cy: number,
  radius: number,
  from: number,
  to: number,
  r: () => number,
): string {
  const steps = Math.max(10, Math.round((to - from) / 18));
  const pts: string[] = [];
  const drift = (r() - 0.5) * 0.12;
  for (let i = 0; i <= steps; i++) {
    const t = (from + ((to - from) * i) / steps) * (Math.PI / 180);
    const rad = radius * (1 + drift * (i / steps)) + (r() - 0.5) * 0.9;
    pts.push(
      `${(cx + Math.cos(t) * rad).toFixed(1)} ${(cy + Math.sin(t) * rad).toFixed(1)}`,
    );
  }
  return `M${pts[0]} L${pts.slice(1).join(" L")}`;
}

export type Stroke = { d: string; dot?: boolean };

/** Day `n`'s strokes (1-25). Same seed, same drawing, every load. */
export function strokes(n: number): Stroke[] {
  const prims = ICONS[(n - 1) % ICONS.length] ?? [];
  const r = rng(n * 7919 + 25);
  return prims.flatMap((p): Stroke[] => {
    if (p.t === "line") return [{ d: roughLine(p.a, p.b, r) }];
    if (p.t === "dot")
      return [{ d: roughArc(p.cx, p.cy, 1.1, 0, 360, r), dot: true }];
    if (p.t === "circle")
      return [
        { d: roughArc(p.cx, p.cy, p.r, -90 + r() * 30, 285 + r() * 20, r) },
      ];
    if (p.t === "arc")
      return [{ d: roughArc(p.cx, p.cy, p.r, p.from, p.to, r) }];
    const { x, y, w, h } = p;
    return [
      roughLine([x, y], [x + w, y], r),
      roughLine([x + w, y], [x + w, y + h], r),
      roughLine([x + w, y + h], [x, y + h], r),
      roughLine([x, y + h], [x, y], r),
    ].map((d) => ({ d }));
  });
}
