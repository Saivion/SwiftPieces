import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { silkPixels, silkShade, type SilkLook } from "../components/previews/silk-shader";

const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const look: SilkLook = { tint: hexRgb("#ff0000"), sheen: hexRgb("#ffc1d6"), depth: 0.3, shine: 22, scale: 2.6, light: { x: 0.25, y: 0.15 } };

/** The shader as it was written before the hoisting (components/previews/backgrounds.tsx), kept as the reference. */
function reference({ tint, sheen, depth, shine, scale, light }: SilkLook) {
  const e = 0.006, bump = 0.05 * scale;
  const height = (x: number, y: number, t: number) => {
    const a = 0.35 * t, p = Math.cos(a) * x - Math.sin(a) * y, q = Math.sin(a) * x + Math.cos(a) * y;
    return (Math.sin(p * 3 + t) + Math.sin((q + p) * 2 - t * 1.3) * 0.8 + Math.sin(Math.hypot(p - 1.7, q + 1.3) * 4 - t * 0.7) * 0.6 + Math.sin(q * 6 + Math.sin(p * 2 + t * 0.4) * 1.5 - t * 0.5) * 0.3) / 2.7;
  };
  return (u: number, v: number, time: number, out: number[]) => {
    const t = time * 0.3, x = (u - 0.5) * scale, y = (v - 0.5) * scale, h = height(x, y, t);
    let nx = (-(height(x + e, y, t) - h) / e) * bump, ny = (-(height(x, y + e, t) - h) / e) * bump, nz = 1;
    const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    let lx = (light.x - 0.5) * 2, ly = -(light.y - 0.5) * 2, lz = 0.9; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
    let hx = lx, hy = ly, hz = lz + 1; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
    const diffuse = Math.max(nx * lx + ny * ly + nz * lz, 0), spec = Math.pow(Math.max(nx * hx + ny * hy + nz * hz, 0), shine) * (0.45 + 0.25 * h);
    for (let k = 0; k < 3; k++) out[k] = tint[k] * (1 - depth + depth * diffuse) + sheen[k] * spec;
  };
}

describe("silk shader", () => {
  it("draws the same pixels as the original shader", () => {
    const W = 128, H = 96, a = new Uint8ClampedArray(W * H * 4), b = new Uint8ClampedArray(W * H * 4);
    const fast = silkShade(look), ref = reference(look);
    let off = 0, worst = 0;
    // The rest pose, the ease-up, and phases across the whole 40π/0.3 period.
    const phases = [0, 1 / 60, 0.1, 0.5, 1, 2.5, 10, 33.3, 100, 200, 300, 418];
    for (const phase of phases) {
      silkPixels(fast, a, W, H, phase);
      silkPixels(ref, b, W, H, phase);
      for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) { off++; worst = Math.max(worst, Math.abs(a[k] - b[k])); }
    }
    // Math.sqrt and Math.hypot can round the last bit differently, which may flip a channel sitting on x.5 by one
    // level; nothing more than that.
    assert.ok(worst <= 1, `worst channel difference ${worst}`);
    assert.ok(off <= phases.length * W * H * 3 * 1e-4, `${off} channels differ`);
  });
});
