// Draws one screenshot onto a 2D canvas at any size. The studio's canvas and the export call the
// same function, so what you see is what you upload: only the pixel count changes.
import { grainSpec, paintGrain } from "@/lib/grain";
import { BACKGROUNDS, BRAND_ACCENT, CUSTOM_BG, DEFAULT_ACCENT, RTL, badgeOf, fontById, frameById, isHexBackground, DEFAULT_TEXT, NO_PLACE, copyOf, layoutById, type Background, type Copy, type DeviceClass, type FrameId, type LayoutId, type Overlay, type Place, type Pop, type Project, type Style, type TextPlace } from "./model";

export type Drawable = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

export type RenderInput = {
  w: number;
  h: number;
  device: DeviceClass;
  /** The device drawn, when it isn't the canvas's own: an iPhone on an iPad shot that has no iPad screenshot yet. */
  frameDevice?: DeviceClass;
  layout: LayoutId;
  style: Style;
  /** The shot's own background id, if it has one. */
  background?: string;
  copy: Copy;
  locale: string;
  /** The screen in the device. For "pan-left" this is the previous shot's. */
  image: Drawable | null;
  /** The device moved, sized or tilted from the layout's own place. */
  place?: Place;
  /** A second device behind the first, and the screen it shows. */
  back?: "left" | "right";
  backImage?: Drawable | null;
  pops?: Pop[];
  overlays?: Overlay[];
  /** A "free" layout's words, and whether it has a device at all. */
  text?: TextPlace;
  bare?: boolean;
  /** The shot's own words colour and frame, over the style's. */
  color?: string;
  frame?: FrameId;
  /** The image a picture overlay shows. */
  picture?: (id: string) => Drawable | null;
  /** Draw what is only a guide (an empty picture's outline): the canvas does, an export never. */
  guides?: boolean;
  /** Varies the grain from shot to shot. */
  seed: string;
  /** Filled as the shot is drawn with where each piece landed: what the canvas picks pieces up by. An export leaves it out. */
  hits?: Hit[];
};

/**
 * Where one piece of a shot landed, in the canvas's own pixels: a box round its centre, turned by
 * `rotate` degrees. `m` is the space the piece moves in (the linear part of its parent's transform),
 * so a drag on screen maps back to the piece's own numbers.
 */
export type Hit = {
  /** "device", "text", "overlay:<id>" or "pop:<index>". */
  key: string;
  cx: number; cy: number; w: number; h: number; rotate: number;
  m: [number, number, number, number];
  /** The words: the placement that draws them exactly here, whatever the layout. */
  text?: TextPlace;
  /** A pop-out: the screen it is cut from, in its device's own units. */
  screen?: { w: number; h: number };
};

/** Notes a piece's box, given in the current transform's own units. `parent`: the transform it moves in, when not the current one. */
function note(ctx: Ctx, hits: Hit[] | undefined, key: string, x: number, y: number, w: number, h: number, parent?: DOMMatrix, extra?: Partial<Hit>) {
  if (!hits) return;
  const t = ctx.getTransform();
  const p = parent ?? t;
  const k = Math.hypot(t.a, t.b);
  const cx = x + w / 2;
  const cy = y + h / 2;
  hits.push({ key, cx: t.a * cx + t.c * cy + t.e, cy: t.b * cx + t.d * cy + t.f, w: w * k, h: h * k, rotate: (Math.atan2(t.b, t.a) * 180) / Math.PI, m: [p.a, p.b, p.c, p.d], ...extra });
}

type Ctx = CanvasRenderingContext2D;

/* ---------- colour ---------- */

const hex = (c: string | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : null);

function luminance(hex: string) {
  const n = Number.parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const f = (c: number) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}

export function resolveBackground(style: Style, own?: string): Background {
  const id = own ?? style.background;
  if (id === CUSTOM_BG) return { id: CUSTOM_BG, name: "Custom", kind: "solid", color: style.custom, dark: luminance(style.custom) < 0.4, pro: false };
  if (isHexBackground(id)) {
    const stops = id.split(",").map((c) => c.trim()).filter((c) => /^#[0-9a-f]{6}$/i.test(c));
    if (stops.length > 1) return { id, name: "Template", kind: "linear", stops, dark: stops.reduce((n, c) => n + luminance(c), 0) / stops.length < 0.4, pro: false };
    if (stops.length === 1) return { id, name: "Template", kind: "solid", color: stops[0], dark: luminance(stops[0]) < 0.4, pro: false };
  }
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0];
}

/* ---------- background ---------- */

/** One export reuses the same full-resolution backing store across shots and languages. */
type ExportGrain = { canvas: HTMLCanvasElement; key?: string };

const grainCache = new Map<string, HTMLCanvasElement>();

/** A gradient line across the shot for a CSS angle (180: top to bottom), long enough to reach both corners. */
function angled(ctx: Ctx, w: number, h: number, angle: number) {
  const r = ((angle - 90) * Math.PI) / 180;
  const dx = Math.cos(r);
  const dy = Math.sin(r);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  return ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half);
}

/** A tile of film grain, made once: grey specks, half lighter and half darker than the ground. */
let noiseTile: HTMLCanvasElement | null = null;
function noise() {
  if (noiseTile) return noiseTile;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  if (!x) return c;
  const img = x.createImageData(256, 256);
  let a = 0x9e3779b9;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.round(r() * 70);
  }
  x.putImageData(img, 0, 0);
  noiseTile = c;
  return c;
}

/** Film grain over whatever is painted, the specks about a 1320-wide shot's pixel at any size. */
function paintNoise(ctx: Ctx, w: number, h: number, amount: number) {
  const tile = noise();
  const k = Math.max(1, w / 1320);
  ctx.save();
  ctx.globalAlpha = Math.min(1, amount);
  ctx.globalCompositeOperation = "overlay";
  ctx.scale(k, k);
  const pat = ctx.createPattern(tile, "repeat");
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w / k, h / k);
  }
  ctx.restore();
}

/** A fine motif over a solid ground, its cell a share of the shot's height so it holds at every size. */
function paintPattern(ctx: Ctx, w: number, h: number, bg: Extract<Background, { kind: "pattern" }>) {
  ctx.fillStyle = bg.base;
  ctx.fillRect(0, 0, w, h);
  const c = (bg.size * h) / 1000;
  const line = Math.max(1, h / 1100);
  ctx.save();
  ctx.fillStyle = bg.ink;
  ctx.strokeStyle = bg.ink;
  ctx.lineWidth = line;
  if (bg.pattern === "dots") {
    for (let y = c / 2; y < h; y += c) for (let x = c / 2; x < w; x += c) { ctx.beginPath(); ctx.arc(x, y, c * 0.09, 0, Math.PI * 2); ctx.fill(); }
  } else if (bg.pattern === "halftone") {
    // Dots that grow down the shot: the ground fills in toward the foot.
    for (let y = c / 2, row = 0; y < h + c; y += c * 0.87, row++) {
      const t = Math.max(0, Math.min(1, (y / h - 0.35) / 0.65));
      const r = c * (0.04 + 0.3 * t * t);
      if (r < c * 0.05) continue;
      for (let x = (row % 2 ? c / 2 : 0); x < w + c; x += c) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (bg.pattern === "grid") {
    ctx.beginPath();
    for (let x = 0; x <= w; x += c) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
    for (let y = 0; y <= h; y += c) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
    ctx.stroke();
  } else if (bg.pattern === "lines") {
    ctx.beginPath();
    for (let y = c * 2; y <= h; y += c) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
    ctx.stroke();
  } else if (bg.pattern === "diagonal") {
    ctx.lineWidth = c * 0.22;
    ctx.beginPath();
    for (let x = -h; x < w; x += c) { ctx.moveTo(x, h); ctx.lineTo(x + h, 0); }
    ctx.stroke();
  } else if (bg.pattern === "checks") {
    ctx.globalAlpha = 0.55;
    for (let x = 0; x < w; x += c * 2) ctx.fillRect(x, 0, c, h);
    for (let y = 0; y < h; y += c * 2) ctx.fillRect(0, y, w, c);
  } else if (bg.pattern === "waves") {
    ctx.lineWidth = line * 1.6;
    for (let y = c / 2; y < h + c; y += c * 0.6) {
      ctx.beginPath();
      for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, y + Math.sin((x / c) * Math.PI) * c * 0.12);
      ctx.stroke();
    }
  } else if (bg.pattern === "plus") {
    ctx.lineWidth = line * 1.6;
    const arm = c * 0.14;
    ctx.beginPath();
    for (let y = c / 2; y < h; y += c) for (let x = c / 2; x < w; x += c) { ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y); ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm); }
    ctx.stroke();
  }
  ctx.restore();
}

function paintBackground(ctx: Ctx, w: number, h: number, bg: Background, seed: string, scratch?: ExportGrain) {
  if (bg.kind === "solid") {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (bg.kind === "pattern") return paintPattern(ctx, w, h, bg);
  if (bg.kind === "linear" || bg.kind === "radial") {
    const g = bg.kind === "linear" ? angled(ctx, w, h, bg.angle ?? 180) : ctx.createRadialGradient(bg.at[0] * w, bg.at[1] * h, 0, bg.at[0] * w, bg.at[1] * h, Math.hypot(Math.max(bg.at[0], 1 - bg.at[0]) * w, Math.max(bg.at[1], 1 - bg.at[1]) * h));
    bg.stops.forEach((c, i) => g.addColorStop(i / (bg.stops.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (bg.noise) paintNoise(ctx, w, h, bg.noise);
    return;
  }
  if (bg.kind === "mesh") {
    ctx.fillStyle = bg.base;
    ctx.fillRect(0, 0, w, h);
    for (const [x, y, r, color] of bg.blobs) {
      const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * h);
      g.addColorStop(0, color);
      g.addColorStop(1, `${color}00`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (bg.noise) paintNoise(ctx, w, h, bg.noise);
    return;
  }
  // Grain: the site's own painter (lib/grain.ts), cached per size and seed. Fields are mixed at
  // a third of the size, the grain itself at full size, so an export stays crisp.
  const key = `${bg.grain}:${seed}:${w}x${h}`;
  let c = scratch ? (scratch.key === key ? scratch.canvas : undefined) : grainCache.get(key);
  if (!c) {
    c = scratch?.canvas ?? document.createElement("canvas");
    // Reset even at the same size so smoothed edges never blend with the preceding shot.
    if (scratch) c.width = w;
    const scale = Math.max(1, w / 440);
    paintGrain(c, w / scale, h / scale, scale, grainSpec(`shots-${seed}`, bg.grain, false, bg.grain === "brand" ? [0.5, 1, 1.1, 0.9] : undefined));
    if (scratch) scratch.key = key;
    else {
      if (grainCache.size > 24) grainCache.delete(grainCache.keys().next().value as string);
      grainCache.set(key, c);
    }
  }
  ctx.drawImage(c, 0, 0, w, h);
}

/** Paints a background into a small canvas, for the panel's swatches. */
export function drawBackgroundPreview(canvas: HTMLCanvasElement, bg: Background, seed = "swatch") {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  // A swatch is a crop of a shot: a fine pattern is drawn at the scale a shot's top would show it.
  if (bg.kind === "pattern" && bg.pattern !== "halftone") paintPattern(ctx, canvas.width, canvas.height * 3, bg);
  else paintBackground(ctx, canvas.width, canvas.height, bg, seed);
}

/* ---------- words ---------- */

type Token = { text: string; em: boolean; /** Sits against the token before it: punctuation after a highlighted word. */ glue?: boolean };
type Block = { lines: Token[][]; joiner: string[]; size: number; lineHeight: number };

/** A paragraph as tokens, with the words between *stars* marked. Languages written without spaces wrap by character. */
function tokens(para: string): { list: Token[]; joiner: string } {
  const spaced = /\s/.test(para) || para.replace(/\*/g, "").length < 12;
  const plain = (text: string) => (spaced ? text.split(/\s+/).filter(Boolean) : [...text]);
  // An odd star is a star, not a highlight left open to the end of the line.
  if ((para.match(/\*/g)?.length ?? 0) % 2) return { list: plain(para).map((text) => ({ text, em: false })), joiner: spaced ? " " : "" };
  const list: Token[] = [];
  let em = false;
  let open = false;
  for (const part of para.split("*")) {
    plain(part).forEach((text, i) => list.push({ text, em, glue: spaced && i === 0 && open && !/^\s/.test(part) }));
    if (part) open = !/\s$/.test(part);
    em = !em;
  }
  return { list, joiner: spaced ? " " : "" };
}
const textOf = (line: Token[], joiner: string) => line.map((t, i) => (i && !t.glue ? joiner : "") + t.text).join("");

/** Wraps to the width, keeping the writer's own line breaks, and shrinks until it fits `maxLines`. */
function fit(ctx: Ctx, text: string, family: string, weight: number, size: number, maxWidth: number, maxLines: number, leading: number): Block {
  const paras = text.split("\n").map(tokens);
  let joiner: string[] = [];
  const wrap = (s: number) => {
    ctx.font = `${weight} ${s}px ${family}`;
    const out: Token[][] = [];
    joiner = [];
    for (const para of paras) {
      let line: Token[] = [];
      for (const word of para.list) {
        if (line.length && ctx.measureText(textOf([...line, word], para.joiner)).width > maxWidth) {
          out.push(line);
          joiner.push(para.joiner);
          line = [word];
        } else line.push(word);
      }
      out.push(line);
      joiner.push(para.joiner);
    }
    return out;
  };
  let s = size;
  let lines = wrap(s);
  const widest = () => Math.max(0, ...lines.map((l, i) => ctx.measureText(textOf(l, joiner[i])).width));
  for (let i = 0; i < 14 && (lines.length > maxLines || widest() > maxWidth); i++) {
    s *= 0.94;
    lines = wrap(s);
  }
  return { lines, joiner, size: s, lineHeight: s * leading };
}

type Emphasis = { color: string; marker: boolean; rtl: boolean; underline?: boolean; italic?: boolean };

function drawBlock(ctx: Ctx, b: Block, family: string, weight: number, x: number, y: number, align: CanvasTextAlign, color: string, tracking: number, em?: Emphasis) {
  ctx.font = `${weight} ${b.size}px ${family}`;
  ctx.textBaseline = "alphabetic";
  try {
    (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${(tracking * b.size).toFixed(2)}px`;
  } catch {}
  b.lines.forEach((line, i) => {
    const base = y + b.size * 0.82 + i * b.lineHeight;
    const joiner = b.joiner[i];
    // A line with no highlight (and any right-to-left line) is drawn whole, so shaping stays the browser's.
    if (!em || em.rtl || !line.some((t) => t.em)) {
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(textOf(line, joiner), x, base);
      return;
    }
    // Runs of plain and highlighted words, laid left to right from where the whole line would start.
    const runs: Token[] = [];
    for (const t of line) {
      const last = runs[runs.length - 1];
      const gap = t.glue ? "" : joiner;
      if (last && last.em === t.em) last.text += gap + t.text;
      else runs.push({ text: (last ? gap : "") + t.text, em: t.em });
    }
    const total = ctx.measureText(textOf(line, joiner)).width;
    let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    ctx.textAlign = "left";
    for (const run of runs) {
      const rw = ctx.measureText(run.text).width;
      if (run.em && em.italic) {
        // The highlighted words in the face's italic, in the highlight colour.
        ctx.font = `italic ${weight} ${b.size}px ${family}`;
        ctx.fillStyle = em.color;
        ctx.fillText(run.text, cx, base);
        cx += ctx.measureText(run.text).width;
        ctx.font = `${weight} ${b.size}px ${family}`;
        continue;
      }
      if (run.em && em.underline) {
        // A hand-drawn swoosh under the words, in the highlight colour, the words in the line's own.
        const lead = run.text.length - run.text.trimStart().length ? ctx.measureText(" ").width : 0;
        swoosh(ctx, cx + lead, base + b.size * 0.13, rw - lead, b.size * 0.13, em.color);
        ctx.fillStyle = color;
        ctx.fillText(run.text, cx, base);
        cx += rw;
        continue;
      }
      if (run.em && em.marker) {
        const lead = run.text.length - run.text.trimStart().length ? ctx.measureText(" ").width : 0;
        const pad = b.size * 0.09;
        ctx.fillStyle = em.color;
        roundRect(ctx, cx + lead - pad, base - b.size * 0.8, rw - lead + pad * 2, b.size * 1.04, b.size * 0.16);
        ctx.fill();
        ctx.fillStyle = luminance(em.color) < 0.4 ? "#ffffff" : "#141414";
      } else ctx.fillStyle = run.em ? em.color : color;
      ctx.fillText(run.text, cx, base);
      cx += rw;
    }
  });
  try {
    (ctx as Ctx & { letterSpacing: string }).letterSpacing = "0px";
  } catch {}
}

/** A brush stroke under a span: thick in the middle, tapering, rising a little to the right. */
function swoosh(ctx: Ctx, x: number, y: number, width: number, thick: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - thick * 0.3, y + thick * 0.55);
  ctx.bezierCurveTo(x + width * 0.3, y - thick * 0.15, x + width * 0.7, y - thick * 0.35, x + width + thick * 0.4, y - thick * 0.45);
  ctx.bezierCurveTo(x + width * 0.72, y + thick * 0.5, x + width * 0.32, y + thick * 0.75, x - thick * 0.3, y + thick * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ---------- the device ---------- */

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

/** Screen aspect and proportions by device class, as fractions of the screen's width. */
const GEOMETRY = {
  iphone: { aspect: 2868 / 1320, bezel: 0.034, rim: 0.014, radius: 0.142 },
  ipad: { aspect: 2752 / 2064, bezel: 0.03, rim: 0.007, radius: 0.045 },
} as const;

/** The frame's thickness round the screen, as a fraction of the screen's width. */
function framePad(device: DeviceClass, frameId: FrameId) {
  const f = frameById(frameId);
  const g = GEOMETRY[device];
  if (f.kind === "none") return 0;
  if (f.kind === "flat" || f.kind === "glass") return f.pad ?? 0.05;
  if (f.kind === "clay") return g.bezel * 1.3;
  return g.bezel + g.rim;
}
/** How wide the whole device is for a screen of width `sw`. */
const outerScale = (device: DeviceClass, frame: FrameId) => 1 + 2 * framePad(device, frame);

/** A colour moved toward black (k < 0) or white (k > 0). */
function shade(c: string, k: number) {
  const h = hex(c);
  if (!h) return c;
  const n = Number.parseInt(h.slice(1), 16);
  const to = k < 0 ? 0 : 255;
  const t = Math.abs(k);
  const ch = (v: number) => Math.round(v + (to - v) * t).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** How the device sits on the ground: its shadow, the ground's tone, the set's highlight (for frames that wear it). */
type DeviceLook = { shadow: false | NonNullable<Style["shadowKind"]>; onDark: boolean; accent: string; /** Widens a metal band, so a small tile shows its finish. */ band?: number };

/**
 * Draws the device with its top-left outer corner at (x, y) and outer width `width`.
 * Returns its outer height and where its screen landed.
 */
function drawDevice(ctx: Ctx, device: DeviceClass, frameId: FrameId, image: Drawable | null, x: number, y: number, width: number, look: DeviceLook) {
  const g = GEOMETRY[device];
  const f = frameById(frameId);
  const sw = width / outerScale(device, frameId);
  const sh = sw * g.aspect;
  const pad = framePad(device, frameId) * sw;
  const height = sh + 2 * pad;
  const outerR = g.radius * sw + pad;
  const { onDark } = look;
  const edge: [string, string] = f.accent ? [look.accent, shade(look.accent, -0.28)] : f.edge;

  if (look.shadow === "hard") {
    // A flat offset block, printed rather than lit.
    ctx.fillStyle = onDark ? "rgba(0,0,0,0.6)" : "#141414";
    roundRect(ctx, x + sw * 0.045, y + sw * 0.05, width, height, outerR);
    ctx.fill();
  } else if (look.shadow) {
    const k = { soft: { blur: 0.11, x: 0, y: 0.05, a: [0.28, 0.55] }, lifted: { blur: 0.24, x: 0, y: 0.11, a: [0.34, 0.62] }, long: { blur: 0.05, x: 0.09, y: 0.13, a: [0.18, 0.4] } }[look.shadow];
    ctx.save();
    ctx.shadowColor = onDark ? `rgba(0,0,0,${k.a[1]})` : `rgba(20,14,10,${k.a[0]})`;
    ctx.shadowBlur = sw * k.blur;
    ctx.shadowOffsetX = sw * k.x;
    ctx.shadowOffsetY = sw * k.y;
    ctx.fillStyle = f.kind === "glass" ? "rgba(0,0,0,0.01)" : "#000";
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
    ctx.restore();
  }

  if (f.kind === "flat") {
    ctx.fillStyle = edge[0];
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
  } else if (f.kind === "glass") {
    // A frosted edge: a pale wash, lit along the top, with a bright hairline round it.
    const wash = ctx.createLinearGradient(x, y, x + width, y + height);
    wash.addColorStop(0, edge[0]);
    wash.addColorStop(1, edge[1]);
    ctx.fillStyle = wash;
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = Math.max(1, sw * 0.006);
    roundRect(ctx, x + ctx.lineWidth / 2, y + ctx.lineWidth / 2, width - ctx.lineWidth, height - ctx.lineWidth, outerR);
    ctx.stroke();
  } else if (f.kind === "clay") {
    // A matte shell: one colour, a little lighter at the top, a soft rim of light inside the edge.
    const body = ctx.createLinearGradient(x, y, x, y + height);
    body.addColorStop(0, shade(edge[0], 0.08));
    body.addColorStop(1, edge[0]);
    ctx.fillStyle = body;
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = Math.max(1, sw * 0.008);
    roundRect(ctx, x + sw * 0.006, y + sw * 0.006, width - sw * 0.012, height - sw * 0.012, outerR - sw * 0.006);
    ctx.stroke();
    ctx.fillStyle = edge[1];
    const bw = sw * 0.014;
    if (device === "iphone") for (const [side, top, len] of [[-1, 0.29, 0.085], [-1, 0.4, 0.085], [1, 0.33, 0.13]] as const) {
      roundRect(ctx, side < 0 ? x - bw * 0.55 : x + width - bw * 0.45, y + top * sw * 2, bw, len * sw * 2, bw / 2);
      ctx.fill();
    }
  } else if (f.kind === "metal") {
    // Side buttons, tucked behind the body.
    ctx.fillStyle = f.button;
    const bw = sw * 0.012;
    if (device === "iphone") {
      for (const [side, top, len] of [[-1, 0.2, 0.045], [-1, 0.29, 0.085], [-1, 0.4, 0.085], [1, 0.33, 0.13]] as const) {
        roundRect(ctx, side < 0 ? x - bw * 0.6 : x + width - bw * 0.4, y + top * sw * 2, bw, len * sw * 2, bw / 2);
        ctx.fill();
      }
    }
    // The band, lit from the top left.
    const band = ctx.createLinearGradient(x, y, x + width, y + height);
    band.addColorStop(0, edge[0]);
    band.addColorStop(1, edge[1]);
    ctx.fillStyle = band;
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
    // The black border round the glass.
    ctx.fillStyle = "#050506";
    const rim = g.rim * sw * (look.band ?? 1);
    roundRect(ctx, x + rim, y + rim, width - 2 * rim, height - 2 * rim, outerR - rim);
    ctx.fill();
  }

  // The screen.
  const sx = x + pad;
  const sy = y + pad;
  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, g.radius * sw);
  ctx.clip();
  ctx.fillStyle = "#0c0c0d";
  ctx.fillRect(sx, sy, sw, sh);
  if (image) {
    const iw = "naturalWidth" in image ? image.naturalWidth : image.width;
    const ih = "naturalHeight" in image ? image.naturalHeight : image.height;
    if (iw && ih) {
      // Cover the screen, anchored to the top so a status bar stays put.
      const scale = Math.max(sw / iw, sh / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, sx + (sw - dw) / 2, sy, dw, dh);
    }
  } else {
    // An empty screen: a quiet placeholder that says where the screenshot goes.
    ctx.fillStyle = "#1a1a1c";
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = `600 ${sw * 0.052}px "Manrope", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Drop a screenshot", sx + sw / 2, sy + Math.min(sh * 0.5, sw * 0.8));
  }
  ctx.restore();

  if ((f.kind === "metal" || f.kind === "clay") && device === "iphone") {
    // The Dynamic Island.
    ctx.fillStyle = "#000";
    roundRect(ctx, sx + sw * 0.357, sy + sw * 0.028, sw * 0.286, sw * 0.084, sw * 0.042);
    ctx.fill();
  }
  if (f.kind === "none" || f.kind === "clay") {
    // A hairline so a white screen holds its edge on a white ground (or a pale shell).
    ctx.strokeStyle = f.kind === "clay" ? "rgba(0,0,0,0.16)" : onDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = Math.max(1, sw * 0.003);
    roundRect(ctx, sx, sy, sw, sh, g.radius * sw);
    ctx.stroke();
  }
  return { height, sx, sy, sw, sh };
}

/** Two phones in a frame's finish on a small canvas: what the panel's frame tiles show. */
export function drawFramePreview(canvas: HTMLCanvasElement, frame: FrameId, opts: { dark: boolean; accent?: string; screen?: string }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  const screen = document.createElement("canvas");
  screen.width = 60;
  screen.height = 130;
  const sctx = screen.getContext("2d");
  if (sctx) {
    const gr = sctx.createLinearGradient(0, 0, 0, 130);
    gr.addColorStop(0, opts.dark ? "#3a3a40" : "#e9e9ee");
    gr.addColorStop(1, opts.dark ? "#1d1d21" : "#c9c9d2");
    sctx.fillStyle = gr;
    sctx.fillRect(0, 0, 60, 130);
    sctx.fillStyle = opts.dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)";
    for (const [y, w] of [[26, 30], [40, 40], [54, 36]] as const) { sctx.beginPath(); sctx.roundRect(8, y, w, 6, 3); sctx.fill(); }
    sctx.beginPath(); sctx.roundRect(8, 72, 44, 40, 6); sctx.fill();
  }
  const look: DeviceLook = { shadow: "soft", onDark: opts.dark, accent: opts.accent ?? DEFAULT_ACCENT, band: 2.6 };
  // One phone, close and leaning, cut by the tile's foot: near enough that the finish reads.
  const pw = W * 0.5;
  const ph = deviceHeight("iphone", frame, pw);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.14 + ph / 2);
  ctx.rotate((-9 * Math.PI) / 180);
  drawDevice(ctx, "iphone", frame, screen, -pw / 2, -ph / 2, pw, look);
  ctx.restore();
}

/** A device's outer height for an outer width. */
function deviceHeight(device: DeviceClass, frame: FrameId, width: number): number {
  const g = GEOMETRY[device];
  const sw = width / outerScale(device, frame);
  return sw * g.aspect + 2 * framePad(device, frame) * sw;
}

/** A device's outer height against its outer width (portrait). */
const deviceRatio = (device: DeviceClass, frame: FrameId) => deviceHeight(device, frame, 1000) / 1000;

const sizeOf = (d: Drawable) => ({ w: "naturalWidth" in d ? d.naturalWidth : d.width, h: "naturalHeight" in d ? d.naturalHeight : d.height });

/** A landscape screenshot turned a quarter clockwise, to stand in a portrait device that is then laid on its side. */
const TURNED = new WeakMap<object, HTMLCanvasElement>();
function turnedImage(d: Drawable): Drawable {
  const hit = TURNED.get(d);
  if (hit) return hit;
  const { w, h } = sizeOf(d);
  const c = document.createElement("canvas");
  c.width = h;
  c.height = w;
  const x = c.getContext("2d");
  if (!x) return d;
  x.translate(h, 0);
  x.rotate(Math.PI / 2);
  x.drawImage(d as CanvasImageSource, 0, 0, w, h);
  TURNED.set(d, c);
  return c;
}

/**
 * A layout's unit for a shot: a thousandth of its height. A landscape shot's is scaled up toward a
 * portrait shot's own, so words and pieces read the same size on the store either way round.
 */
export function unitOf(w: number, h: number, device: DeviceClass) {
  if (w <= h) return h / 1000;
  return (h / 1000) * Math.min(GEOMETRY[device].aspect, 2);
}

/* ---------- the shot ---------- */

export function renderShot(ctx: Ctx, input: RenderInput, scratch?: ExportGrain) {
  const { w, h, device, style, copy, image } = input;
  const land = w > h;
  // "Words beside" is a landscape layout; a portrait shot lays it out as "Headline on top".
  const layout = !land && input.layout === "side" ? "top" : input.layout;
  const frame = input.frame ?? style.frame;
  const free = layout === "free";
  const tp = free ? { ...DEFAULT_TEXT, ...input.text } : null;
  const bg = resolveBackground(style, input.background);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  paintBackground(ctx, w, h, bg, input.seed, scratch);

  const family = fontById(style.font).css;
  const rtl = RTL.has(input.locale);
  ctx.direction = rtl ? "rtl" : "ltr";

  const ipad = device === "ipad";
  // One unit: a thousandth of the height, so a layout holds across every size of a class (a landscape
  // shot's is larger, so its words stand as tall on the store as a portrait shot's).
  const u = unitOf(w, h, device);
  const side = land && layout === "side";
  const margin = w * (ipad ? 0.07 : 0.075);
  const textW = tp ? tp.w * w : side ? w * 0.38 : w - 2 * margin;
  const statement = layout === "statement";
  const titleSize = (tp ? tp.size : statement ? 62 : ipad ? 44 : 41) * u;
  const subSize = (tp ? tp.sub : statement ? 21 : ipad ? 17.5 : 16) * u;
  const tracking = style.tracking ?? (style.font === "mono" ? -0.04 : -0.028);
  const align: CanvasTextAlign = tp ? tp.align : style.align !== "center" && !statement ? ((style.align === "left") !== rtl ? "left" : "right") : "center";
  const tx = tp ? tp.x * w : side ? (align === "center" ? margin + textW / 2 : align === "left" ? margin : margin + textW) : align === "center" ? w / 2 : align === "left" ? margin : w - margin;
  const subWeight = style.subWeight ?? 500;

  const headline = style.case === "upper" ? copy.title.trim().toLocaleUpperCase(input.locale) : copy.title.trim();
  const title = headline ? fit(ctx, headline, family, style.weight, titleSize, textW, statement || free ? 6 : side ? 4 : 3, style.leading ?? 1.06) : null;
  const sub = copy.subtitle.trim() ? fit(ctx, copy.subtitle.trim(), family, subWeight, subSize, textW * (free ? 1 : statement ? 0.86 : 0.94), free ? 6 : 3, 1.32) : null;
  const gap = (tp ? Math.max(8, tp.sub * 0.62) : 14) * u;
  const label = copy.eyebrow?.trim() ?? "";
  const labelH = (statement ? 34 : 29) * u;
  const labelGap = 17 * u;
  const em: Emphasis = { color: style.accent ?? DEFAULT_ACCENT, marker: style.emphasis === "marker", underline: style.emphasis === "underline", italic: style.emphasis === "italic", rtl };
  const textH = (label ? labelH + labelGap : 0) + (title ? title.lines.length * title.lineHeight : 0) + (title && sub ? gap : 0) + (sub ? sub.lines.length * sub.lineHeight : 0);
  const drawText = (top: number) => {
    // The words' colour follows what is actually behind them: a gradient or grain can be light at
    // the top and dark at the foot, so the block's own patch of the background decides.
    const onDark = style.ink === "auto" ? (bg.kind === "solid" ? bg.dark : patchIsDark(ctx, w, h, top, textH, bg.dark)) : style.ink === "light";
    const own = hex(input.color) ?? hex(style.color);
    const ink = own ?? (onDark ? "#ffffff" : "#141414");
    const soft = hex(style.subColor) ?? (own ? `${own}c7` : onDark ? "rgba(255,255,255,0.78)" : "rgba(20,20,20,0.64)");
    if (textH > 0) note(ctx, input.hits, "text", align === "center" ? tx - textW / 2 : align === "left" ? tx : tx - textW, top, textW, textH, undefined, { text: { x: tx / w, y: top / h, w: textW / w, size: titleSize / u, sub: subSize / u, align: align as TextPlace["align"] } });
    let y = top;
    if (label) {
      // The label: a pill in the words' own colour, washed out, on the same edge as the headline.
      const fs = labelH * 0.46;
      ctx.font = `600 ${fs}px ${family}`;
      const pw = Math.min(textW, ctx.measureText(label).width + labelH * 0.9);
      const px = align === "center" ? tx - pw / 2 : align === "left" ? tx : tx - pw;
      roundRect(ctx, px, y, pw, labelH, labelH * (style.label === "outline" ? 0.24 : 0.42));
      if (style.label === "outline") {
        ctx.strokeStyle = em.color;
        ctx.lineWidth = Math.max(1, labelH * 0.045);
        ctx.stroke();
      } else {
        ctx.fillStyle = onDark ? "rgba(255,255,255,0.16)" : "rgba(20,20,20,0.07)";
        ctx.fill();
      }
      ctx.fillStyle = style.label === "outline" ? em.color : ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, px + pw / 2, y + labelH / 2 + fs * 0.04, pw - labelH * 0.5);
      y += labelH + labelGap;
    }
    if (title) {
      drawBlock(ctx, title, family, style.weight, tx, y, align, ink, tracking, em);
      y += title.lines.length * title.lineHeight + gap;
    }
    if (sub) drawBlock(ctx, sub, family, subWeight, tx, y, align, soft, -0.012);
  };

  const place = input.place ?? NO_PLACE;
  const look: DeviceLook = { shadow: style.shadow ? style.shadowKind ?? "soft" : false, onDark: bg.dark, accent: style.accent ?? DEFAULT_ACCENT };
  /** The device's box on the shot for a box width: a portrait device, or one on its side in landscape. */
  const boxH = (width: number) => (land ? width / deviceRatio(device, frame) : deviceHeight(device, frame, width));
  /**
   * The device, with everything that belongs to it: the glow behind, a second device, the pop-out.
   * It fills a box `w0` wide at (x0, y): in landscape a device on its side when the screenshot is
   * landscape, otherwise standing up in the box; on iPad without an iPad screenshot, an iPhone as
   * tall as the box, rather than a phone screen squeezed into a tablet.
   */
  const dev = (x0: number, y: number, w0: number, img: Drawable | null = image, tall = false) => {
    const drawn = input.frameDevice ?? device;
    const turned = land && !!img && sizeOf(img).w > sizeOf(img).h;
    // A portrait screenshot on a landscape shot stands up; where the layout centres it, it may stand
    // taller than the box, as tall as the shot allows.
    const height = land && !turned && tall ? h * 0.84 : boxH(w0);
    if (height !== boxH(w0)) y -= (height - boxH(w0)) / 2;
    const r = deviceRatio(drawn, frame);
    // The drawn device's portrait width, fitted inside the box.
    const pw = turned ? Math.min(height, w0 / r) : Math.min(height, w0 * r) / r;
    const shown = turned && img ? turnedImage(img) : img;
    const cx = x0 + w0 / 2 + place.x * w;
    const cy = y + height / 2 + place.y * h;
    const parent = input.hits ? ctx.getTransform() : undefined;
    const one = (k: number, pic: Drawable | null) => {
      if (turned) ctx.rotate(-Math.PI / 2);
      const ww = pw * k;
      const hh = deviceHeight(drawn, frame, ww);
      return { ...drawDevice(ctx, drawn, frame, pic, -ww / 2, -hh / 2, ww, look), x: -ww / 2, y: -hh / 2, w: ww, h: hh };
    };
    ctx.save();
    ctx.translate(cx, cy);
    if (style.glow && style.glow !== "none") {
      const rr = Math.max(w0, height) * 0.95 * place.scale;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rr);
      const a = style.glow === "strong" ? 0.55 : style.glow === "tint" ? 0.6 : 0.3;
      const tint = style.glow === "tint" ? hex(style.accent) ?? DEFAULT_ACCENT : "#ffffff";
      g.addColorStop(0, `${tint}${Math.round(a * 255).toString(16).padStart(2, "0")}`);
      g.addColorStop(1, `${tint}00`);
      ctx.fillStyle = g;
      ctx.fillRect(-rr, -rr, 2 * rr, 2 * rr);
    }
    ctx.rotate((place.rotate * Math.PI) / 180);
    ctx.scale(place.scale, place.scale);
    if (input.back) {
      // The second device: smaller, behind, leaning away, a little dimmed so the first reads as nearer.
      const sd = input.back === "left" ? -1 : 1;
      ctx.save();
      ctx.translate(sd * w0 * 0.4, height * 0.035);
      ctx.rotate((sd * 7 * Math.PI) / 180);
      const back = input.backImage ?? null;
      const bd = one(0.84, turned && back && sizeOf(back).w > sizeOf(back).h ? turnedImage(back) : turned ? null : back);
      ctx.fillStyle = bg.dark ? "rgba(0,0,0,0.3)" : "rgba(0,0,0,0.14)";
      roundRect(ctx, bd.x, bd.y, bd.w, bd.h, GEOMETRY[drawn].radius * bd.w);
      ctx.fill();
      ctx.restore();
    }
    const bw = turned ? deviceHeight(drawn, frame, pw) : pw;
    const bh = turned ? pw : deviceHeight(drawn, frame, pw);
    note(ctx, input.hits, "device", -bw / 2, -bh / 2, bw, bh, parent);
    const d = one(1, shown);
    // The screen inside it: where a template's real screens are cut to fit.
    note(ctx, input.hits, "screen", d.sx, d.sy, d.sw, d.sh, parent);
    if (shown) (input.pops ?? []).forEach((pop, i) => {
      const rc = drawPop(ctx, shown, pop, d, bg.dark);
      if (rc) note(ctx, input.hits, `pop:${i}`, rc.x, rc.y, rc.w, rc.h, undefined, { screen: { w: d.sw, h: d.sh } });
    });
    ctx.restore();
  };

  // How wide the device's box is in the layouts that run it off an edge: narrower on its side, so
  // a landscape shot keeps room for the words.
  const wide = (portrait: number) => w * (land ? 0.6 : portrait);
  if (free) {
    // Placed by hand: the device on the shot's centre at four fifths of its width (its place moves it from there), the words where they are put.
    drawText(tp!.y * h);
    if (!input.bare) {
      const dw = w * (land ? 0.56 : 0.8);
      dev((w - dw) / 2, (h - boxH(dw)) / 2, dw, image, true);
    }
  } else if (statement) {
    drawText((h - textH) / 2);
  } else if (side) {
    // Words beside: the words in a column on the left, the device in the rest, both centred down the shot.
    drawText((h - textH) / 2);
    const dw = Math.min(w * 0.56, h * 0.84 * deviceRatio(device, frame));
    const left = margin + textW + w * 0.03;
    dev(left + (w - margin * 0.7 - left - dw) / 2, (h - boxH(dw)) / 2, dw, image, true);
  } else if (layout === "top") {
    const top = (ipad ? 62 : 70) * u;
    drawText(top);
    const dw = wide(ipad ? 0.8 : 0.81);
    dev((w - dw) / 2, Math.max(top + textH + 44 * u, h * 0.2), dw);
  } else if (layout === "bottom") {
    const dw = wide(ipad ? 0.8 : 0.81);
    const dh = boxH(dw);
    const bottom = h - (ipad ? 60 : 68) * u - textH - 46 * u;
    dev((w - dw) / 2, Math.min(bottom - dh, h * 0.8 - dh), dw);
    drawText(h - (ipad ? 60 : 68) * u - textH);
  } else if (layout === "full") {
    const top = (ipad ? 56 : 62) * u;
    drawText(top);
    const room = h - (top + textH + 40 * u) - 48 * u;
    const dwByH = room / (boxH(1000) / 1000);
    const dw = Math.min(w * 0.84, dwByH);
    dev((w - dw) / 2, top + textH + 40 * u, dw);
  } else if (layout === "tilt") {
    const top = (ipad ? 62 : 70) * u;
    drawText(top);
    const dw = wide(ipad ? 0.78 : 0.8);
    const lift = land ? boxH(dw) : dw;
    const y = Math.max(top + textH + 70 * u, h * 0.24);
    ctx.save();
    ctx.translate(w / 2, y + lift);
    ctx.rotate((-8 * Math.PI) / 180);
    dev(-dw / 2 + w * 0.04, -lift, dw);
    ctx.restore();
  } else {
    // A panorama: one device shared by two neighbours, centred on the edge between them.
    const top = (ipad ? 62 : 70) * u;
    drawText(top);
    const dw = wide(ipad ? 0.8 : 0.84);
    const y = Math.max(top + textH + 48 * u, h * 0.25);
    dev(layout === "pan-right" ? w - dw / 2 : -dw / 2, y, dw);
  }

  for (const o of input.overlays ?? []) drawOverlay(ctx, o, w, h, family, { ...style, color: input.color ?? style.color }, bg.dark, input);
  ctx.restore();
}

/** Everything `renderShot` needs for one shot of a project: the canvas and the export build it the same way. */
export function shotInput(p: Project, i: number, device: DeviceClass, locale: string, image: (shotIndex: number, device: DeviceClass) => Drawable | null, picture?: (id: string) => Drawable | null): Omit<RenderInput, "w" | "h" | "mark"> {
  const shot = p.shots[i];
  // A panorama's second half shows the device it shares with the shot before it.
  const from = (shot.layout === "pan-left" || shot.prev) && i > 0 ? i - 1 : i;
  // A second device shows the neighbour's screen: the next shot's, or the one before the last.
  const neighbour = i + 1 < p.shots.length ? i + 1 : i - 1;
  return {
    device, locale, layout: layoutById(shot.layout).id, style: p.style, background: shot.background, copy: copyOf(p, shot.id, locale),
    image: image(from, device), seed: p.shots[from].id, place: shot.place, pops: shot.pops, overlays: shot.overlays,
    text: shot.text, bare: shot.bare, color: shot.color, frame: shot.frame, picture,
    back: shot.back, backImage: shot.back && neighbour >= 0 ? image(neighbour, device) : null,
    frameDevice: device === "ipad" && !p.shots[from].image.ipad && p.shots[from].image.iphone ? "iphone" : undefined,
  };
}

/* ---------- depth: the pop-out ---------- */

/** A band of the screen lifted off the device: the same pixels, larger, on a card with a shadow under it. */
function drawPop(ctx: Ctx, image: Drawable, pop: Pop, d: { sx: number; sy: number; sw: number; sh: number }, onDark: boolean) {
  const iw = "naturalWidth" in image ? image.naturalWidth : image.width;
  const ih = "naturalHeight" in image ? image.naturalHeight : image.height;
  if (!iw || !ih) return;
  // The screen shows the image covering it from the top; the band maps back through the same fit.
  const fit = Math.max(d.sw / iw, d.sh / ih);
  const size = Math.min(0.7, Math.max(0.06, pop.size));
  const at = Math.min(1 - size / 2, Math.max(size / 2, pop.at));
  const srcX = (iw - d.sw / fit) / 2;
  const srcY = ((at - size / 2) * d.sh) / fit;
  const srcW = d.sw / fit;
  const srcH = (size * d.sh) / fit;
  const cw = d.sw * pop.scale;
  const ch = (cw * srcH) / srcW;
  const cx = d.sx + d.sw / 2 + pop.side * d.sw * 0.16 - cw / 2;
  const cy = d.sy + at * d.sh - ch / 2;
  const r = d.sw * 0.055;
  ctx.save();
  ctx.shadowColor = onDark ? "rgba(0,0,0,0.75)" : "rgba(20,14,10,0.42)";
  ctx.shadowBlur = d.sw * 0.16;
  ctx.shadowOffsetY = d.sw * 0.07;
  ctx.fillStyle = "#0c0c0d";
  roundRect(ctx, cx, cy, cw, ch, r);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, cx, cy, cw, ch, r);
  ctx.clip();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, srcX, srcY, srcW, Math.min(srcH, ih - srcY), cx, cy, cw, ch);
  ctx.restore();
  // A light edge all round, so a dark band still parts from a dark screen under it.
  ctx.strokeStyle = "rgba(255,255,255,0.26)";
  ctx.lineWidth = Math.max(1, d.sw * 0.006);
  roundRect(ctx, cx, cy, cw, ch, r);
  ctx.stroke();
  return { x: cx, y: cy, w: cw, h: ch };
}

/* ---------- overlays ---------- */

/** Leaves along an arc on the left (from `from` to `to` degrees, 90 is straight down), mirrored for the right. */
function laurels(ctx: Ctx, r: number, leaves = 9, from = 118, to = 246) {
  for (const side of [1, -1]) {
    ctx.save();
    ctx.scale(side, 1);
    for (let i = 0; i < leaves; i++) {
      const t = i / (leaves - 1);
      // From the foot (below, just left of centre) round the left side to the tip above.
      const a = ((from + t * (to - from)) * Math.PI) / 180;
      const len = r * (0.4 - 0.16 * t);
      ctx.save();
      ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
      ctx.rotate(a + Math.PI / 2 - 0.62);
      ctx.beginPath();
      ctx.ellipse(len * 0.42, 0, len / 2, len * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

/** One upright sprig: leaves in pairs up a gently curved stem, `h` tall, opening to the right (or left with side -1). */
function sprig(ctx: Ctx, h: number, side: 1 | -1) {
  ctx.save();
  ctx.scale(side, 1);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const y = h / 2 - t * h;
    const x = -Math.sin(t * Math.PI * 0.9) * h * 0.12;
    const len = h * (0.24 - 0.08 * t);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s * 0.85 - 0.25);
      ctx.beginPath();
      ctx.ellipse(0, -len * 0.45, len * 0.19, len / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function star(ctx: Ctx, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.44 : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function heart(ctx: Ctx, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.9);
  ctx.bezierCurveTo(cx - r * 1.4, cy - r * 0.1, cx - r * 0.7, cy - r * 1.25, cx, cy - r * 0.45);
  ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.25, cx + r * 1.4, cy - r * 0.1, cx, cy + r * 0.9);
  ctx.fill();
}

/** A four-pointed sparkle. */
function sparkle(ctx: Ctx, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r);
  ctx.fill();
}

/** A tick, drawn as a stroke from the left arm to the right. */
function tick(ctx: Ctx, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.12, cy + r * 0.34);
  ctx.lineTo(cx + r * 0.48, cy - r * 0.34);
  ctx.stroke();
}

/** A card that floats over the shot: white, softly shadowed. */
function card(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, u: number, fill = "#ffffff") {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = 34 * u;
  ctx.shadowOffsetY = 12 * u;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function spacing(ctx: Ctx, px: number) {
  try {
    (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
  } catch {}
}

/** Faces a row of press names cycles through, so a list reads as different mastheads. */
const PRESS_FACES = ['700 1em ui-serif, Georgia, "Times New Roman", serif', '800 0.9em "Manrope", sans-serif', '700 0.92em ui-monospace, Menlo, Consolas, monospace', 'italic 600 1em ui-serif, Georgia, serif', '800 0.86em -apple-system, "Helvetica Neue", Arial, sans-serif'];
/** Colours for the faces row: initials on soft, distinct grounds. */
const FACES = [["#ffc1d6", "#4a0a08"], ["#ff0000", "#ffffff"], ["#ffd9cf", "#ff0000"], ["#ff0000", "#ffffff"], ["#4a0a08", "#ffc1d6"]] as const;
/** The faces row in one colour of its own: pale, full and deep cuts of it, the initials in whichever reads. */
const facesIn = (c: string) => [shade(c, 0.7), c, shade(c, 0.82), shade(c, -0.25), shade(c, -0.72)].map((bg) => [bg, luminance(bg) < 0.45 ? "#ffffff" : shade(c, -0.6)] as const);

function drawOverlay(ctx: Ctx, o: Overlay, w: number, h: number, family: string, style: Style, bgDark: boolean, input: RenderInput) {
  const u = unitOf(w, h, input.device ?? "iphone") * o.scale;
  const cx = o.x * w;
  const cy = o.y * h;
  const own = hex(o.color) ?? hex(style.color);
  // The piece's accent (stars, hearts, fills, rings): its own, else the set's for pieces, else its own colour, else the brand ramp.
  const tint = o.accent === BRAND_ACCENT ? undefined : hex(o.accent) ?? hex(style.pieces);
  const hue = tint ?? own;
  const accent = tint ?? hex(o.color) ?? hex(style.accent) ?? DEFAULT_ACCENT;
  // Pieces that sit straight on the ground read it; cards and chips bring their own.
  const onDark = style.ink === "auto" ? patchIsDark(ctx, w, h, cy - 30 * u, 60 * u, bgDark) : style.ink === "light";
  const ink = own ?? (onDark ? "#ffffff" : "#141414");
  const soft = onDark ? "rgba(255,255,255,0.72)" : "rgba(20,20,20,0.6)";
  const look = o.look ?? "";
  const parent = input.hits ? ctx.getTransform() : undefined;
  // The piece's own box round its centre, for the canvas to pick it up by.
  let box = { x: 0, y: 0, w: 0, h: 0 };
  const lines = o.text.split("\n").filter((l, i, a) => l.trim() || a.length === 1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((o.rotate * Math.PI) / 180);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "ltr";

  if (o.kind === "text") {
    const all = o.text.split("\n");
    const fs = 24 * u;
    const lh = fs * 1.22;
    ctx.textAlign = o.align ?? "center";
    ctx.fillStyle = ink;
    ctx.font = `${o.weight ?? 700} ${fs}px ${family}`;
    const total = all.length * lh + (o.sub ? fs * 0.95 : 0);
    all.forEach((l, i) => ctx.fillText(l, 0, -total / 2 + lh / 2 + i * lh));
    const mw = Math.max(fs, ...all.map((l) => ctx.measureText(l).width));
    box = { x: ctx.textAlign === "center" ? -mw / 2 : ctx.textAlign === "left" ? 0 : -mw, y: -total / 2, w: mw, h: total };
    if (o.sub) {
      ctx.font = `500 ${fs * 0.62}px ${family}`;
      ctx.globalAlpha = 0.78;
      ctx.fillText(o.sub, 0, total / 2 - fs * 0.3);
    }
  } else if (o.kind === "press" && look === "quote") {
    // A line from a review in the press, set like a pull quote, the masthead under it.
    const cw = 330 * u;
    const q = fit(ctx, `“${o.text.trim()}”`, 'ui-serif, Georgia, "Times New Roman", serif', 500, 25 * u, cw, 4, 1.25);
    const head = q.lines.length * q.lineHeight;
    const subH = o.sub ? 30 * u : 0;
    const total = head + subH;
    ctx.font = `italic 500 ${q.size}px ui-serif, Georgia, serif`;
    ctx.fillStyle = ink;
    q.lines.forEach((l, i) => ctx.fillText(textOf(l, q.joiner[i]), 0, -total / 2 + q.lineHeight * (i + 0.5)));
    if (o.sub) {
      ctx.font = `800 ${12.5 * u}px ${family}`;
      spacing(ctx, 2.2 * u);
      ctx.fillStyle = soft;
      ctx.fillText(o.sub.toUpperCase(), 0, total / 2 - 9 * u);
      spacing(ctx, 0);
    }
    box = { x: -cw / 2, y: -total / 2, w: cw, h: total };
  } else if (o.kind === "press") {
    // Mastheads: each line a row (or, as a strip, one row), names split by "|", each in a face of its own.
    const strip = look === "strip";
    const rows = (strip ? [o.text.replace(/\n/g, "|")] : o.text.split("\n")).map((r) => r.split("|").map((n) => n.trim()).filter(Boolean)).filter((r) => r.length);
    const fs = (strip ? 21 : 27) * u;
    const lh = fs * 1.5;
    const head = o.sub ? fs * 1.15 : 0;
    const total = head + rows.length * lh;
    ctx.fillStyle = ink;
    if (o.sub) {
      ctx.font = `500 ${fs * 0.5}px ${family}`;
      ctx.globalAlpha = 0.8;
      spacing(ctx, fs * 0.04);
      ctx.fillText(strip ? o.sub.toUpperCase() : o.sub, 0, -total / 2 + fs * 0.3);
      spacing(ctx, 0);
      ctx.globalAlpha = 1;
    }
    let n = 0;
    let widest = fs * 3;
    if (strip) ctx.globalAlpha = 0.86;
    rows.forEach((row, r) => {
      const y = -total / 2 + head + lh / 2 + r * lh;
      const fonts = row.map(() => PRESS_FACES[n++ % PRESS_FACES.length].replace(/([\d.]+)em/, (_, m) => `${Number(m) * fs}px`));
      const widths = row.map((name, i) => ((ctx.font = fonts[i]), ctx.measureText(name).width));
      const gapX = fs * (strip ? 1.1 : 0.8);
      const rowW = widths.reduce((a, b) => a + b, 0) + gapX * (row.length - 1);
      widest = Math.max(widest, rowW);
      let x = -rowW / 2;
      ctx.textAlign = "left";
      row.forEach((name, i) => {
        ctx.font = fonts[i];
        ctx.fillText(name, x, y);
        x += widths[i] + gapX;
      });
    });
    box = { x: -widest / 2, y: -total / 2, w: widest, h: total };
  } else if (o.kind === "picture") {
    const img = o.image ? input.picture?.(o.image) : null;
    const pw = 300 * u;
    box = { x: -pw / 2, y: -pw / 2, w: pw, h: pw };
    if (img) {
      const iw = "naturalWidth" in img ? img.naturalWidth : img.width;
      const ih = "naturalHeight" in img ? img.naturalHeight : img.height;
      if (iw && ih) {
        box = { x: -pw / 2, y: -(pw * ih) / iw / 2, w: pw, h: (pw * ih) / iw };
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, -pw / 2, -(pw * ih) / iw / 2, pw, (pw * ih) / iw);
      }
    } else if (input.guides) {
      // Nothing chosen yet: where a picture of yours would go. Never part of an export.
      ctx.strokeStyle = onDark ? "rgba(255,255,255,0.55)" : "rgba(20,20,20,0.4)";
      ctx.fillStyle = onDark ? "rgba(255,255,255,0.08)" : "rgba(20,20,20,0.04)";
      ctx.lineWidth = Math.max(1, 2 * u);
      ctx.setLineDash([9 * u, 7 * u]);
      roundRect(ctx, -pw / 2, -pw / 2, pw, pw, 26 * u);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = onDark ? "rgba(255,255,255,0.75)" : "rgba(20,20,20,0.55)";
      ctx.font = `600 ${19 * u}px "Manrope", sans-serif`;
      ctx.fillText(o.text || "Your picture", 0, 0, pw * 0.86);
    }
  } else if (o.kind === "laurel" && look === "side") {
    // A sprig either side of one line, the line under it smaller.
    const fs = 19 * u;
    ctx.font = `700 ${fs}px ${family}`;
    const tw = Math.min(w * 0.7, ctx.measureText(lines.join(" ")).width);
    ctx.font = `500 ${fs * 0.68}px ${family}`;
    const sw = o.sub ? Math.min(w * 0.7, ctx.measureText(o.sub).width) : 0;
    const inner = Math.max(tw, sw);
    const sh = fs * (o.sub ? 3.1 : 2.4);
    ctx.fillStyle = ink;
    for (const s of [-1, 1] as const) {
      ctx.save();
      ctx.translate(s * (inner / 2 + fs * 0.95), 0);
      sprig(ctx, sh, s === -1 ? 1 : -1);
      ctx.restore();
    }
    const top = o.sub ? -fs * 0.45 : 0;
    ctx.font = `700 ${fs}px ${family}`;
    ctx.fillText(lines.join(" "), 0, top, w * 0.7);
    if (o.sub) {
      ctx.font = `500 ${fs * 0.68}px ${family}`;
      ctx.globalAlpha = 0.75;
      ctx.fillText(o.sub, 0, fs * 0.8, w * 0.7);
    }
    box = { x: -inner / 2 - fs * 1.6, y: -sh / 2, w: inner + fs * 3.2, h: sh };
  } else if (o.kind === "laurel") {
    // Laurels round the words: plain, with a row of stars over them, or a full wreath with a big first line.
    const wreath = look === "wreath";
    const fs = (wreath ? 15 : 17) * u;
    const r = (wreath ? 58 : 50) * u;
    ctx.fillStyle = ink;
    box = { x: -r * 1.5, y: -r * 1.25, w: r * 3, h: r * (o.sub ? 2.75 : 2.5) };
    if (wreath) laurels(ctx, r, 12, 104, 262);
    else laurels(ctx, r);
    const ls = lines.slice(0, 3);
    if (wreath) {
      const big = 40 * u;
      ctx.font = `800 ${big}px ${family}`;
      const rest = ls.slice(1);
      const blockH = big + rest.length * fs * 1.2;
      ctx.fillText(ls[0] ?? "", 0, -blockH / 2 + big / 2, r * 1.3);
      ctx.font = `700 ${fs}px ${family}`;
      rest.forEach((l, i) => ctx.fillText(l, 0, -blockH / 2 + big + fs * 0.7 + i * fs * 1.2, r * 1.45));
    } else {
      const shift = look === "stars" ? r * 0.16 : 0;
      if (look === "stars") for (let i = 0; i < 5; i++) star(ctx, (i - 2) * r * 0.2, -r * 0.5, r * 0.075);
      ctx.font = `700 ${fs}px ${family}`;
      ls.forEach((l, i) => ctx.fillText(l, 0, shift + (i - (ls.length - 1) / 2) * fs * 1.16, r * 1.45));
    }
    if (o.sub) {
      ctx.font = `500 ${fs * 0.7}px ${family}`;
      ctx.globalAlpha = 0.75;
      ctx.fillText(o.sub, 0, r * 1.25, r * 3);
    }
  } else if (o.kind === "award") {
    const metal = hue ?? (look === "medal" ? "#ff0000" : accent);
    const dark = hue ? shade(metal, -0.3) : look === "medal" ? "#4a0a08" : shade(metal, -0.3);
    const words = lines.slice(0, 3);
    if (look === "medal") {
      // A round medal on two ribbon tails, the award on its face, a line under it.
      const R = 52 * u;
      ctx.fillStyle = dark;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * R * 0.15, R * 0.4);
        ctx.lineTo(s * R * 0.72, R * 0.4);
        ctx.lineTo(s * R * 0.55, R * 1.55);
        ctx.lineTo(s * R * 0.34, R * 1.32);
        ctx.lineTo(s * R * 0.12, R * 1.5);
        ctx.closePath();
        ctx.fill();
      }
      const g = ctx.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0, hue ? shade(metal, 0.35) : "#ffc1d6");
      g.addColorStop(0.45, hue ? metal : "#ff0000");
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${16 * u}px ${family}`;
      words.forEach((l, i) => ctx.fillText(l, 0, (i - (words.length - 1) / 2) * 18 * u, R * 1.4));
      let bottom = R * 1.55;
      if (o.sub) {
        ctx.fillStyle = ink;
        ctx.font = `700 ${15 * u}px ${family}`;
        ctx.fillText(o.sub, 0, R * 1.95, w * 0.7);
        bottom = R * 2.15;
      }
      box = { x: -R * 1.1, y: -R, w: R * 2.2, h: R + bottom };
      if (o.sub) {
        const sw = ctx.measureText(o.sub).width;
        if (sw > box.w) box = { ...box, x: -sw / 2, w: sw };
      }
    } else if (look === "rosette") {
      // A scalloped seal with the words on it.
      const R = 56 * u;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.2)";
      ctx.shadowBlur = 18 * u;
      ctx.shadowOffsetY = 6 * u;
      ctx.fillStyle = metal;
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const rr = R * (1 + 0.06 * Math.cos(a * 16));
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1.8 * u;
      ctx.setLineDash([4 * u, 4 * u]);
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = luminance(metal) < 0.5 ? "#ffffff" : "#141414";
      ctx.font = `800 ${18 * u}px ${family}`;
      words.forEach((l, i) => ctx.fillText(l, 0, (i - (words.length - 1) / 2) * 20 * u, R * 1.4));
      box = { x: -R * 1.06, y: -R * 1.06, w: R * 2.12, h: R * 2.12 };
    } else if (look === "ribbon") {
      // A banner: a band with the words, its ends folded behind and notched.
      const fs = 19 * u;
      ctx.font = `800 ${fs}px ${family}`;
      const tw = Math.min(w * 0.8, ctx.measureText(words.join(" ")).width);
      const bw = tw + fs * 2.4;
      const bh = fs * 2.3;
      ctx.fillStyle = dark;
      for (const s of [-1, 1]) {
        const x0 = s * (bw / 2 - fs * 0.6);
        const x1 = s * (bw / 2 + fs * 1.6);
        ctx.beginPath();
        ctx.moveTo(x0, -bh / 2 + fs * 0.55);
        ctx.lineTo(x1, -bh / 2 + fs * 0.55);
        ctx.lineTo(x1 - s * fs * 0.7, fs * 0.55 + fs * 0.1);
        ctx.lineTo(x1, bh / 2 + fs * 0.55);
        ctx.lineTo(x0, bh / 2 + fs * 0.55);
        ctx.closePath();
        ctx.fill();
      }
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.18)";
      ctx.shadowBlur = 10 * u;
      ctx.shadowOffsetY = 4 * u;
      ctx.fillStyle = metal;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.restore();
      ctx.fillStyle = luminance(metal) < 0.5 ? "#ffffff" : "#141414";
      ctx.fillText(words.join(" "), 0, fs * 0.05, w * 0.8);
      box = { x: -bw / 2 - fs * 1.6, y: -bh / 2, w: bw + fs * 3.2, h: bh + fs * 0.6 };
    } else if (look === "trophy") {
      // A cup over the award, the line under it.
      const s = 30 * u;
      ctx.save();
      ctx.translate(0, -s * 1.5);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, -s * 0.8);
      ctx.lineTo(s * 0.7, -s * 0.8);
      ctx.bezierCurveTo(s * 0.7, s * 0.1, s * 0.4, s * 0.35, s * 0.12, s * 0.42);
      ctx.lineTo(s * 0.12, s * 0.7);
      ctx.lineTo(s * 0.42, s * 0.8);
      ctx.lineTo(s * 0.42, s * 0.98);
      ctx.lineTo(-s * 0.42, s * 0.98);
      ctx.lineTo(-s * 0.42, s * 0.8);
      ctx.lineTo(-s * 0.12, s * 0.7);
      ctx.lineTo(-s * 0.12, s * 0.42);
      ctx.bezierCurveTo(-s * 0.4, s * 0.35, -s * 0.7, s * 0.1, -s * 0.7, -s * 0.8);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = s * 0.11;
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sd * s * 0.7, -s * 0.4, s * 0.3, sd < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sd < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = ink;
      ctx.font = `800 ${20 * u}px ${family}`;
      words.forEach((l, i) => ctx.fillText(l, 0, i * 23 * u, w * 0.8));
      const mw = Math.max(s * 2.2, ...words.map((l) => ctx.measureText(l).width));
      let bottom = (words.length - 1) * 23 * u + 12 * u;
      if (o.sub) {
        ctx.font = `500 ${14 * u}px ${family}`;
        ctx.fillStyle = soft;
        ctx.fillText(o.sub, 0, bottom + 14 * u, w * 0.8);
        bottom += 26 * u;
      }
      box = { x: -mw / 2, y: -s * 2.6, w: mw, h: s * 2.6 + bottom };
    } else {
      // A plaque: a double keyline round the award.
      const fs = 20 * u;
      ctx.font = `800 ${fs}px ${family}`;
      const tw = Math.max(...words.map((l) => ctx.measureText(l).width));
      ctx.font = `500 ${fs * 0.62}px ${family}`;
      const sw = o.sub ? ctx.measureText(o.sub).width : 0;
      const pw = Math.min(w * 0.86, Math.max(tw, sw) + fs * 2.6);
      const ph = fs * 1.9 + (words.length - 1) * fs * 1.15 + (o.sub ? fs * 1.15 : 0);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2 * u;
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, fs * 0.5);
      ctx.stroke();
      ctx.lineWidth = 1 * u;
      roundRect(ctx, -pw / 2 + 5 * u, -ph / 2 + 5 * u, pw - 10 * u, ph - 10 * u, fs * 0.35);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = `800 ${fs}px ${family}`;
      const top = -ph / 2 + fs * 0.95;
      words.forEach((l, i) => ctx.fillText(l, 0, top + i * fs * 1.15, pw - fs));
      if (o.sub) {
        ctx.font = `500 ${fs * 0.62}px ${family}`;
        ctx.fillStyle = soft;
        ctx.fillText(o.sub, 0, ph / 2 - fs * 0.85, pw - fs);
      }
      box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
    }
  } else if (o.kind === "stars" && look === "pill") {
    // A white pill: five stars and the score.
    const fs = 18 * u;
    ctx.font = `800 ${fs}px ${family}`;
    const sw = ctx.measureText(o.text).width;
    const r = 8 * u;
    const ph = fs * 2.1;
    const pw = r * 2.25 * 5 + sw + fs * 1.6;
    card(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42, u * 0.5);
    ctx.fillStyle = tint ?? "#ff0000";
    const x0 = -pw / 2 + fs * 0.7 + r;
    for (let i = 0; i < 5; i++) star(ctx, x0 + i * r * 2.25, 0, r);
    ctx.fillStyle = "#141414";
    ctx.textAlign = "left";
    ctx.fillText(o.text, x0 + 4.6 * r * 2.25 - r + fs * 0.4 + r * 0.2, fs * 0.05);
    box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
  } else if (o.kind === "stars" && look === "score") {
    // The score set big, the stars under it, the count under them.
    const fs = 76 * u;
    ctx.fillStyle = ink;
    ctx.font = `800 ${fs}px ${family}`;
    spacing(ctx, -fs * 0.03);
    ctx.fillText(o.text, 0, -fs * 0.28);
    const mw = Math.max(ctx.measureText(o.text).width, 150 * u);
    spacing(ctx, 0);
    const r = 11 * u;
    ctx.fillStyle = hue ?? (onDark ? "#ffc1d6" : "#ff0000");
    for (let i = 0; i < 5; i++) star(ctx, (i - 2) * r * 2.35, fs * 0.36, r);
    let bottom = fs * 0.36 + r;
    if (o.sub) {
      ctx.fillStyle = soft;
      ctx.font = `600 ${15 * u}px ${family}`;
      ctx.fillText(o.sub, 0, bottom + 18 * u, w * 0.8);
      bottom += 30 * u;
    }
    box = { x: -mw / 2, y: -fs * 0.78, w: mw, h: fs * 0.78 + bottom };
  } else if (o.kind === "stars" && look === "card") {
    // A ratings card: the score on the left, the spread of stars on the right.
    const cw = 320 * u;
    const chh = 132 * u;
    card(ctx, -cw / 2, -chh / 2, cw, chh, 24 * u, u);
    ctx.fillStyle = "#141414";
    ctx.font = `800 ${52 * u}px ${family}`;
    ctx.fillText(o.text, -cw / 2 + 64 * u, -10 * u);
    ctx.font = `600 ${12 * u}px ${family}`;
    ctx.fillStyle = "rgba(20,20,20,0.55)";
    ctx.fillText("out of 5", -cw / 2 + 64 * u, 26 * u);
    const shares = [0.86, 0.09, 0.03, 0.01, 0.01];
    const bx = -cw / 2 + 140 * u;
    const bwid = cw / 2 - 22 * u - bx;
    shares.forEach((v, i) => {
      const y = -chh / 2 + 22 * u + i * 13.5 * u;
      ctx.fillStyle = "rgba(20,20,20,0.5)";
      for (let k = 0; k < 5 - i; k++) star(ctx, bx - 8 * u - k * 7.5 * u, y, 3.4 * u);
      ctx.fillStyle = "rgba(20,20,20,0.1)";
      roundRect(ctx, bx, y - 2.6 * u, bwid, 5.2 * u, 2.6 * u);
      ctx.fill();
      ctx.fillStyle = "#141414";
      roundRect(ctx, bx, y - 2.6 * u, Math.max(5.2 * u, bwid * v), 5.2 * u, 2.6 * u);
      ctx.fill();
    });
    if (o.sub) {
      ctx.fillStyle = "rgba(20,20,20,0.55)";
      ctx.font = `600 ${12.5 * u}px ${family}`;
      ctx.textAlign = "right";
      ctx.fillText(o.sub, cw / 2 - 22 * u, chh / 2 - 18 * u, cw - 160 * u);
    }
    box = { x: -cw / 2, y: -chh / 2, w: cw, h: chh };
  } else if (o.kind === "stars") {
    // A row of stars (or hearts) with the line under it.
    const hearts = look === "hearts";
    const r = 11 * u;
    ctx.fillStyle = hue ?? (hearts ? "#ff0000" : onDark ? "#ffc1d6" : "#ff0000");
    for (let i = 0; i < 5; i++) (hearts ? heart : star)(ctx, (i - 2) * r * 2.35, 0, r);
    box = { x: -r * 5.9, y: -r * 1.2, w: r * 11.8, h: r * (o.text ? 4.6 : 2.4) };
    if (o.text) {
      ctx.fillStyle = ink;
      ctx.font = `600 ${15 * u}px ${family}`;
      const tw = Math.min(w * 0.8, ctx.measureText(o.text).width);
      if (tw > box.w) box = { ...box, x: -tw / 2, w: tw };
      ctx.fillText(o.text, 0, r * 2.6, w * 0.8);
    }
  } else if (o.kind === "stat") {
    if (look === "trio") {
      const nums = o.text.replace(/\n/g, "|").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 4);
      const labels = (o.sub ?? "").split("|").map((s) => s.trim());
      const col = 112 * u;
      const total = col * nums.length;
      nums.forEach((n, i) => {
        const x = -total / 2 + col * (i + 0.5);
        ctx.fillStyle = ink;
        ctx.font = `800 ${34 * u}px ${family}`;
        ctx.fillText(n, x, -10 * u, col - 10 * u);
        ctx.fillStyle = soft;
        ctx.font = `600 ${12.5 * u}px ${family}`;
        ctx.fillText(labels[i] ?? "", x, 22 * u, col - 8 * u);
        if (i) {
          ctx.fillStyle = onDark ? "rgba(255,255,255,0.22)" : "rgba(20,20,20,0.14)";
          ctx.fillRect(x - col / 2 - 0.6 * u, -26 * u, 1.2 * u, 56 * u);
        }
      });
      box = { x: -total / 2, y: -34 * u, w: total, h: 68 * u };
    } else if (look === "avatars") {
      // Five faces in a row, overlapping, the line under them.
      const r = 21 * u;
      const step = r * 1.45;
      const n = 5;
      const letters = "AMJSK";
      const faces = tint ? facesIn(tint) : FACES;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * step;
        ctx.fillStyle = onDark ? "#141414" : "#ffffff";
        ctx.beginPath();
        ctx.arc(x, -14 * u, r + 3 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = faces[i][0];
        ctx.beginPath();
        ctx.arc(x, -14 * u, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = faces[i][1];
        ctx.font = `800 ${r * 0.85}px ${family}`;
        ctx.fillText(letters[i], x, -14 * u + r * 0.05);
      }
      ctx.fillStyle = ink;
      ctx.font = `700 ${17 * u}px ${family}`;
      ctx.fillText(o.text, 0, r + 14 * u, w * 0.8);
      const tw = Math.max(step * (n - 1) + r * 2, Math.min(w * 0.8, ctx.measureText(o.text).width));
      box = { x: -tw / 2, y: -14 * u - r - 3 * u, w: tw, h: r * 2 + 44 * u };
    } else if (look === "ring") {
      // A ring filled to the number in it.
      const R = 48 * u;
      const pct = Math.max(0, Math.min(100, Number.parseFloat(o.text) || 0)) / 100;
      ctx.lineWidth = 11 * u;
      ctx.lineCap = "round";
      ctx.strokeStyle = onDark ? "rgba(255,255,255,0.16)" : "rgba(20,20,20,0.09)";
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = `800 ${25 * u}px ${family}`;
      ctx.fillText(o.text, 0, 1 * u, R * 1.5);
      let bottom = R + 6 * u;
      if (o.sub) {
        ctx.font = `600 ${15 * u}px ${family}`;
        ctx.fillStyle = soft;
        ctx.fillText(o.sub, 0, R + 30 * u, w * 0.8);
        bottom = R + 42 * u;
      }
      box = { x: -R - 6 * u, y: -R - 6 * u, w: R * 2 + 12 * u, h: R + 6 * u + bottom };
    } else if (look === "streak") {
      // A flame beside the count.
      const s = 34 * u;
      ctx.font = `800 ${54 * u}px ${family}`;
      const nw = ctx.measureText(o.text).width;
      ctx.font = `600 ${15 * u}px ${family}`;
      const sw = o.sub ? ctx.measureText(o.sub).width : 0;
      const tw = Math.max(nw, sw);
      const total = s * 1.5 + 12 * u + tw;
      const fx = -total / 2 + s * 0.75;
      const g = ctx.createLinearGradient(0, -s, 0, s);
      g.addColorStop(0, hue ?? "#ffc1d6");
      g.addColorStop(1, hue ? shade(hue, -0.3) : "#ff0000");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(fx, -s);
      ctx.bezierCurveTo(fx + s * 0.25, -s * 0.45, fx + s * 0.8, -s * 0.2, fx + s * 0.72, s * 0.35);
      ctx.bezierCurveTo(fx + s * 0.65, s * 0.85, fx + s * 0.25, s, fx, s);
      ctx.bezierCurveTo(fx - s * 0.4, s, fx - s * 0.72, s * 0.7, fx - s * 0.7, s * 0.3);
      ctx.bezierCurveTo(fx - s * 0.68, -s * 0.1, fx - s * 0.35, -s * 0.25, fx - s * 0.3, -s * 0.55);
      ctx.bezierCurveTo(fx - s * 0.05, -s * 0.4, fx + s * 0.02, -s * 0.7, fx, -s);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.ellipse(fx, s * 0.5, s * 0.22, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      const tx = fx + s * 0.75 + 12 * u;
      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.font = `800 ${54 * u}px ${family}`;
      ctx.fillText(o.text, tx, o.sub ? -9 * u : 2 * u);
      if (o.sub) {
        ctx.font = `600 ${15 * u}px ${family}`;
        ctx.fillStyle = soft;
        ctx.fillText(o.sub, tx, 27 * u);
      }
      box = { x: -total / 2, y: -s, w: total, h: s * 2 };
    } else {
      // A big number (or a chart rank, the # small and raised), what it counts under it.
      const rank = look === "rank";
      const fs = (rank ? 92 : 72) * u;
      ctx.fillStyle = rank ? hue ?? accent : ink;
      ctx.font = `800 ${fs}px ${family}`;
      spacing(ctx, -fs * 0.035);
      let text = o.text;
      let nw = ctx.measureText(text).width;
      if (rank && text.startsWith("#")) {
        text = text.slice(1);
        nw = ctx.measureText(text).width;
        ctx.font = `800 ${fs * 0.48}px ${family}`;
        const hw = ctx.measureText("#").width;
        ctx.textAlign = "right";
        ctx.fillText("#", -nw / 2 + hw * 0.1, -fs * 0.52);
        ctx.font = `800 ${fs}px ${family}`;
        ctx.textAlign = "center";
      }
      ctx.fillText(text, 0, -fs * 0.24);
      spacing(ctx, 0);
      let bottom = fs * 0.24;
      if (o.sub) {
        ctx.fillStyle = soft;
        ctx.font = `600 ${17 * u}px ${family}`;
        ctx.fillText(o.sub, 0, fs * 0.36, w * 0.8);
        bottom = fs * 0.36 + 14 * u;
      }
      const sw = o.sub ? Math.min(w * 0.8, ctx.measureText(o.sub).width) : 0;
      const mw = Math.max(nw * 1.15, sw);
      box = { x: -mw / 2, y: -fs * 0.72, w: mw, h: fs * 0.72 + bottom };
    }
  } else if (o.kind === "chip" && (look === "burst" || look === "sticker" || look === "tag")) {
    const fill = hue ?? (look === "tag" ? "#ffc1d6" : accent);
    const words = lines.slice(0, 3);
    const fg = luminance(fill) < 0.45 ? "#ffffff" : "#141414";
    if (look === "burst") {
      // A starburst, the words stacked on it.
      const R = 58 * u;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.22)";
      ctx.shadowBlur = 16 * u;
      ctx.shadowOffsetY = 6 * u;
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const rr = i % 2 ? R * 0.84 : R;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = fg;
      const fs = words.length > 1 ? 22 * u : 24 * u;
      ctx.font = `900 ${fs}px ${family}`;
      words.forEach((l, i) => ctx.fillText(l, 0, (i - (words.length - 1) / 2) * fs * 1.02 + fs * 0.04, R * 1.45));
      box = { x: -R, y: -R, w: R * 2, h: R * 2 };
    } else if (look === "sticker") {
      // A die-cut sticker: a thick white edge round a coloured label.
      const fs = 22 * u;
      ctx.font = `900 ${fs}px ${family}`;
      const tw = Math.min(w * 0.8, Math.max(...words.map((l) => ctx.measureText(l).width)));
      const pw = tw + fs * 1.6;
      const ph = fs * 1.25 * words.length + fs * 0.9;
      const edge = 7 * u;
      card(ctx, -pw / 2 - edge, -ph / 2 - edge, pw + edge * 2, ph + edge * 2, ph * 0.3 + edge, u * 0.6);
      ctx.fillStyle = fill;
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.3);
      ctx.fill();
      ctx.fillStyle = fg;
      words.forEach((l, i) => ctx.fillText(l, 0, (i - (words.length - 1) / 2) * fs * 1.25 + fs * 0.05, pw - fs * 0.6));
      box = { x: -pw / 2 - edge, y: -ph / 2 - edge, w: pw + edge * 2, h: ph + edge * 2 };
    } else {
      // A price tag: pointed on the left, a punched hole.
      const fs = 22 * u;
      ctx.font = `800 ${fs}px ${family}`;
      const tw = Math.min(w * 0.8, ctx.measureText(words.join(" ")).width);
      const ph = fs * 2;
      const point = ph * 0.45;
      const pw = tw + fs * 1.4 + point;
      const x0 = -pw / 2;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.22)";
      ctx.shadowBlur = 14 * u;
      ctx.shadowOffsetY = 5 * u;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + point, -ph / 2);
      ctx.lineTo(pw / 2 - 8 * u, -ph / 2);
      ctx.quadraticCurveTo(pw / 2, -ph / 2, pw / 2, -ph / 2 + 8 * u);
      ctx.lineTo(pw / 2, ph / 2 - 8 * u);
      ctx.quadraticCurveTo(pw / 2, ph / 2, pw / 2 - 8 * u, ph / 2);
      ctx.lineTo(x0 + point, ph / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x0 + point * 0.75, 0, 4.5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = fg;
      ctx.fillText(words.join(" "), x0 + point + (pw - point) / 2, fs * 0.05, tw);
      box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
    }
  } else if (o.kind === "chip") {
    // A pill: filled (the default), outlined, glass, a status dot or a sparkle.
    const fs = 17 * u;
    ctx.font = `700 ${fs}px ${family}`;
    const ph = fs * 2.1;
    const lead = look === "dot" ? fs * 0.95 : look === "spark" ? fs * 1.15 : 0;
    const pw = Math.min(w * 0.9, ctx.measureText(o.text).width + ph * 0.95 + lead);
    box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
    let fg = "#141414";
    if (look === "outline") {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2 * u;
      roundRect(ctx, -pw / 2 + u, -ph / 2 + u, pw - 2 * u, ph - 2 * u, ph * 0.42);
      ctx.stroke();
      fg = ink;
    } else if (look === "glass") {
      ctx.fillStyle = onDark ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.6)";
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42);
      ctx.fill();
      ctx.strokeStyle = onDark ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.95)";
      ctx.lineWidth = 1.4 * u;
      ctx.stroke();
      fg = onDark ? "#ffffff" : "#141414";
    } else if (look === "spark") {
      const g = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
      g.addColorStop(0, hue ?? "#ff0000");
      g.addColorStop(1, hue ? shade(hue, 0.25) : "#ff0000");
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.22)";
      ctx.shadowBlur = ph * 0.5;
      ctx.shadowOffsetY = ph * 0.14;
      ctx.fillStyle = g;
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42);
      ctx.fill();
      ctx.restore();
      fg = "#ffffff";
      ctx.fillStyle = "#ffffff";
      sparkle(ctx, -pw / 2 + ph * 0.48 + fs * 0.3, 0, fs * 0.5);
    } else {
      const fill = look === "dot" ? "#ffffff" : hex(o.color) ?? "#ffffff";
      card(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42, ph / 68, fill);
      fg = luminance(fill) < 0.4 ? "#ffffff" : "#141414";
      if (look === "dot") {
        ctx.fillStyle = hue ?? accent;
        ctx.beginPath();
        ctx.arc(-pw / 2 + ph * 0.48 + fs * 0.2, 0, fs * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = fg;
    ctx.fillText(o.text, lead / 2, fs * 0.05, pw - ph * 0.5 - lead);
  } else if (o.kind === "platform") {
    if (look === "download") {
      // A plain button: an arrow and the words, in the ground's opposite.
      const fs = 18 * u;
      ctx.font = `700 ${fs}px ${family}`;
      const ph = fs * 2.7;
      const pw = Math.min(w * 0.9, ctx.measureText(o.text).width + ph * 1.35);
      const fill = own ?? (onDark ? "#ffffff" : "#111111");
      const fg = luminance(fill) < 0.4 ? "#ffffff" : "#111111";
      card(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42, u * 0.6, fill);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 2.2 * u;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const ax = -pw / 2 + ph * 0.55;
      ctx.beginPath();
      ctx.arc(ax, 0, fs * 0.62, 0, Math.PI * 2);
      ctx.moveTo(ax, -fs * 0.3);
      ctx.lineTo(ax, fs * 0.3);
      ctx.moveTo(ax - fs * 0.24, fs * 0.08);
      ctx.lineTo(ax, fs * 0.3);
      ctx.lineTo(ax + fs * 0.24, fs * 0.08);
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = "left";
      ctx.fillText(o.text, ax + fs * 0.95, fs * 0.05);
      box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
    } else if (look === "privacy") {
      // A shield with a tick, the words beside it.
      const fs = 18 * u;
      const s = 17 * u;
      ctx.font = `700 ${fs}px ${family}`;
      const tw = Math.min(w * 0.8, ctx.measureText(o.text).width);
      const total = s * 1.8 + 10 * u + tw;
      const sx = -total / 2 + s * 0.9;
      ctx.fillStyle = hue ?? accent;
      ctx.beginPath();
      ctx.moveTo(sx, -s);
      ctx.lineTo(sx + s * 0.85, -s * 0.68);
      ctx.bezierCurveTo(sx + s * 0.85, s * 0.2, sx + s * 0.5, s * 0.75, sx, s);
      ctx.bezierCurveTo(sx - s * 0.5, s * 0.75, sx - s * 0.85, s * 0.2, sx - s * 0.85, -s * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.4 * u;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      tick(ctx, sx, -s * 0.05, s * 0.75);
      ctx.fillStyle = ink;
      ctx.textAlign = "left";
      ctx.fillText(o.text, sx + s * 0.9 + 10 * u, fs * 0.05);
      box = { x: -total / 2, y: -s, w: total, h: s * 2 };
    } else {
      // Line drawings of the devices it runs on, the list under them.
      const s = 26 * u;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2 * u;
      ctx.lineJoin = "round";
      const y = o.sub ? 0 : -12 * u;
      const glyphs: Array<[number, number, number]> = [[-s * 2.1, s * 0.5, s], [-s * 0.55, s * 0.8, s], [s * 1.55, s * 1.5, s * 0.95]];
      glyphs.forEach(([gx, gw, gh], i) => {
        if (i < 2) {
          roundRect(ctx, gx - gw / 2, y - gh / 2, gw, gh, gw * (i ? 0.12 : 0.22));
          ctx.stroke();
        } else {
          roundRect(ctx, gx - gw / 2 + gw * 0.08, y - gh / 2, gw * 0.84, gh * 0.72, gh * 0.08);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(gx - gw / 2, y + gh * 0.28);
          ctx.lineTo(gx + gw / 2, y + gh * 0.28);
          ctx.stroke();
        }
      });
      if (o.sub) {
        ctx.fillStyle = soft;
        ctx.font = `700 ${11.5 * u}px ${family}`;
        spacing(ctx, 1.6 * u);
        ctx.fillText(o.sub.toUpperCase(), 0, y - s * 1.05);
        spacing(ctx, 0);
      }
      ctx.fillStyle = ink;
      ctx.font = `700 ${16 * u}px ${family}`;
      ctx.fillText(o.text, 0, y + s * 1.05, w * 0.8);
      const tw = Math.max(s * 4.6, Math.min(w * 0.8, ctx.measureText(o.text).width));
      box = { x: -tw / 2, y: y - s * (o.sub ? 1.35 : 0.6), w: tw, h: s * (o.sub ? 2.75 : 2) };
    }
  } else if (o.kind === "notice") {
    if (look === "widget") {
      // A small square widget: a label, a big value, a little chart.
      const S = 170 * u;
      card(ctx, -S / 2, -S / 2, S, S, 38 * u, u);
      ctx.textAlign = "left";
      ctx.fillStyle = accent;
      ctx.font = `700 ${12 * u}px ${family}`;
      ctx.fillText((o.sub ?? "").toUpperCase(), -S / 2 + 20 * u, -S / 2 + 28 * u, S - 40 * u);
      ctx.fillStyle = "#141414";
      ctx.font = `800 ${34 * u}px ${family}`;
      ctx.fillText(o.text, -S / 2 + 18 * u, -S / 2 + 66 * u, S - 36 * u);
      const bars = [0.4, 0.65, 0.5, 0.85, 0.7, 1, 0.8];
      const bw = (S - 40 * u) / bars.length;
      bars.forEach((v, i) => {
        ctx.fillStyle = i === bars.length - 2 ? accent : "rgba(20,20,20,0.12)";
        const bh = v * 46 * u;
        roundRect(ctx, -S / 2 + 20 * u + i * bw + bw * 0.15, S / 2 - 20 * u - bh, bw * 0.7, bh, bw * 0.3);
        ctx.fill();
      });
      box = { x: -S / 2, y: -S / 2, w: S, h: S };
    } else if (look === "toast") {
      // A dark pill with a tick: "done".
      const fs = 16 * u;
      ctx.font = `600 ${fs}px ${family}`;
      const ph = fs * 2.6;
      const pw = Math.min(w * 0.9, ctx.measureText(o.text).width + ph * 1.4);
      card(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42, u * 0.7, "#1c1c1e");
      const ix = -pw / 2 + ph * 0.55;
      ctx.fillStyle = hue ?? accent;
      ctx.beginPath();
      ctx.arc(ix, 0, fs * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2 * u;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      tick(ctx, ix, 0, fs * 0.6);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.fillText(o.text, ix + fs * 1.1, fs * 0.05);
      box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
    } else if (look === "toggle") {
      // A settings row with its switch on.
      const fs = 17 * u;
      ctx.font = `600 ${fs}px ${family}`;
      const tw = ctx.measureText(o.text).width;
      const rh = fs * 3;
      const sw2 = fs * 2.9;
      const rw = Math.min(w * 0.9, tw + sw2 + fs * 2.8);
      card(ctx, -rw / 2, -rh / 2, rw, rh, rh * 0.34, u * 0.8);
      ctx.fillStyle = "#141414";
      ctx.textAlign = "left";
      ctx.fillText(o.text, -rw / 2 + fs * 1.1, fs * 0.05, rw - sw2 - fs * 2.4);
      const tx = rw / 2 - fs * 1 - sw2;
      ctx.fillStyle = hue ?? accent;
      roundRect(ctx, tx, -fs * 0.88, sw2, fs * 1.76, fs * 0.88);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.2)";
      ctx.shadowBlur = 4 * u;
      ctx.shadowOffsetY = 1.5 * u;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(tx + sw2 - fs * 0.88, 0, fs * 0.74, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      box = { x: -rw / 2, y: -rh / 2, w: rw, h: rh };
    } else {
      // A notification banner: an app icon, its title and message, "now".
      const cw = Math.min(w * 0.9, 360 * u);
      const pad = 14 * u;
      const icon = 38 * u;
      const tx = -cw / 2 + pad + icon + 12 * u;
      const body = fit(ctx, o.sub ?? "", family, 500, 14 * u, cw / 2 - pad - tx, 2, 1.25);
      const chh = pad * 2 + 18 * u + body.lines.length * body.lineHeight;
      card(ctx, -cw / 2, -chh / 2, cw, chh, 26 * u, u * 0.8, "rgba(250,250,250,0.97)");
      const g = ctx.createLinearGradient(0, -icon / 2, 0, icon / 2);
      g.addColorStop(0, shade(accent, 0.2));
      g.addColorStop(1, accent);
      ctx.fillStyle = g;
      roundRect(ctx, -cw / 2 + pad, -chh / 2 + pad, icon, icon, icon * 0.3);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = "#141414";
      ctx.font = `700 ${15 * u}px ${family}`;
      ctx.fillText(o.text, tx, -chh / 2 + pad + 8 * u, cw / 2 - pad - tx - 34 * u);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(20,20,20,0.45)";
      ctx.font = `500 ${12.5 * u}px ${family}`;
      ctx.fillText("now", cw / 2 - pad, -chh / 2 + pad + 8 * u);
      drawBlock(ctx, body, family, 500, tx, -chh / 2 + pad + 18 * u, "left", "rgba(20,20,20,0.78)", -0.005);
      box = { x: -cw / 2, y: -chh / 2, w: cw, h: chh };
    }
  } else if (o.kind === "list") {
    // Points with ticks, or numbered steps, one a line, the block centred where it sits.
    const items = lines.slice(0, 6);
    const fs = 20 * u;
    const lh = fs * 1.85;
    const r = fs * 0.62;
    ctx.font = `700 ${fs}px ${family}`;
    const tw = Math.min(w * 0.8, Math.max(...items.map((l) => ctx.measureText(l).width)));
    const total = r * 2 + 12 * u + tw;
    const x0 = -total / 2;
    const top = -((items.length - 1) * lh) / 2;
    items.forEach((l, i) => {
      const y = top + i * lh;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x0 + r, y, r, 0, Math.PI * 2);
      ctx.fill();
      const fg = luminance(accent) < 0.45 ? "#ffffff" : "#141414";
      if (look === "steps") {
        ctx.fillStyle = fg;
        ctx.textAlign = "center";
        ctx.font = `800 ${fs * 0.72}px ${family}`;
        ctx.fillText(String(i + 1), x0 + r, y + fs * 0.04);
      } else {
        ctx.strokeStyle = fg;
        ctx.lineWidth = 2.2 * u;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        tick(ctx, x0 + r, y, r * 0.95);
      }
      ctx.fillStyle = ink;
      ctx.textAlign = "left";
      ctx.font = `700 ${fs}px ${family}`;
      ctx.fillText(l, x0 + r * 2 + 12 * u, y + fs * 0.04, tw);
    });
    box = { x: x0, y: top - lh / 2, w: total, h: items.length * lh };
  } else if (o.kind === "mark") {
    const color = hue ?? accent;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (look === "circle") {
      // A loop drawn round something, twice, not quite closed.
      const rx = 130 * u;
      const ry = 56 * u;
      ctx.lineWidth = 4.2 * u;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * Math.PI * 2.15 - 0.4;
        const k = 1 + 0.05 * Math.sin(t * 1.5) + (t > Math.PI * 2 ? 0.05 : 0);
        ctx.lineTo(Math.cos(t) * rx * k, Math.sin(t) * ry * k - (t > Math.PI ? 3 * u : 0));
      }
      ctx.stroke();
      box = { x: -rx * 1.1, y: -ry * 1.15, w: rx * 2.2, h: ry * 2.3 };
    } else if (look === "underline") {
      const sw = 240 * u;
      swoosh(ctx, -sw / 2, 0, sw, 24 * u, color);
      box = { x: -sw / 2 - 6 * u, y: -14 * u, w: sw + 12 * u, h: 28 * u };
    } else if (look === "sparkles") {
      for (const [x, y, r] of [[-26, -16, 22], [24, 10, 15], [-8, 30, 9]] as const) sparkle(ctx, x * u, y * u, r * u);
      box = { x: -50 * u, y: -40 * u, w: 90 * u, h: 82 * u };
    } else if (look === "callout") {
      // A dot on the thing, a leader line, the label in a pill at its end.
      const fs = 16 * u;
      ctx.font = `700 ${fs}px ${family}`;
      const tw = ctx.measureText(o.text).width;
      const ph = fs * 2;
      const pw = tw + ph * 0.9;
      const len = 70 * u;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-len / 2 - pw / 2, 0, 11 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-len / 2 - pw / 2, 0, 7.5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.moveTo(-len / 2 - pw / 2 + 11 * u, 0);
      ctx.lineTo(len / 2 - pw / 2, 0);
      ctx.stroke();
      ctx.fillStyle = color;
      roundRect(ctx, len / 2 - pw / 2, -ph / 2, pw, ph, ph * 0.42);
      ctx.fill();
      ctx.fillStyle = luminance(color) < 0.45 ? "#ffffff" : "#141414";
      ctx.fillText(o.text, len / 2, fs * 0.05);
      box = { x: -len / 2 - pw / 2 - 12 * u, y: -ph / 2, w: len + pw + 12 * u, h: ph };
    } else if (look === "spot") {
      // A ring of light round a detail.
      const R = 70 * u;
      const g = ctx.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 1.5);
      g.addColorStop(0, "rgba(255,255,255,0.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.5, 0, Math.PI * 2);
      ctx.arc(0, 0, R, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.strokeStyle = own ?? "#ffffff";
      ctx.lineWidth = 5 * u;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.stroke();
      box = { x: -R * 1.1, y: -R * 1.1, w: R * 2.2, h: R * 2.2 };
    } else {
      // A hand-drawn arrow curving down to the right, a note at its tail.
      ctx.lineWidth = 4.2 * u;
      const L = 120 * u;
      ctx.beginPath();
      ctx.moveTo(-L * 0.5, -L * 0.32);
      ctx.bezierCurveTo(-L * 0.05, -L * 0.55, L * 0.45, -L * 0.25, L * 0.42, L * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.24, L * 0.16);
      ctx.lineTo(L * 0.42, L * 0.32);
      ctx.lineTo(L * 0.56, L * 0.12);
      ctx.stroke();
      box = { x: -L * 0.56, y: -L * 0.55, w: L * 1.18, h: L * 0.95 };
      if (o.text) {
        ctx.font = `700 ${18 * u}px ${family}`;
        ctx.textAlign = "right";
        ctx.fillText(o.text, -L * 0.56, -L * 0.32);
        const tw = ctx.measureText(o.text).width;
        box = { x: -L * 0.56 - tw - 4 * u, y: -L * 0.55, w: L * 1.18 + tw + 4 * u, h: L * 0.95 };
      }
    }
  } else if (o.kind === "review" && look === "quote") {
    // A big quote mark, the words on the ground, who said it under them.
    const cw = Math.min(w * 0.86, 340 * u);
    const q = fit(ctx, o.text, family, 700, 24 * u, cw, 4, 1.2);
    const qh = q.lines.length * q.lineHeight;
    const markH = 50 * u;
    const subH = o.sub ? 30 * u : 0;
    const total = markH + qh + subH;
    ctx.fillStyle = accent;
    ctx.font = `800 ${96 * u}px ui-serif, Georgia, serif`;
    ctx.fillText("“", 0, -total / 2 + markH * 0.62);
    drawBlock(ctx, q, family, 700, 0, -total / 2 + markH, "center", ink, -0.02);
    if (o.sub) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = soft;
      ctx.font = `600 ${14 * u}px ${family}`;
      ctx.fillText(`— ${o.sub}`, 0, total / 2 - 10 * u, cw);
    }
    box = { x: -cw / 2, y: -total / 2, w: cw, h: total };
  } else if (o.kind === "review" && look === "stack") {
    // One card a line, fanned, the newest in front.
    const items = lines.slice(0, 3);
    const cw = Math.min(w * 0.82, 300 * u);
    const fs = 15.5 * u;
    const pad = 16 * u;
    const step = 64 * u;
    const top = -((items.length - 1) * step) / 2;
    items.forEach((l, i) => {
      const q = fit(ctx, l, family, 600, fs, cw - 2 * pad, 2, 1.25);
      const chh = pad * 2 + 12 * u + 8 * u + q.lines.length * q.lineHeight;
      ctx.save();
      ctx.translate((i % 2 ? 1 : -1) * 16 * u, top + i * step);
      ctx.rotate(((i % 2 ? 2.5 : -2.5) * Math.PI) / 180);
      card(ctx, -cw / 2, -chh / 2, cw, chh, 20 * u, u * 0.8);
      ctx.fillStyle = tint ?? "#ff0000";
      for (let k = 0; k < 5; k++) star(ctx, -cw / 2 + pad + 6 * u + k * 14 * u, -chh / 2 + pad + 6 * u, 6 * u);
      drawBlock(ctx, q, family, 600, -cw / 2 + pad, -chh / 2 + pad + 20 * u, "left", "#141414", -0.01);
      ctx.restore();
    });
    if (o.sub) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = soft;
      ctx.font = `600 ${13 * u}px ${family}`;
      ctx.fillText(o.sub, 0, top + (items.length - 1) * step + 62 * u, cw);
    }
    box = { x: -cw / 2 - 20 * u, y: top - 50 * u, w: cw + 40 * u, h: (items.length - 1) * step + 100 * u + (o.sub ? 26 * u : 0) };
  } else if (o.kind === "review" && look === "post") {
    // A social post: an initial on a coloured disc, the name and handle, the words.
    const cw = Math.min(w * 0.86, 340 * u);
    const pad = 18 * u;
    const av = 40 * u;
    const [name, handle] = (o.sub ?? "").split("|").map((s) => s.trim());
    const q = fit(ctx, o.text, family, 500, 16 * u, cw - 2 * pad, 5, 1.32);
    const chh = pad * 2 + av + 12 * u + q.lines.length * q.lineHeight;
    card(ctx, -cw / 2, -chh / 2, cw, chh, 22 * u, u);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-cw / 2 + pad + av / 2, -chh / 2 + pad + av / 2, av / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = luminance(accent) < 0.45 ? "#ffffff" : "#141414";
    ctx.font = `800 ${av * 0.45}px ${family}`;
    ctx.fillText((name || "A").charAt(0).toUpperCase(), -cw / 2 + pad + av / 2, -chh / 2 + pad + av / 2 + av * 0.02);
    ctx.textAlign = "left";
    ctx.fillStyle = "#141414";
    ctx.font = `700 ${15 * u}px ${family}`;
    ctx.fillText(name || "Someone", -cw / 2 + pad + av + 11 * u, -chh / 2 + pad + av * 0.3, cw - av - pad * 2 - 12 * u);
    ctx.fillStyle = "rgba(20,20,20,0.5)";
    ctx.font = `500 ${13 * u}px ${family}`;
    ctx.fillText(handle ?? "", -cw / 2 + pad + av + 11 * u, -chh / 2 + pad + av * 0.74, cw - av - pad * 2 - 12 * u);
    drawBlock(ctx, q, family, 500, -cw / 2 + pad, -chh / 2 + pad + av + 12 * u, "left", "#141414", -0.008);
    box = { x: -cw / 2, y: -chh / 2, w: cw, h: chh };
  } else if (o.kind === "review" && look === "bubble") {
    // A speech bubble with its tail at the bottom left, who said it under it.
    const cw = Math.min(w * 0.86, 320 * u);
    const pad = 18 * u;
    const q = fit(ctx, o.text, family, 600, 17 * u, cw - 2 * pad, 4, 1.28);
    const bh = pad * 2 + q.lines.length * q.lineHeight - q.lineHeight * 0.2;
    const subH = o.sub ? 30 * u : 0;
    const total = bh + 14 * u + subH;
    const y0 = -total / 2;
    const fill = hue ?? accent;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.2)";
    ctx.shadowBlur = 24 * u;
    ctx.shadowOffsetY = 8 * u;
    ctx.fillStyle = fill;
    roundRect(ctx, -cw / 2, y0, cw, bh, 24 * u);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-cw / 2 + 26 * u, y0 + bh - 2 * u);
    ctx.quadraticCurveTo(-cw / 2 + 22 * u, y0 + bh + 12 * u, -cw / 2 + 8 * u, y0 + bh + 16 * u);
    ctx.quadraticCurveTo(-cw / 2 + 40 * u, y0 + bh + 14 * u, -cw / 2 + 50 * u, y0 + bh - 2 * u);
    ctx.fill();
    ctx.restore();
    drawBlock(ctx, q, family, 600, -cw / 2 + pad, y0 + pad - q.lineHeight * 0.1, "left", luminance(fill) < 0.45 ? "#ffffff" : "#141414", -0.012);
    if (o.sub) {
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = soft;
      ctx.font = `600 ${13.5 * u}px ${family}`;
      ctx.fillText(o.sub, -cw / 2 + 10 * u, total / 2 - 10 * u, cw);
    }
    box = { x: -cw / 2, y: y0, w: cw, h: total };
  } else {
    // A review: stars, the words wrapped, who said it, on a card that floats over the shot.
    const cw = Math.min(w * 0.86, 330 * u);
    const pad = 20 * u;
    const fs = 16.5 * u;
    const quote = fit(ctx, o.text, family, 600, fs, cw - 2 * pad, 5, 1.3);
    const starsH = 14 * u;
    const subH = o.sub ? fs * 0.82 * 1.5 : 0;
    const chh = pad + starsH + 12 * u + quote.lines.length * quote.lineHeight + (o.sub ? 8 * u + subH : 0) + pad * 0.9;
    box = { x: -cw / 2, y: -chh / 2, w: cw, h: chh };
    card(ctx, -cw / 2, -chh / 2, cw, chh, 22 * u, u * 0.82);
    ctx.fillStyle = tint ?? "#ff0000";
    for (let i = 0; i < 5; i++) star(ctx, -cw / 2 + pad + starsH * 0.5 + i * starsH * 1.2, -chh / 2 + pad + starsH / 2, starsH / 2);
    drawBlock(ctx, quote, family, 600, -cw / 2 + pad, -chh / 2 + pad + starsH + 12 * u, "left", "#141414", -0.012);
    if (o.sub) {
      ctx.font = `500 ${fs * 0.82}px ${family}`;
      ctx.fillStyle = "rgba(20,20,20,0.6)";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(o.sub, -cw / 2 + pad, chh / 2 - pad * 0.95, cw - 2 * pad);
    }
  }
  note(ctx, input.hits, `overlay:${o.id}`, box.x, box.y, box.w, box.h, parent);
  ctx.restore();
}

/**
 * Draws one badge on a small canvas, scaled to fit: what the panel's badge tiles show. The words
 * are in the panel's own ink, on nothing, so the tile's tray shows through.
 */
export function drawBadgePreview(canvas: HTMLCanvasElement, o: Overlay, opts: { dark: boolean; family: string; accent?: string }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: W, height: H } = canvas;
  // Lay it out once at the size of a shot to learn its box, then draw it to fill the tile.
  const sw = 1320;
  const sh = 2868;
  const style: Style = { background: "white", custom: "#ffffff", frame: "black", font: "manrope", weight: 700, align: "center", ink: opts.dark ? "light" : "dark", shadow: false, accent: opts.accent };
  const hits: Hit[] = [];
  const probe = { ...o, x: 0.5, y: 0.5, rotate: 0, scale: 1 };
  const input = { hits, guides: true } as unknown as RenderInput;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 0;
  drawOverlay(ctx, probe, sw, sh, opts.family, style, opts.dark, input);
  ctx.restore();
  const hit = hits[0];
  if (!hit) return;
  // `note` recorded the box in canvas pixels of the probe pass (the identity transform).
  // Wide pieces (cards, strips) may grow a little past the usual margin, but never off the tile.
  let k = Math.min((W * 0.86) / hit.w, (H * 0.78) / hit.h, 2.2);
  if (hit.h * k < H * 0.42) k = Math.min((H * 0.5) / hit.h, (W * 0.94) / hit.w, 2.2);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 - (hit.cx - sw / 2) * k, H / 2 - (hit.cy - sh / 2) * k);
  ctx.scale(k, k);
  ctx.translate(-sw / 2, -sh / 2);
  drawOverlay(ctx, probe, sw, sh, opts.family, style, opts.dark, { guides: true } as unknown as RenderInput);
  ctx.restore();
}

/** Whether the background behind a block of words is dark: the mean of a few samples across it. */
function patchIsDark(ctx: Ctx, w: number, h: number, top: number, height: number, fallback: boolean) {
  try {
    let sum = 0;
    let n = 0;
    for (const fy of [0.15, 0.5, 0.85]) {
      for (const fx of [0.2, 0.5, 0.8]) {
        const x = Math.round(Math.min(w - 2, Math.max(0, w * fx)));
        const y = Math.round(Math.min(h - 2, Math.max(0, top + height * fy)));
        const d = ctx.getImageData(x, y, 2, 2).data;
        sum += 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
        n++;
      }
    }
    return sum / n < 150;
  } catch {
    return fallback;
  }
}

const loadedFaces = new Map<string, Promise<void>>();

/** Fetches a studio face's files (once), its italics too when asked, so canvas text can draw in it. */
export function loadFace(id: string, italic = false): Promise<void> {
  const font = fontById(id);
  if (typeof document === "undefined" || !document.fonts || !font.face || !font.files) return Promise.resolve();
  const key = `${font.id}${italic ? ":i" : ""}`;
  let p = loadedFaces.get(key);
  if (!p) {
    const files = italic ? font.italic ?? {} : font.files;
    p = Promise.all(Object.entries(files).map(async ([weight, file]) => {
      // A single-weight face stands for every weight, so a Bold request never gets a faux bold.
      const face = new FontFace(font.face!, `url(/fonts/studio/${file}.woff2) format("woff2")`, { weight: font.range ? "100 900" : weight, style: italic ? "italic" : "normal" });
      document.fonts.add(await face.load());
    })).then(() => undefined, () => undefined);
    loadedFaces.set(key, p);
  }
  return p;
}

/** Loads the faces a style draws with, so the first paint is already in them. */
export async function loadFonts(style: Style) {
  if (typeof document === "undefined" || !document.fonts) return;
  const font = fontById(style.font);
  const family = font.css;
  try {
    await Promise.all([loadFace(font.id), style.emphasis === "italic" ? loadFace(font.id, true) : null]);
    await Promise.all([document.fonts.load(`${style.weight} 40px ${family}`), document.fonts.load(`500 40px ${family}`), document.fonts.load('600 40px "Manrope"')]);
  } catch {}
}
