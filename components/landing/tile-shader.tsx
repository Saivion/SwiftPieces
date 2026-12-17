"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Live shader grounds for landing tiles (Saivion, 2026-12-15: bento tiles on shaders like MobileShaders,
 * "complementing it in a different way so we're not overdoing it with the same shader"). Foundation
 * Light stays the brand's glossy light; these three are its quieter companions, in Foundation Light's
 * red, blush and pearl on ink, and each echoes the gutter grid's own marks:
 *
 * - `dither`: a slow colour field printed through a 4x4 Bayer dither (the grid's hatched blocks).
 * - `contour`: the same kind of field drawn as hairline contours (the grid's lines).
 * - `halftone`: the field as a dot screen (the grid's dotted blocks).
 * - `aura`: the field as a soft glow with film grain, the quietest of them.
 * - `fluted`: the glow seen through fluted glass, vertical ribs that bend it.
 * - `mesh`: a hairline grid warped by the field, its crossings lit where the colour is.
 *
 * One small WebGL2 canvas per tile, drawn at about 24 frames a second, only while on screen and in a
 * visible tab; Reduce Motion gets one still frame. Without WebGL2 the CSS stand-in stays.
 */
export type TileShaderMode = "dither" | "contour" | "halftone" | "aura" | "fluted" | "mesh";

const MODES: Record<TileShaderMode, number> = { dither: 0, contour: 1, halftone: 2, aura: 3, fluted: 4, mesh: 5 };
const FALLBACK = "radial-gradient(90% 80% at 30% 30%, #ff000055, transparent 60%), radial-gradient(80% 70% at 75% 75%, #ffc1d655, transparent 60%), #120b0c";

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 res; uniform float t; uniform int mode; uniform float seed; uniform float dpr;
out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float v = 0., a = .5; for (int k = 0; k < 4; k++) { v += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
// Ink, wine, the one red #ff0000, a lit red, blush, pearl: Foundation Light's Chrome red colours on the
// site's dark ground (2026-12-17; lilac and teal retired).
vec3 pal(float v) {
  vec3 c0 = vec3(.071, .043, .047), c1 = vec3(.29, .04, .03), c2 = vec3(1., 0., 0.),
       c3 = vec3(1., .32, .32), c4 = vec3(1., .757, .839), c5 = vec3(1., .945, .961);
  v = clamp(v, 0., 1.) * 5.;
  if (v < 1.) return mix(c0, c1, v); if (v < 2.) return mix(c1, c2, v - 1.);
  if (v < 3.) return mix(c2, c3, v - 2.); if (v < 4.) return mix(c3, c4, v - 3.); return mix(c4, c5, v - 4.);
}
float field(vec2 uv) {
  vec2 q = vec2(fbm(uv * 1.3 + vec2(t * .021, -t * .017)), fbm(uv * 1.3 + vec2(3.2, 1.7) - t * .015));
  float f = fbm(uv * 1.1 + q * 1.6 + vec2(-t * .012, t * .01));
  return smoothstep(.22, .82, f);
}
float bayer(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.));
  int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return float(b[i.y * 4 + i.x]) / 16.;
}
void main() {
  vec2 px = gl_FragCoord.xy / dpr;
  vec2 uv = px / 260.;
  if (mode == 0) {
    vec2 cell = floor(px / 3.);
    float f = field(cell * 3. / 260.);
    f = pow(f, 1.6);
    float lv = floor(f * 6. + bayer(cell)) / 6.;
    o = vec4(pal(lv * .92), 1.);
  } else if (mode == 1) {
    float f = field(uv);
    float k = f * 8.;
    float w = fwidth(k);
    float line = 1. - smoothstep(0., w * 1.2, min(fract(k), 1. - fract(k)));
    vec3 c = pal(.3 + f * .7);
    o = vec4(mix(pal(.03) + c * .05, c, clamp(line, 0., 1.) * .8 * smoothstep(.05, .3, f)), 1.);
  } else if (mode == 3) {
    float f = field(uv * .7);
    float g = h(gl_FragCoord.xy + fract(t) * 91.) - .5;
    o = vec4(pal(pow(f, 1.25) * .95) + g * .05, 1.);
  } else if (mode == 4) {
    float w = 34.;
    float r = fract(px.x / w);
    float bend = (r - .5) * .55 + sin(r * 3.14159) * .08;
    vec2 q = vec2(px.x + bend * w * 3.2, px.y) / 260.;
    float f = field(q * .8);
    float shade = .78 + .3 * sin(r * 3.14159);
    o = vec4(pal(pow(f, 1.3) * .95) * shade + .04 * smoothstep(.9, 1., r), 1.);
  } else if (mode == 5) {
    float f = field(uv * .8);
    vec2 wp = px + vec2(fbm(uv + t * .02), fbm(uv + 4.1 - t * .02)) * 70.;
    vec2 gg = abs(fract(wp / 28.) - .5) * 28.;
    float line = 1. - smoothstep(0., 1.1, min(gg.x, gg.y));
    vec3 c = pal(.25 + pow(f, 1.2) * .75);
    o = vec4(pal(.03) + c * (line * (.15 + .85 * f)) + c * f * .06, 1.);
  } else {
    float s = 8.;
    vec2 cell = floor(px / s) * s + s * .5;
    float f = field(cell / 260.);
    f = pow(f, 1.4);
    float r = sqrt(f) * s * .48;
    float d = length(px - cell);
    float dot_ = 1. - smoothstep(r - .7, r + .7, d);
    o = vec4(mix(pal(.03), pal(.2 + f * .8), dot_ * step(.04, f)), 1.);
  }
}`;

export function TileShader({ mode, seed = 1, className }: { mode: TileShaderMode; seed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 block size-full";
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    gl.uniform1i(u("mode"), MODES[mode]);
    gl.uniform1f(u("seed"), seed);
    host.appendChild(canvas);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dpr = 1;
    const size = () => {
      const r = host.getBoundingClientRect();
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("res"), canvas.width, canvas.height);
      gl.uniform1f(u("dpr"), dpr);
    };
    // A fixed start per tile, so the still frame (and the first frame) differs from tile to tile.
    const t0 = performance.now() - seed * 37_000;
    const draw = (now: number) => {
      gl.uniform1f(u("t"), (now - t0) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let raf = 0;
    let last = 0;
    let onScreen = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 40) return;
      last = now;
      draw(now);
    };
    const run = () => {
      const go = onScreen && !document.hidden && !reduced;
      if (go && !raf) raf = requestAnimationFrame(tick);
      if (!go && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      run();
    });
    io.observe(host);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [mode, seed]);

  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div ref={ref} className="absolute inset-0" style={{ background: FALLBACK }} />
      {/* A dark wash from the top left, where the tile's words sit. */}
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#0b0708f0_0%,#0b0708a0_32%,transparent_62%)]" />
    </div>
  );
}
