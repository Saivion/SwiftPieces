// Draws one screenshot onto a 2D canvas at any size. The studio's canvas and the export call the
// same function, so what you see is what you upload: only the pixel count changes.
import { grainSpec, paintGrain } from "@/lib/grain";
import { BACKGROUNDS, CUSTOM_BG, DEFAULT_ACCENT, RTL, fontById, isHexBackground, DEFAULT_TEXT, NO_PLACE, copyOf, layoutById, type Background, type Copy, type DeviceClass, type FrameId, type LayoutId, type Overlay, type Place, type Pop, type Project, type Style, type TextPlace } from "./model";

export type Drawable = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

export type RenderInput = {
  w: number;
  h: number;
  device: DeviceClass;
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
  /** The small SwiftPieces mark on free exports. */
  mark?: Drawable | null;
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

const grainCache = new Map<string, HTMLCanvasElement>();

function paintBackground(ctx: Ctx, w: number, h: number, bg: Background, seed: string) {
  if (bg.kind === "solid") {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (bg.kind === "linear") {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    bg.stops.forEach((c, i) => g.addColorStop(i / (bg.stops.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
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
    return;
  }
  // Grain: the site's own painter (lib/grain.ts), cached per size and seed. Fields are mixed at
  // a third of the size, the grain itself at full size, so an export stays crisp.
  const key = `${bg.grain}:${seed}:${w}x${h}`;
  let c = grainCache.get(key);
  if (!c) {
    c = document.createElement("canvas");
    const scale = Math.max(1, w / 440);
    paintGrain(c, w / scale, h / scale, scale, grainSpec(`shots-${seed}`, bg.grain, false, bg.grain === "brand" ? [0.5, 1, 1.1, 0.9] : undefined));
    if (grainCache.size > 24) grainCache.delete(grainCache.keys().next().value as string);
    grainCache.set(key, c);
  }
  ctx.drawImage(c, 0, 0, w, h);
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

type Emphasis = { color: string; marker: boolean; rtl: boolean };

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

/* ---------- the device ---------- */

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

const FRAME_TONES: Record<"black" | "natural" | "white", { edge: [string, string]; button: string }> = {
  black: { edge: ["#3a3a3d", "#161617"], button: "#1c1c1e" },
  natural: { edge: ["#d0c8bd", "#9a9186"], button: "#a59c91" },
  white: { edge: ["#f6f5f2", "#d2d0ca"], button: "#dcdad5" },
};

/** Screen aspect and proportions by device class, as fractions of the screen's width. */
const GEOMETRY = {
  iphone: { aspect: 2868 / 1320, bezel: 0.034, rim: 0.011, radius: 0.142 },
  ipad: { aspect: 2752 / 2064, bezel: 0.03, rim: 0.007, radius: 0.045 },
} as const;

/** The frame's thickness round the screen, as a fraction of the screen's width. A band is a flat white border, a line a thin dark one. */
const framePad = (device: DeviceClass, frame: FrameId) => (frame === "none" ? 0 : frame === "band" ? 0.05 : frame === "line" ? 0.016 : GEOMETRY[device].bezel + GEOMETRY[device].rim);
/** How wide the whole device is for a screen of width `sw`. */
const outerScale = (device: DeviceClass, frame: FrameId) => 1 + 2 * framePad(device, frame);

/**
 * Draws the device with its top-left outer corner at (x, y) and outer width `width`.
 * Returns its outer height and where its screen landed.
 */
function drawDevice(ctx: Ctx, device: DeviceClass, frame: FrameId, image: Drawable | null, x: number, y: number, width: number, shadow: boolean, onDark: boolean) {
  const g = GEOMETRY[device];
  const sw = width / outerScale(device, frame);
  const sh = sw * g.aspect;
  const pad = framePad(device, frame) * sw;
  const height = sh + 2 * pad;
  const flat = frame === "band" || frame === "line";
  const outerR = g.radius * sw + pad;

  if (shadow) {
    ctx.save();
    ctx.shadowColor = onDark ? "rgba(0,0,0,0.55)" : "rgba(20,14,10,0.28)";
    ctx.shadowBlur = sw * 0.11;
    ctx.shadowOffsetY = sw * 0.05;
    ctx.fillStyle = "#000";
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
    ctx.restore();
  }

  if (flat) {
    ctx.fillStyle = frame === "band" ? "#ffffff" : "#141414";
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
  } else if (frame !== "none") {
    const tone = FRAME_TONES[frame];
    // Side buttons, tucked behind the body.
    ctx.fillStyle = tone.button;
    const bw = sw * 0.012;
    if (device === "iphone") {
      for (const [side, top, len] of [[-1, 0.2, 0.045], [-1, 0.29, 0.085], [-1, 0.4, 0.085], [1, 0.33, 0.13]] as const) {
        roundRect(ctx, side < 0 ? x - bw * 0.6 : x + width - bw * 0.4, y + top * sw * 2, bw, len * sw * 2, bw / 2);
        ctx.fill();
      }
    }
    // The band, lit from the top left.
    const band = ctx.createLinearGradient(x, y, x + width, y + height);
    band.addColorStop(0, tone.edge[0]);
    band.addColorStop(1, tone.edge[1]);
    ctx.fillStyle = band;
    roundRect(ctx, x, y, width, height, outerR);
    ctx.fill();
    // The black border round the glass.
    ctx.fillStyle = "#050506";
    const rim = g.rim * sw;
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

  if (frame !== "none" && !flat && device === "iphone") {
    // The Dynamic Island.
    ctx.fillStyle = "#000";
    roundRect(ctx, sx + sw * 0.357, sy + sw * 0.028, sw * 0.286, sw * 0.084, sw * 0.042);
    ctx.fill();
  }
  if (frame === "none") {
    // A hairline so a white screen holds its edge on a white ground.
    ctx.strokeStyle = onDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = Math.max(1, sw * 0.003);
    roundRect(ctx, sx, sy, sw, sh, g.radius * sw);
    ctx.stroke();
  }
  return { height, sx, sy, sw, sh };
}

/** A device's outer height for an outer width. */
function deviceHeight(device: DeviceClass, frame: FrameId, width: number) {
  const g = GEOMETRY[device];
  const sw = width / outerScale(device, frame);
  return sw * g.aspect + 2 * framePad(device, frame) * sw;
}

/* ---------- the shot ---------- */

export function renderShot(ctx: Ctx, input: RenderInput) {
  const { w, h, device, layout, style, copy, image } = input;
  const frame = input.frame ?? style.frame;
  const free = layout === "free";
  const tp = free ? { ...DEFAULT_TEXT, ...input.text } : null;
  const bg = resolveBackground(style, input.background);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  paintBackground(ctx, w, h, bg, input.seed);

  const family = fontById(style.font).css;
  const rtl = RTL.has(input.locale);
  ctx.direction = rtl ? "rtl" : "ltr";

  const ipad = device === "ipad";
  // One unit: a thousandth of the height, so a layout holds across every size of a class.
  const u = h / 1000;
  const margin = w * (ipad ? 0.07 : 0.075);
  const textW = tp ? tp.w * w : w - 2 * margin;
  const statement = layout === "statement";
  const titleSize = (tp ? tp.size : statement ? 62 : ipad ? 44 : 41) * u;
  const subSize = (tp ? tp.sub : statement ? 21 : ipad ? 17.5 : 16) * u;
  const tracking = style.tracking ?? (style.font === "mono" ? -0.04 : -0.028);
  const align: CanvasTextAlign = tp ? tp.align : style.align === "left" && !statement ? (rtl ? "right" : "left") : "center";
  const tx = tp ? tp.x * w : align === "center" ? w / 2 : align === "left" ? margin : w - margin;
  const subWeight = style.subWeight ?? 500;

  const title = copy.title.trim() ? fit(ctx, copy.title.trim(), family, style.weight, titleSize, textW, statement || free ? 6 : 3, style.leading ?? 1.06) : null;
  const sub = copy.subtitle.trim() ? fit(ctx, copy.subtitle.trim(), family, subWeight, subSize, textW * (free ? 1 : statement ? 0.86 : 0.94), free ? 6 : 3, 1.32) : null;
  const gap = (tp ? Math.max(8, tp.sub * 0.62) : 14) * u;
  const label = copy.eyebrow?.trim() ?? "";
  const labelH = (statement ? 34 : 29) * u;
  const labelGap = 17 * u;
  const em: Emphasis = { color: style.accent ?? DEFAULT_ACCENT, marker: style.emphasis === "marker", rtl };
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
  /** The device, with everything that belongs to it: the glow behind, a second device, the pop-out. */
  const dev = (x: number, y: number, width: number, img: Drawable | null = image) => {
    const height = deviceHeight(device, frame, width);
    const cx = x + width / 2 + place.x * w;
    const cy = y + height / 2 + place.y * h;
    const parent = input.hits ? ctx.getTransform() : undefined;
    ctx.save();
    ctx.translate(cx, cy);
    if (style.glow && style.glow !== "none") {
      const r = width * 0.95 * place.scale;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      const a = style.glow === "strong" ? 0.55 : 0.3;
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
    }
    ctx.rotate((place.rotate * Math.PI) / 180);
    ctx.scale(place.scale, place.scale);
    if (input.back) {
      // The second device: smaller, behind, leaning away, a little dimmed so the first reads as nearer.
      const side = input.back === "left" ? -1 : 1;
      ctx.save();
      ctx.translate(side * width * 0.4, height * 0.035);
      ctx.rotate((side * 7 * Math.PI) / 180);
      const bw = width * 0.84;
      const bh = deviceHeight(device, frame, bw);
      drawDevice(ctx, device, frame, input.backImage ?? null, -bw / 2, -bh / 2, bw, style.shadow, bg.dark);
      ctx.fillStyle = bg.dark ? "rgba(0,0,0,0.3)" : "rgba(0,0,0,0.14)";
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, GEOMETRY[device].radius * bw);
      ctx.fill();
      ctx.restore();
    }
    const d = drawDevice(ctx, device, frame, img, -width / 2, -height / 2, width, style.shadow, bg.dark);
    note(ctx, input.hits, "device", -width / 2, -height / 2, width, height, parent);
    // The screen inside it: where a template's real screens are cut to fit.
    note(ctx, input.hits, "screen", d.sx, d.sy, d.sw, d.sh, parent);
    if (img) (input.pops ?? []).forEach((pop, i) => {
      const r = drawPop(ctx, img, pop, d, bg.dark);
      if (r) note(ctx, input.hits, `pop:${i}`, r.x, r.y, r.w, r.h, undefined, { screen: { w: d.sw, h: d.sh } });
    });
    ctx.restore();
  };

  if (free) {
    // Placed by hand: the device on the shot's centre at four fifths of its width (its place moves it from there), the words where they are put.
    drawText(tp!.y * h);
    if (!input.bare) {
      const dw = w * 0.8;
      dev((w - dw) / 2, (h - deviceHeight(device, frame, dw)) / 2, dw);
    }
  } else if (statement) {
    drawText((h - textH) / 2);
  } else if (layout === "top") {
    const top = (ipad ? 62 : 70) * u;
    drawText(top);
    const dw = w * (ipad ? 0.8 : 0.81);
    dev((w - dw) / 2, Math.max(top + textH + 44 * u, h * 0.2), dw);
  } else if (layout === "bottom") {
    const dw = w * (ipad ? 0.8 : 0.81);
    const dh = deviceHeight(device, frame, dw);
    const bottom = h - (ipad ? 60 : 68) * u - textH - 46 * u;
    dev((w - dw) / 2, Math.min(bottom - dh, h * 0.8 - dh), dw);
    drawText(h - (ipad ? 60 : 68) * u - textH);
  } else if (layout === "full") {
    const top = (ipad ? 56 : 62) * u;
    drawText(top);
    const room = h - (top + textH + 40 * u) - 48 * u;
    const dwByH = room / (deviceHeight(device, frame, 1000) / 1000);
    const dw = Math.min(w * 0.84, dwByH);
    dev((w - dw) / 2, top + textH + 40 * u, dw);
  } else if (layout === "tilt") {
    const top = (ipad ? 62 : 70) * u;
    drawText(top);
    const dw = w * (ipad ? 0.78 : 0.8);
    const y = Math.max(top + textH + 70 * u, h * 0.24);
    ctx.save();
    ctx.translate(w / 2, y + dw);
    ctx.rotate((-8 * Math.PI) / 180);
    dev(-dw / 2 + w * 0.04, -dw, dw);
    ctx.restore();
  } else {
    // A panorama: one device shared by two neighbours, centred on the edge between them.
    const top = (ipad ? 62 : 70) * u;
    drawText(top);
    const dw = w * (ipad ? 0.8 : 0.84);
    const y = Math.max(top + textH + 48 * u, h * 0.25);
    dev(layout === "pan-right" ? w - dw / 2 : -dw / 2, y, dw);
  }

  for (const o of input.overlays ?? []) drawOverlay(ctx, o, w, h, family, { ...style, color: input.color ?? style.color }, bg.dark, input);
  if (input.mark) drawMark(ctx, w, h, input.mark, bg.dark);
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

/** A laurel wreath round the origin: leaves along an arc on the left, mirrored for the right. */
function laurels(ctx: Ctx, r: number) {
  for (const side of [1, -1]) {
    ctx.save();
    ctx.scale(side, 1);
    const leaves = 9;
    for (let i = 0; i < leaves; i++) {
      const t = i / (leaves - 1);
      // From the foot (below, just left of centre) round the left side to the tip above.
      const a = ((118 + t * 128) * Math.PI) / 180;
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

/** Faces a row of press names cycles through, so a list reads as different mastheads. */
const PRESS_FACES = ['700 1em ui-serif, Georgia, "Times New Roman", serif', '800 0.9em "Manrope", sans-serif', '700 0.92em ui-monospace, Menlo, Consolas, monospace', 'italic 600 1em ui-serif, Georgia, serif', '800 0.86em -apple-system, "Helvetica Neue", Arial, sans-serif'];

function drawOverlay(ctx: Ctx, o: Overlay, w: number, h: number, family: string, style: Style, bgDark: boolean, input: RenderInput) {
  const u = (h / 1000) * o.scale;
  const cx = o.x * w;
  const cy = o.y * h;
  const own = hex(o.color) ?? hex(style.color);
  // Laurels and stars sit straight on the ground, so they read it; cards and chips bring their own.
  const onDark = style.ink === "auto" ? patchIsDark(ctx, w, h, cy - 30 * u, 60 * u, bgDark) : style.ink === "light";
  const ink = own ?? (onDark ? "#ffffff" : "#141414");
  const parent = input.hits ? ctx.getTransform() : undefined;
  // The piece's own box round its centre, for the canvas to pick it up by.
  let box = { x: 0, y: 0, w: 0, h: 0 };
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((o.rotate * Math.PI) / 180);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "ltr";
  if (o.kind === "text") {
    const lines = o.text.split("\n");
    const fs = 24 * u;
    const lh = fs * 1.22;
    ctx.textAlign = o.align ?? "center";
    ctx.fillStyle = ink;
    ctx.font = `${o.weight ?? 700} ${fs}px ${family}`;
    const total = lines.length * lh + (o.sub ? fs * 0.95 : 0);
    lines.forEach((l, i) => ctx.fillText(l, 0, -total / 2 + lh / 2 + i * lh));
    const mw = Math.max(fs, ...lines.map((l) => ctx.measureText(l).width));
    box = { x: ctx.textAlign === "center" ? -mw / 2 : ctx.textAlign === "left" ? 0 : -mw, y: -total / 2, w: mw, h: total };
    if (o.sub) {
      ctx.font = `500 ${fs * 0.62}px ${family}`;
      ctx.globalAlpha = 0.78;
      ctx.fillText(o.sub, 0, total / 2 - fs * 0.3);
    }
  } else if (o.kind === "press") {
    // Mastheads: each line a row, names on a row split by "|", each in a face of its own.
    const rows = o.text.split("\n").map((r) => r.split("|").map((n) => n.trim()).filter(Boolean)).filter((r) => r.length);
    const fs = 27 * u;
    const lh = fs * 1.5;
    const head = o.sub ? fs * 1.15 : 0;
    const total = head + rows.length * lh;
    ctx.fillStyle = ink;
    if (o.sub) {
      ctx.font = `500 ${fs * 0.5}px ${family}`;
      ctx.globalAlpha = 0.8;
      try { (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${fs * 0.04}px`; } catch {}
      ctx.fillText(o.sub, 0, -total / 2 + fs * 0.3);
      try { (ctx as Ctx & { letterSpacing: string }).letterSpacing = "0px"; } catch {}
      ctx.globalAlpha = 1;
    }
    let n = 0;
    let widest = fs * 3;
    rows.forEach((row, r) => {
      const y = -total / 2 + head + lh / 2 + r * lh;
      const fonts = row.map(() => PRESS_FACES[n++ % PRESS_FACES.length].replace(/([\d.]+)em/, (_, m) => `${Number(m) * fs}px`));
      const widths = row.map((name, i) => ((ctx.font = fonts[i]), ctx.measureText(name).width));
      const gapX = fs * 0.8;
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
  } else if (o.kind === "laurel") {
    const lines = o.text.split("\n").slice(0, 3);
    const fs = 17 * u;
    const r = 50 * u;
    ctx.fillStyle = ink;
    box = { x: -r * 1.5, y: -r * 1.25, w: r * 3, h: r * (o.sub ? 2.75 : 2.5) };
    laurels(ctx, r);
    ctx.font = `700 ${fs}px ${family}`;
    lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.16, r * 1.45));
    if (o.sub) {
      ctx.font = `500 ${fs * 0.7}px ${family}`;
      ctx.globalAlpha = 0.75;
      ctx.fillText(o.sub, 0, r * 1.25, r * 3);
    }
  } else if (o.kind === "stars") {
    const r = 11 * u;
    ctx.fillStyle = own ?? (onDark ? "#ffd75a" : "#f5a300");
    for (let i = 0; i < 5; i++) star(ctx, (i - 2) * r * 2.35, 0, r);
    box = { x: -r * 5.9, y: -r * 1.2, w: r * 11.8, h: r * (o.text ? 4.6 : 2.4) };
    if (o.text) {
      ctx.fillStyle = ink;
      ctx.font = `600 ${15 * u}px ${family}`;
      const tw = Math.min(w * 0.8, ctx.measureText(o.text).width);
      if (tw > box.w) box = { ...box, x: -tw / 2, w: tw };
      ctx.fillText(o.text, 0, r * 2.6, w * 0.8);
    }
  } else if (o.kind === "chip") {
    const fs = 17 * u;
    ctx.font = `700 ${fs}px ${family}`;
    const ph = fs * 2.1;
    const pw = Math.min(w * 0.9, ctx.measureText(o.text).width + ph * 0.95);
    box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph };
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = ph * 0.5;
    ctx.shadowOffsetY = ph * 0.14;
    const fill = hex(o.color) ?? "#ffffff";
    ctx.fillStyle = fill;
    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.42);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = luminance(fill) < 0.4 ? "#ffffff" : "#141414";
    ctx.fillText(o.text, 0, fs * 0.05, pw - ph * 0.5);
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
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 34 * u;
    ctx.shadowOffsetY = 12 * u;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, -cw / 2, -chh / 2, cw, chh, 22 * u);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#f5a300";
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

/** The free export's mark: a small pill at the foot, the logo and the name. */
function drawMark(ctx: Ctx, w: number, h: number, mark: Drawable, onDark: boolean) {
  const ph = Math.round(h * 0.0215);
  const fs = ph * 0.46;
  ctx.font = `600 ${fs}px "Manrope", sans-serif`;
  try {
    (ctx as Ctx & { letterSpacing: string }).letterSpacing = "0px";
  } catch {}
  const label = "Made with SwiftPieces";
  const tw = ctx.measureText(label).width;
  const icon = ph * 0.56;
  const padX = ph * 0.34;
  const pw = padX + icon + ph * 0.22 + tw + padX * 1.25;
  const x = (w - pw) / 2;
  const y = h - ph - h * 0.012;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = ph * 0.5;
  ctx.shadowOffsetY = ph * 0.12;
  ctx.fillStyle = onDark ? "rgba(255,255,255,0.96)" : "rgba(255,255,255,0.98)";
  roundRect(ctx, x, y, pw, ph, ph * 0.42);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x + padX, y + (ph - icon) / 2, icon, icon, icon * 0.3);
  ctx.clip();
  ctx.drawImage(mark, x + padX, y + (ph - icon) / 2, icon, icon);
  ctx.restore();
  ctx.fillStyle = "#141414";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.direction = "ltr";
  ctx.fillText(label, x + padX + icon + ph * 0.22, y + ph / 2 + fs * 0.04);
}

const loadedFaces = new Set<string>();

/** Loads the faces a style draws with, so the first paint is already in them. */
export async function loadFonts(style: Style) {
  if (typeof document === "undefined" || !document.fonts) return;
  const font = fontById(style.font);
  const family = font.css;
  try {
    // The studio's own faces are fetched the first time a style asks for them.
    if (font.face && font.files && !loadedFaces.has(font.id)) {
      loadedFaces.add(font.id);
      await Promise.all(Object.entries(font.files).map(async ([weight, file]) => {
        const face = new FontFace(font.face!, `url(/fonts/studio/${file}.woff2) format("woff2")`, { weight, style: "normal" });
        document.fonts.add(await face.load());
      }));
    }
    await Promise.all([document.fonts.load(`${style.weight} 40px ${family}`), document.fonts.load(`500 40px ${family}`), document.fonts.load('600 40px "Manrope"')]);
  } catch {}
}
