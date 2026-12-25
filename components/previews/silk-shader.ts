/**
 * Silk's field, drawn per pixel into a small canvas: the height field and Blinn-Phong shading of Silk.metal, and the
 * clock that eases the drift up from rest. Shared by the worker (silk.worker.ts), which draws it off the main thread
 * on a canvas handed over with transferControlToOffscreen, and by the page itself where a browser can't do that.
 *
 * The preview used to run this loop on the page's own thread at 60 fps: about 6 ms a frame on a fast machine, a third
 * of the main thread on /components/backgrounds and all of it on a throttled one. The maths is unchanged; only work
 * that repeats is hoisted out of the per-pixel loop (the light and half vectors, the rotation's trig, `Math.hypot`'s
 * overhead), and the pixels come out the same (lib/silk-shader.test.ts holds it to the original byte for byte).
 */

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** What the field looks like: linear RGB 0–1 tint and sheen, and Silk.metal's depth, shine, scale and light. */
export type SilkLook = { tint: number[]; sheen: number[]; depth: number; shine: number; scale: number; light: { x: number; y: number } };

export type SilkMessage =
  | { type: "init"; canvas: OffscreenCanvas; w: number; h: number; look: SilkLook; reduce: boolean }
  | { type: "visible"; visible: boolean };

/** From the worker: its first frame is on screen, or it has no 2D context to draw with (the page draws instead). */
export type SilkReply = { type: "drawn" } | { type: "failed" };

/** The Silk height field and Blinn-Phong shading, as in Silk.metal (radial term centred off-screen). `shade(u, v, t)`
    writes linear RGB 0–1 into `out`. */
export function silkShade({ tint, sheen, depth, shine, scale, light }: SilkLook) {
  const e = 0.006, bump = 0.05 * scale;
  // The light and the half vector are the same for every pixel and every frame.
  let lx = (light.x - 0.5) * 2, ly = -(light.y - 0.5) * 2, lz = 0.9;
  const ll = Math.sqrt(lx * lx + ly * ly + lz * lz); lx /= ll; ly /= ll; lz /= ll;
  let hx = lx, hy = ly, hz = lz + 1;
  const hl = Math.sqrt(hx * hx + hy * hy + hz * hz); hx /= hl; hy /= hl; hz /= hl;
  const [tr, tg, tb] = tint, [sr, sg, sb] = sheen, flat = 1 - depth;
  // The field's rotation depends on time alone, so its trig is worked out once a frame, not three times a pixel.
  let tt = NaN, ca = 1, sa = 0;
  const height = (x: number, y: number, t: number) => {
    const p = ca * x - sa * y, q = sa * x + ca * y, dx = p - 1.7, dy = q + 1.3;
    return (Math.sin(p * 3 + t) + Math.sin((q + p) * 2 - t * 1.3) * 0.8 + Math.sin(Math.sqrt(dx * dx + dy * dy) * 4 - t * 0.7) * 0.6 + Math.sin(q * 6 + Math.sin(p * 2 + t * 0.4) * 1.5 - t * 0.5) * 0.3) / 2.7;
  };
  return (u: number, v: number, time: number, out: number[]) => {
    const t = time * 0.3;
    if (t !== tt) { tt = t; ca = Math.cos(0.35 * t); sa = Math.sin(0.35 * t); }
    const x = (u - 0.5) * scale, y = (v - 0.5) * scale, h = height(x, y, t);
    let nx = (-(height(x + e, y, t) - h) / e) * bump, ny = (-(height(x, y + e, t) - h) / e) * bump, nz = 1;
    const nl = Math.sqrt(nx * nx + ny * ny + 1); nx /= nl; ny /= nl; nz /= nl;
    const diffuse = Math.max(nx * lx + ny * ly + nz * lz, 0), spec = Math.pow(Math.max(nx * hx + ny * hy + nz * hz, 0), shine) * (0.45 + 0.25 * h);
    const lit = flat + depth * diffuse;
    out[0] = tr * lit + sr * spec; out[1] = tg * lit + sg * spec; out[2] = tb * lit + sb * spec;
  };
}

/** Fills `px` (RGBA, w x h) with the field at `phase`. */
export function silkPixels(shade: ReturnType<typeof silkShade>, px: Uint8ClampedArray, w: number, h: number, phase: number) {
  const out = [0, 0, 0];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    shade(i / w, j / h, phase, out);
    const o = (j * w + i) * 4;
    px[o] = Math.min(255, out[0] * 255); px[o + 1] = Math.min(255, out[1] * 255); px[o + 2] = Math.min(255, out[2] * 255); px[o + 3] = 255;
  }
}

/** The field on a canvas, with Silk's clock: it starts on the rest pose when the stage appears and the drift eases up
    to speed, so the fabric never pops into motion. Reduce Motion holds the rest pose and draws once. `frame(now)` draws
    when a frame is due and says whether to ask for another. */
export function createSilk(canvas: HTMLCanvasElement | OffscreenCanvas, ctx: Ctx, w: number, h: number, look: SilkLook, reduce: boolean) {
  canvas.width = w; canvas.height = h;
  const shade = silkShade(look), img = ctx.createImageData(w, h);
  // Silk.metal's fold rates all repeat after 40π of shader time (time x 0.3), so the phase wraps there without a seam.
  const period = (40 * Math.PI) / 0.3;
  // At most 60 fps, as in Swift: the folds move about half a pixel a frame, so 120 Hz adds cost, not smoothness.
  // Draws keep to a 60 Hz deadline grid, not a minimum gap, so 90 and 100 Hz still average 60 rather than halving.
  const step = 1000 / 60;
  let phase = 0, rate = 0, last = -1, next = 0;
  return {
    frame(now: number) {
      // 2 ms early is on time: refresh stamps jitter around the deadline.
      if (now < next - 2) return true;
      // A stall or a hidden tab restarts the grid here, rather than bursting to catch up.
      next = next + step < now ? now + step : next + step;
      // A tenth of a second at most, so a tab coming back never leaps.
      const dt = last < 0 ? 0 : Math.min(Math.max((now - last) / 1000, 0), 0.1);
      last = now;
      if (!reduce) {
        // The drift eases toward speed 1 on a 0.4s time constant, from rest at appearance, as SilkClock does.
        rate += (1 - rate) * (1 - Math.exp(-dt / 0.4));
        phase = (phase + rate * dt) % period;
      }
      silkPixels(shade, img.data, w, h, phase);
      ctx.putImageData(img, 0, 0);
      return !reduce;
    },
  };
}
