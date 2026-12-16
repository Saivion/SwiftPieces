/**
 * The hero ribbon's drawing, with no DOM or React in it, so the same code runs in a worker on an
 * OffscreenCanvas (hero-lines.worker.ts) and, where a browser can't hand a canvas to a worker, on
 * the page itself (hero-lines.tsx). See hero-lines.tsx for what the ribbon is.
 */

type RGB = [number, number, number];
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * The palette across the ribbon, edge to edge (Saivion picked "A Ember", 2026-12-15: no teal, the
 * shader's and bentos' reds and pinks): wine core, then the one accent red #ff0000 (coral and hot pink folded into it, 2026-12-16), blush at the pale edge.
 * Surges lift toward a warm pearl (PEARL).
 */
const STOPS: RGB[] = [
  [74, 10, 8], // wine #4a0a08
  [255, 0, 0], // accent red #ff0000
  [255, 0, 0], // accent red #ff0000 (was coral)
  [255, 0, 0], // accent red #ff0000 (was hot pink, one red 2026-12-16)
  [255, 193, 214], // blush #ffc1d6
];

/** What a surge's light lifts toward: a warm pearl, not white. */
const PEARL: RGB = [255, 244, 246];

/**
 * The aura's strength, 0..1: a haze in the ribbon's own colours behind the threads, which glows on
 * the dark theme and tints the light one. Chosen at 0.6 in the ribbon studio (2026-10-21), then
 * eased to 0.35 the same day, when it read as a shadow behind the threads. Off since 2026-10-24
 * (Saivion: "just keep lines"); the ribbon is the threads alone.
 */
const AURA = 0;
/**
 * The aura is drawn this much smaller than the hero, on its own canvas behind the threads (the
 * backdrop), blurred there and scaled up by the browser: soft, and it never costs a full-size paint.
 */
const AURA_SCALE = 1 / 6;
/** Silk: the points along each thread where its depth, sheen and colour are sampled into its gradient. */
const RUNS = 8;
/**
 * The ribbon draws at most this often, in ms (60 a second). It is slow ambient motion, and on a 120 Hz
 * display drawing every refresh doubled its cost for nothing anyone can see.
 */
const FRAME_MS = 1000 / 60 - 2;
/** A gap between frames longer than this, in ms, was a pause, not a slow frame. */
const PAUSE_MS = 250;
/** The same on phones (`lite`): 30 a second. */
const LITE_FRAME_MS = 1000 / 30 - 2;
/** Colours along the palette, looked up per run instead of built per frame. */
const LUT = 256;

/** Threads in the main ribbon: dense silk (84 until 2026-11-29, when Saivion picked "Denser silk"). */
const LINES = 150;
/** Each thread's width in css px, and how strongly it shows, for the denser silk. */
const THREAD = 0.8;
const STRENGTH = 1.35;
/** Threads in the echo ribbon behind it, drawn faint for depth. */
const ECHO_LINES = 36;
const STEPS = 112;
/** Half the length of a surge along its line, as a fraction of the line. */
const SURGE = 0.1;
/** The entrance: every line draws itself across the screen, left to right, over this long. */
const INTRO_MS = 1800;
/** Length of the glowing tip that leads each line while it draws, as a fraction of the line. */
const PEN = 0.07;
/** How far the canvas runs past the hero's bottom edge, in px, so the ribbon fades out below it. */
export const TAIL = 160;

function palette(t: number): RGB {
  const x = Math.min(0.9999, Math.max(0, t)) * (STOPS.length - 1);
  const i = Math.floor(x);
  const k = x - i;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/**
 * How far the clearing behind the copy reaches, in its own radii: its gradient is fully clear from
 * 0.78 out, so it is filled only that far instead of across the whole canvas every frame.
 */
const VEIL_REACH = 0.78;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const rgb = (c: RGB) => `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
/** 0..1..0..1 as x runs on, so colour drifting past the palette's end turns back instead of jumping. */
const pingpong = (x: number) => {
  const m = ((x % 2) + 2) % 2;
  return m > 1 ? 2 - m : m;
};
const lift = (c: RGB, k: number): RGB => [c[0] + (PEARL[0] - c[0]) * k, c[1] + (PEARL[1] - c[1]) * k, c[2] + (PEARL[2] - c[2]) * k];

/** Where the ribbon clears for the copy: an ellipse's centre and radii, as shares of the canvas. */
export type RibbonVeil = { x: number; y: number; rx: number; ry: number };

/** The hero's: the headline and buttons, top left. */
export const HERO_VEIL: RibbonVeil = { x: 0.2, y: 0.36, rx: 0.62, ry: 0.58 };

/**
 * How far the canvas runs past its box (`tail`, px) and where it clears for the copy (`veil`).
 * `lite` (phones, lib/scroll-idle.ts LITE_QUERY) draws at no more than 2x density and 30 frames a
 * second: on a 3x iPhone the full-density canvas was about 4M pixels redrawn 60 times a second.
 * `tide` (the Games hero, Saivion's pick 2026-12-15) lays the ribbon flat across the box instead of
 * rising: a low swell at that share of the height, wide at both ends and pinched in the middle.
 */
export type RibbonShape = { tail: number; veil: RibbonVeil; lite?: boolean; tide?: number };

/** What the page tells hero-lines.worker.ts. */
export type RibbonMessage =
  | { type: "init"; canvas: OffscreenCanvas; backdrop: OffscreenCanvas; reduced: boolean; shape: RibbonShape; w: number; h: number; dpr: number; dark: boolean }
  | { type: "resize"; w: number; h: number; dpr: number }
  | { type: "tone"; dark: boolean }
  | { type: "aim"; x: number; y: number }
  | { type: "visible"; visible: boolean };

export type Ribbon = {
  /** The canvas's CSS size and the device pixel ratio to draw it at. */
  resize: (w: number, h: number, dpr: number) => void;
  /** Where the pointer is, -0.5..0.5 across and down the canvas; 0, 0 when it leaves. */
  aimAt: (x: number, y: number) => void;
  /** The site's theme: the aura adds light on dark and tints on light, and the fold's sheen follows. */
  setDark: (dark: boolean) => void;
  /** Draws the frame for `now` (a performance.now() time) and says whether to ask for another. */
  frame: (now: number) => boolean;
  /** Draws the current moment again without advancing, after a resize. */
  redraw: (now: number) => void;
};

/** A canvas to draw into off screen (the aura's strokes): an OffscreenCanvas where there is one, else a detached canvas. */
function surface(): { canvas: OffscreenCanvas | HTMLCanvasElement; ctx: Ctx } | null {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(1, 1);
    const ctx = canvas.getContext("2d");
    return ctx ? { canvas, ctx } : null;
  }
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    return ctx ? { canvas, ctx } : null;
  }
  return null;
}

/**
 * Sets up the ribbon on a canvas. `reduced` (Reduce Motion) draws the finished ribbon once and never
 * asks for another frame.
 *
 * Since 2026-10-21 the ribbon is "silk": each thread is brighter where it faces the viewer and fades
 * where it turns away, a sheen lights the threads where it turns edge-on, colour drifts slowly up each
 * thread, and a blurred aura in the ribbon's colours sits behind on `backdrop`, a canvas under the
 * threads that the browser scales up.
 */
export function createRibbon(canvas: HTMLCanvasElement | OffscreenCanvas, ctx: Ctx, reduced: boolean, { tail, veil: clearing, lite = false, tide }: RibbonShape = { tail: TAIL, veil: HERO_VEIL }, initialDark = false, backdrop: HTMLCanvasElement | OffscreenCanvas | null = null, backdropCtx: Ctx | null = null): Ribbon {
  let w = 0;
  // `h` is the whole canvas; `H` is the part laid over the hero, which the ribbon is shaped to. The
  // canvas runs `tail` px further down, where the ribbon only fades out.
  let h = 0;
  let H = 0;
  // Laid out in a frame at least 1.6x as wide as it is tall, anchored right, so a phone shows the
  // right-hand part of the same wide ribbon at the same gentle angle (see Free's hero-lines.tsx).
  let dw = 0;
  let ox = 0;
  let top = 0.02;
  let spread = 1;
  let origin = 0;
  let born = 0;
  let veil: CanvasGradient | string = "transparent";
  let floor: CanvasGradient | string = "transparent";
  // Cursor, eased: -0.5..0.5 across and down the canvas, resting at 0 when the pointer is away.
  const aim = { x: 0, y: 0, tx: 0, ty: 0 };

  let dark = initialDark;
  const speed = Array.from({ length: LINES }, (_, i) => 0.05 + ((i * 37) % 13) * 0.005);
  const seed = Array.from({ length: LINES }, (_, i) => ((i * 53) % LINES) / LINES);
  // Colours built once along the palette: the thread, the fold's sheen, and the surge's core (lifted
  // toward pearl) and glow. A thread looks its colour up by where along it a sample sits (`hue`).
  const base: string[] = [];
  const baseRGB: RGB[] = [];
  const sheenRGB: RGB[] = [];
  const core: string[] = [];
  const glow: string[] = [];
  for (let k = 0; k < LUT; k++) {
    const c = palette(k / (LUT - 1));
    base.push(`rgb(${rgb(c)})`);
    baseRGB.push(c);
    sheenRGB.push(lift(c, 0.7));
    core.push(rgb(lift(c, 0.45)));
    glow.push(rgb(lift(c, 0.2)));
  }
  /** The colour of thread `i` at fraction `s` along it, at time `t`: its place in the palette, drifting up the ribbon. */
  const hue = (i: number, s: number, t: number) => Math.round(pingpong(i / (LINES - 1) + s * 0.32 + t * 0.018) * (LUT - 1));
  const echo = Array.from({ length: ECHO_LINES }, (_, i) => `rgba(${rgb(palette(i / (ECHO_LINES - 1)))},0.07)`);
  const xs = new Float32Array(STEPS);
  const ys = new Float32Array(STEPS);
  // Per point of the last line traced: how far it faces the viewer (-1 back .. 1 front), and the
  // twist's cosine (near 0 where the ribbon turns edge-on, which is where the sheen sits).
  const zs = new Float32Array(STEPS);
  const cs = new Float32Array(STEPS);
  // The aura's strokes go into `aura`, then blur onto the backdrop, the visible low-resolution canvas.
  const aura = backdrop && backdropCtx ? surface() : null;
  const canBlur = backdropCtx ? typeof backdropCtx.filter === "string" : false;
  let backVeil: CanvasGradient | string = "transparent";
  let backFloor: CanvasGradient | string = "transparent";
  let last = 0;
  let drawn = 0;
  // Slow ambient motion: 30 frames a second reads the same on a phone and halves the work.
  const frameMs = lite ? LITE_FRAME_MS : FRAME_MS;

  const resize = (cssW: number, cssH: number, deviceRatio: number) => {
    // Full screen density, so hairlines stay razor-sharp on Retina and 4K displays, capped at about
    // one 4K frame of pixels (8.3M) so a very large window never costs more than a 4K screen does.
    const MAX_PIXELS = 3840 * 2160;
    // Phones: 2x keeps the 0.8px hairlines crisp at under half the pixels of 3x.
    let dpr = Math.min(lite ? 2 : 3, deviceRatio || 1);
    const cssPixels = Math.max(1, cssW * cssH);
    if (cssPixels * dpr * dpr > MAX_PIXELS) dpr = Math.sqrt(MAX_PIXELS / cssPixels);
    w = cssW;
    h = cssH;
    H = Math.max(1, h - tail);
    dw = Math.max(w, H * 1.6);
    ox = w - dw;
    const narrow = w < H;
    top = narrow ? 0.44 : 0.02;
    spread = narrow ? 2.3 : 2.4;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (aura && backdrop && backdropCtx) {
      aura.canvas.width = backdrop.width = Math.max(1, Math.round(w * AURA_SCALE));
      aura.canvas.height = backdrop.height = Math.max(1, Math.round(h * AURA_SCALE));
      // The same clearing and floor fade as the threads, at the backdrop's scale.
      backVeil = backdropCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
      backVeil.addColorStop(0, "rgba(0,0,0,1)");
      backVeil.addColorStop(0.3, "rgba(0,0,0,1)");
      backVeil.addColorStop(0.78, "rgba(0,0,0,0)");
      backFloor = backdropCtx.createLinearGradient(0, H * 0.82 * AURA_SCALE, 0, h * AURA_SCALE);
      backFloor.addColorStop(0, "rgba(0,0,0,0)");
      backFloor.addColorStop(0.35, "rgba(0,0,0,0.45)");
      backFloor.addColorStop(0.6, "rgba(0,0,0,0.85)");
      backFloor.addColorStop(0.78, "rgba(0,0,0,1)");
      backFloor.addColorStop(1, "rgba(0,0,0,1)");
    }
    veil = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    veil.addColorStop(0, "rgba(0,0,0,1)");
    veil.addColorStop(0.3, "rgba(0,0,0,1)");
    veil.addColorStop(0.78, "rgba(0,0,0,0)");
    // The hero has no divider under it on Pro, so the ribbon fades out from just above the hero's
    // bottom edge to the end of the tail, instead of stopping at a hard line.
    // Eased, and fully clear well before the canvas ends: a linear fade still left the brightest
    // threads at about a sixth of their strength at the edge, which read as a cut.
    floor = ctx.createLinearGradient(0, H * 0.82, 0, h);
    floor.addColorStop(0, "rgba(0,0,0,0)");
    floor.addColorStop(0.35, "rgba(0,0,0,0.45)");
    floor.addColorStop(0.6, "rgba(0,0,0,0.85)");
    floor.addColorStop(0.78, "rgba(0,0,0,1)");
    floor.addColorStop(1, "rgba(0,0,0,1)");
  };

  /**
   * One line of a ribbon at time `t`, into xs/ys. `u` runs -0.5..0.5 across the ribbon; `depth`
   * shifts and widens the echo ribbon so it sits behind and below the main one.
   */
  const trace = (u: number, t: number, depth = 0) => {
    const bend = aim.y * H * 0.05;
    for (let k = 0; k < STEPS; k++) {
      const s = k / (STEPS - 1);
      if (tide !== undefined) {
        const tx = -0.08 * w + s * 1.16 * w + depth * w * 0.04;
        const ty = H * (tide + 0.03 - Math.sin(s * Math.PI) * 0.07 + depth * 0.04) + bend * Math.sin(s * Math.PI);
        const tw = spread * (1 + depth * 0.35) * Math.min(H, w * 0.75) * (0.025 + 0.2 * (2 * s - 1) * (2 * s - 1));
        const turn = s * Math.PI * 1.2 + t * 0.2 + u * 0.5 + aim.x * 0.9 + depth * 0.8;
        const tc = Math.cos(turn);
        const toff = u * tw * tc;
        xs[k] = tx - toff * 0.35;
        ys[k] = ty + toff;
        cs[k] = tc;
        zs[k] = u * Math.sin(turn) * 2;
        continue;
      }
      const cx = ox - 0.08 * dw + s * 1.16 * dw + depth * dw * 0.04;
      // The cursor lifts the rising half toward it; the flat entry stays put.
      const cy = H * (1.02 - (1.02 - top) * smooth(0.34, 1.0, s)) + Math.sin(s * Math.PI) * H * 0.04 + depth * H * 0.06 + bend * smooth(0.3, 1, s);
      const width = spread * (1 + depth * 0.35) * H * (0.72 * Math.pow(1 - s, 1.7) + 0.07 + 0.36 * Math.pow(Math.max(0, s - 0.6), 1.3));
      // The cursor across the page turns the twist, so the threads roll as it moves.
      const twist = s * Math.PI * 1.7 + t * 0.2 + u * 0.5 + aim.x * 0.9 + depth * 0.8;
      const c = Math.cos(twist);
      const off = u * width * c;
      xs[k] = cx - off * 0.35;
      ys[k] = cy + off;
      cs[k] = c;
      zs[k] = u * Math.sin(twist) * 2;
    }
  };

  const at = (f: number): [number, number] => {
    const x = f * (STEPS - 1);
    const k = Math.min(STEPS - 2, Math.floor(x));
    const r = x - k;
    return [xs[k] + (xs[k + 1] - xs[k]) * r, ys[k] + (ys[k + 1] - ys[k]) * r];
  };

  /** Strokes a stretch of the line last traced on `c`, its coordinates scaled by `scale` (the aura's smaller canvas). */
  const strokeOn = (c: Ctx, from: number, to: number, scale = 1) => {
    const [fx, fy] = at(from);
    const [tx, ty] = at(to);
    c.beginPath();
    c.moveTo(fx * scale, fy * scale);
    const k0 = Math.ceil(from * (STEPS - 1));
    const k1 = Math.floor(to * (STEPS - 1));
    for (let k = k0; k <= k1; k++) c.lineTo(xs[k] * scale, ys[k] * scale);
    c.lineTo(tx * scale, ty * scale);
    c.stroke();
    return [fx, fy, tx, ty] as const;
  };
  const stroke = (from: number, to: number) => strokeOn(ctx, from, to);

  // How far each line has drawn itself in, 0..1, `p` being the entrance's progress. The middle of
  // the ribbon starts first and the edges follow, each line a little staggered, so the ribbon grows
  // out of its own centre rather than wiping on as a block. The echo ribbon follows behind.
  const delay = Array.from({ length: LINES }, (_, i) => Math.abs(i / (LINES - 1) - 0.5) * 0.5 + ((i * 37) % 11) * 0.006);
  const grow = (d: number, p: number) => {
    const x = Math.min(1, Math.max(0, (p - d) / 0.7));
    return 1 - Math.pow(1 - x, 3);
  };

  /**
   * The aura: every fourth thread stroked wide into a canvas a sixth of the size, blurred onto the
   * backdrop behind the threads, which the browser scales up. Overlapping strokes add light on the
   * dark theme and layer as a soft tint on the light one. Cleared behind the copy and below the hero
   * like the threads.
   */
  const drawAura = (t: number, p: number) => {
    if (!aura || !backdrop || !backdropCtx || AURA <= 0) return;
    const a = aura.ctx;
    a.globalCompositeOperation = "source-over";
    a.globalAlpha = 1;
    a.clearRect(0, 0, aura.canvas.width, aura.canvas.height);
    a.lineCap = "round";
    a.lineJoin = "round";
    a.globalCompositeOperation = dark ? "lighter" : "source-over";
    a.globalAlpha = (dark ? 0.16 : 0.11) * AURA;
    a.lineWidth = Math.max(2, H * AURA_SCALE * 0.085);
    for (let i = 0; i < LINES; i += 4) {
      const r = grow(delay[i], p);
      if (r < 0.01) continue;
      trace(i / (LINES - 1) - 0.5, t);
      for (let j = 0; j < 4; j++) {
        const from = (j / 4) * r;
        const to = ((j + 1) / 4) * r;
        a.strokeStyle = base[hue(i, (from + to) / 2, t)];
        strokeOn(a, from, to, AURA_SCALE);
      }
    }
    const b = backdropCtx;
    b.globalCompositeOperation = "source-over";
    b.clearRect(0, 0, backdrop.width, backdrop.height);
    if (canBlur) b.filter = `blur(${Math.max(2, H * AURA_SCALE * 0.05).toFixed(1)}px)`;
    b.drawImage(aura.canvas, 0, 0);
    if (canBlur) b.filter = "none";
    b.globalCompositeOperation = "destination-out";
    b.save();
    b.translate(w * clearing.x * AURA_SCALE, H * clearing.y * AURA_SCALE);
    b.scale(w * clearing.rx * AURA_SCALE, H * clearing.ry * AURA_SCALE);
    b.fillStyle = backVeil;
    b.fillRect(-VEIL_REACH, -VEIL_REACH, VEIL_REACH * 2, VEIL_REACH * 2);
    b.restore();
    b.fillStyle = backFloor;
    b.fillRect(0, H * 0.82 * AURA_SCALE, backdrop.width, backdrop.height - H * 0.82 * AURA_SCALE);
    b.globalCompositeOperation = "source-over";
  };

  /**
   * Thread `i`'s silk: one gradient for the whole thread, sampled at RUNS + 1 points along it. Where it
   * faces the viewer it is brighter, where it turns away it fades back, and where the ribbon turns
   * edge-on it catches a sheen; its colour drifts up it. The gradient runs across the screen, which
   * the threads always cross left to right, so each sample's stop is where it falls along that run.
   * One stroke a thread, as before the silk, rather than a stroke for every stretch.
   */
  const silk = (i: number, r: number, t: number) => {
    const x0 = at(0)[0];
    const span = Math.max(1, at(r)[0] - x0);
    const g = ctx.createLinearGradient(x0, 0, x0 + span, 0);
    let stop = 0;
    for (let j = 0; j <= RUNS; j++) {
      const f = (j / RUNS) * r;
      const km = Math.min(STEPS - 1, Math.round(f * (STEPS - 1)));
      const front = (zs[km] + 1) / 2;
      const fold = Math.pow(1 - Math.abs(cs[km]), 7);
      const k = hue(i, f, t);
      const c = baseRGB[k];
      const sh = sheenRGB[k];
      const m = Math.min(1, fold * 1.2);
      const alpha = Math.min(1, (0.2 * (0.3 + 1.25 * front) + fold * (dark ? 0.4 : 0.32)) * STRENGTH);
      stop = Math.min(1, Math.max(stop, (at(f)[0] - x0) / span));
      g.addColorStop(stop, `rgba(${(c[0] + (sh[0] - c[0]) * m) | 0},${(c[1] + (sh[1] - c[1]) * m) | 0},${(c[2] + (sh[2] - c[2]) * m) | 0},${alpha.toFixed(3)})`);
    }
    return g;
  };

  // The aura is slow and blurred and its canvas keeps its last picture, so after the entrance it is
  // redrawn on every other frame. A still redraw (resize, theme) always draws it.
  const draw = (t: number, p: number, auraToo = true) => {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    if (auraToo || p < 1 || drawn % 2 === 0) drawAura(t, p);
    drawn++;

    // The echo ribbon: faint, wider, a little lower, no light of its own. It gives the main ribbon
    // something to sit in front of.
    ctx.lineWidth = 0.75;
    for (let i = 0; i < ECHO_LINES; i++) {
      const r = grow(0.15 + Math.abs(i / (ECHO_LINES - 1) - 0.5) * 0.4, p);
      if (r < 0.002) continue;
      trace(i / (ECHO_LINES - 1) - 0.5, t * 0.8, 1);
      ctx.strokeStyle = echo[i];
      stroke(0, r);
    }

    for (let i = 0; i < LINES; i++) {
      const r = grow(delay[i], p);
      if (r < 0.002) continue;
      const u = i / (LINES - 1) - 0.5;
      trace(u, t);

      // The thread itself, as far as it has grown, in its silk (see `silk`).
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = silk(i, r, t);
      // Each a hair, many of them, so the ribbon reads as silk.
      ctx.lineWidth = THREAD;
      stroke(0, r);
      const tint = hue(i, r, t);

      // While it grows, a glowing tip leads the line: the line being drawn, not wiped in.
      if (r < 1) {
        const k = 1 - r * r;
        const from = Math.max(0, r - PEN);
        const [px, py] = at(from);
        const [qx, qy] = at(r);
        ctx.globalCompositeOperation = "lighter";
        const tipHalo = ctx.createLinearGradient(px, py, qx, qy);
        tipHalo.addColorStop(0, `rgba(${glow[tint]},0)`);
        tipHalo.addColorStop(1, `rgba(${glow[tint]},${(0.2 * k).toFixed(3)})`);
        ctx.strokeStyle = tipHalo;
        ctx.lineWidth = 5;
        stroke(from, r);
        const tip = ctx.createLinearGradient(px, py, qx, qy);
        tip.addColorStop(0, `rgba(${core[tint]},0)`);
        tip.addColorStop(1, `rgba(${core[tint]},${(0.95 * k).toFixed(3)})`);
        ctx.strokeStyle = tip;
        ctx.lineWidth = 1.1;
        stroke(from, r);
        ctx.globalCompositeOperation = "source-over";
      }

      // The surge, placed at exact fractions along the line so it glides rather than steps.
      const head = ((seed[i] + t * speed[i]) % 1.4) - 0.2;
      const tail = head - SURGE * 2;
      const from = Math.max(0, tail);
      // Only on the part of the line already drawn.
      const to = Math.min(r, head);
      if (to - from < 0.002) continue;
      const alpha = (f: number) => Math.pow(Math.min(1, Math.max(0, (f - tail) / (SURGE * 2))), 2);
      const [fx, fy] = at(from);
      const [tx, ty] = at(to);
      const a0 = alpha(from);
      const a1 = alpha((from + to) / 2);
      const a2 = alpha(to);
      const lit = hue(i, to, t);

      // Added light, not painted colour: a wide, faint halo first, then the bright core, so the
      // surge glows where it crosses other threads instead of covering them.
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createLinearGradient(fx, fy, tx, ty);
      halo.addColorStop(0, `rgba(${glow[lit]},${(a0 * 0.16).toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(${glow[lit]},${(a1 * 0.16).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${glow[lit]},${(a2 * 0.16).toFixed(3)})`);
      ctx.strokeStyle = halo;
      ctx.lineWidth = 5;
      stroke(from, to);

      const g = ctx.createLinearGradient(fx, fy, tx, ty);
      g.addColorStop(0, `rgba(${core[lit]},${(a0 * 0.95).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(${core[lit]},${(a1 * 0.95).toFixed(3)})`);
      g.addColorStop(1, `rgba(${core[lit]},${(a2 * 0.95).toFixed(3)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.1;
      stroke(from, to);
    }

    // Clear behind the copy, easing back to the full ribbon further out.
    ctx.globalCompositeOperation = "destination-out";
    ctx.save();
    ctx.translate(w * clearing.x, H * clearing.y);
    ctx.scale(w * clearing.rx, H * clearing.ry);
    ctx.fillStyle = veil;
    ctx.fillRect(-VEIL_REACH, -VEIL_REACH, VEIL_REACH * 2, VEIL_REACH * 2);
    ctx.restore();
    ctx.fillStyle = floor;
    ctx.fillRect(0, H * 0.82, w, h - H * 0.82);
    ctx.globalCompositeOperation = "source-over";
  };

  const progress = (now: number) => (reduced ? 1 : Math.min(1.2, (now - born) / INTRO_MS));

  return {
    resize,
    aimAt: (x, y) => {
      aim.tx = x;
      aim.ty = y;
    },
    setDark: (d) => {
      dark = d;
    },
    frame: (now) => {
      // The twist starts twelve seconds in, the composition the ribbon was tuned at.
      if (!born) {
        born = now;
        origin = now - 12000;
      }
      // Back from a pause (a phone's scroll, off screen, a hidden tab): carry on from the frame it
      // stopped at instead of jumping ahead by the time it was paused.
      if (last && now - last > PAUSE_MS) {
        const gap = now - last - frameMs;
        origin += gap;
        born += gap;
        last = now - frameMs;
      }
      if (now - last >= frameMs) {
        // Eased per drawn frame, so the cursor's pull feels the same at any refresh rate.
        aim.x += (aim.tx - aim.x) * 0.06;
        aim.y += (aim.ty - aim.y) * 0.06;
        last = now;
        draw((now - origin) / 1000, progress(now), false);
      }
      return !reduced;
    },
    redraw: (now) => {
      if (born) draw((now - origin) / 1000, progress(now));
    },
  };
}
