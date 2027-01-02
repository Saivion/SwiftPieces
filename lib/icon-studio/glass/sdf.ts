// A signed distance field from a shape's alpha: how far each pixel is from the shape's edge,
// negative inside. The glass renderer reads it for the bevel, the edge light, shadows and glow.
// Exact Euclidean transform (Felzenszwalb and Huttenlocher), with anti-aliased edges placed to a
// fraction of a pixel, the way tiny-sdf does.

const INF = 1e20;

function edt1d(grid: Float64Array, offset: number, stride: number, length: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q * stride];
    const q2 = q * q;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    const qr = q - r;
    grid[offset + q * stride] = f[r] + qr * qr;
  }
}

function edt(data: Float64Array, n: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  for (let x = 0; x < n; x++) edt1d(data, x, n, n, f, v, z);
  for (let y = 0; y < n; y++) edt1d(data, y * n, 1, n, f, v, z);
}

/**
 * The field for an `n`×`n` alpha image (RGBA bytes), in shares of the canvas: −1…1, negative inside.
 * Written as floats for an R16F texture.
 */
export function distanceField(rgba: Uint8ClampedArray, n: number): Float32Array {
  const outer = new Float64Array(n * n);
  const inner = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const a = rgba[i * 4 + 3] / 255;
    if (a >= 1) {
      outer[i] = 0;
      inner[i] = INF;
    } else if (a <= 0) {
      outer[i] = INF;
      inner[i] = 0;
    } else {
      const d = 0.5 - a;
      outer[i] = d > 0 ? d * d : 0;
      inner[i] = d < 0 ? d * d : 0;
    }
  }
  const f = new Float64Array(n);
  const v = new Uint16Array(n);
  const z = new Float64Array(n + 1);
  edt(outer, n, f, v, z);
  edt(inner, n, f, v, z);
  const out = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) out[i] = Math.max(-1, Math.min(1, (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / n));
  return out;
}
