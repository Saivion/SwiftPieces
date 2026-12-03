// The Liquid Glass preview, in WebGL2. One pass per layer (or per group, when its layers are lit as
// one shape): each pass reads what is already drawn beneath it and lays the layer over it as glass:
// shadow and glow outside the shape, then inside it a bent, blurred view of what is beneath mixed
// with the layer's fill, and a band of light on its top and bottom edges. The parameters follow Icon
// Composer's; the studio's own effects (dispersion, glow, highlight size, grain) are extra terms in
// the same pass. A last pass cuts the tile's shape and lights its rim.
//
// This is a preview. The system draws the final icon, and Apple's renderer is private.
import { fillMid, luminance, rgbOf, type RGroup, type RLayer, type Resolved } from "../model";
import { colourKey, drawLayers, shapeKey, type Images } from "./raster";
import { distanceField } from "./sdf";
import { render2d } from "./fallback-2d";

export type Mask = "squircle" | "circle" | "none";
export type RenderOptions = {
  /** Pixels across. */
  size: number;
  mask: Mask;
  images: Images;
  /** Where the light comes from, as a unit vector on screen (y down). Straight above by default. */
  light?: [number, number];
  /** Parts the layers in depth: how far the front layer slides, as a share of the canvas. */
  parallax?: [number, number];
};

const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const BG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec3 uFrom, uTo; uniform vec2 uDir; uniform float uAlpha;
void main(){
  float t = clamp(dot(uv-.5, uDir)+.5, 0., 1.);
  o = vec4(mix(uFrom, uTo, t)*uAlpha, uAlpha);
}`;

const GLASS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uUnder, uShape, uSdf;
uniform vec2 uShift, uLight;
uniform float uSdfPx;       // one distance-field texel, in uv
uniform float uOpacity, uTransl, uBlur, uRefr, uHeight, uSpec, uPlace, uShadow, uGlass, uEdge, uPlus;
uniform float uDisp, uGlow, uHlw, uHlb, uGrain, uMono;
uniform vec3 uShadowCol, uGlowCol, uInk;

vec4 under(vec2 p){ return texture(uUnder, vec2(p.x, 1.-p.y)); }
float sdf(vec2 p){ return texture(uSdf, p).r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec4 blurAt(vec2 p, float r){
  if (r < .0004) return under(p);
  vec4 acc = vec4(0.);
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.39996323, k = sqrt((float(i) + .5) / 16.);
    acc += under(p + vec2(cos(a), sin(a)) * k * r);
  }
  return acc / 16.;
}

void main(){
  vec2 suv = uv - uShift;
  float d = sdf(suv);
  vec4 shape = texture(uShape, suv);
  float a = shape.a;
  vec3 fill = a > .001 ? shape.rgb / a : vec3(0.);
  float e = uSdfPx * 3.;
  vec2 g = vec2(sdf(suv + vec2(e,0.)) - sdf(suv - vec2(e,0.)), sdf(suv + vec2(0.,e)) - sdf(suv - vec2(0.,e)));
  vec2 n = length(g) > 1e-6 ? normalize(g) : vec2(0.);

  vec4 base = under(uv);

  // Shadow: the shape nudged down and softened.
  float sd = sdf(suv - vec2(0., .013));
  float sh = 1. - smoothstep(-.014, .03, sd);
  sh = sh * sh * uShadow * .5;
  base = base * (1. - sh) + vec4(uShadowCol * sh, sh);

  // Glow (studio): the layer's colour falling off beyond its edge.
  float gl = exp(-max(d, 0.) / .045) * uGlow * .8;
  base.rgb += uGlowCol * gl * (1. - base.a * .35);
  base.a = base.a + gl * (1. - base.a);

  float face = pow(max(dot(n, uLight), 0.), 1.4) + .55 * pow(max(dot(n, -uLight), 0.), 1.4);
  float rim = .0125 * uHlw;

  // An outside highlight sits on what is beneath, hugging the edge.
  float outBand = uPlace * smoothstep(rim * .8, 0., d) * step(0., d);
  float specOut = face * outBand * uSpec * uHlb * .7;
  base.rgb += specOut;
  base.a = base.a + specOut * (1. - base.a);

  float inside = max(-d, 0.);
  float bevel = mix(.025, .14, uHeight);
  float slope = 1. - clamp(inside / bevel, 0., 1.);
  vec2 off = -n * slope * slope * uRefr * .075;
  float r = uBlur * .03;
  vec4 seen = blurAt(uv + off, r);
  if (uDisp > .001) {
    // Dispersion (studio): red, green and blue bend by different amounts.
    vec2 spread = n * slope * uDisp * .012;
    seen.r = blurAt(uv + off * (1. + uDisp * 1.1) + spread, r).r;
    seen.b = blurAt(uv + off * (1. - uDisp * .5) - spread, r).b;
  }

  float la = a * uOpacity;
  vec3 ink = fill;
  if (uMono > .5) {
    la *= dot(fill, vec3(.2126, .7152, .0722));
    ink = uInk;
  }
  // Glass is lit from above: a touch brighter at the top of the tile than at the bottom.
  ink *= mix(1., mix(1.05, .93, uv.y), uGlass);
  vec4 body = mix(vec4(min(ink, 1.), 1.), seen, uTransl * .9 * uGlass);
  // The glass's own thickness: a faint lift toward the edge.
  body.rgb += slope * slope * .05 * uGlass;
  body.rgb += (hash(floor(uv * 900.)) - .5) * uGrain * .16;
  // The inside highlight, and the dark line that defines the shape.
  float inBand = (1. - uPlace) * smoothstep(rim, 0., inside);
  body.rgb += face * inBand * uSpec * uHlb * .75;
  body.rgb *= 1. - smoothstep(.0045, 0., inside) * .2 * uEdge;
  body.a = max(body.a, .0);

  vec4 over = mix(base, vec4(body.rgb * body.a, body.a), la);
  vec4 plus = vec4(base.rgb + body.rgb * la, base.a + la * (1. - base.a));
  o = clamp(mix(over, plus, uPlus), 0., 1.);
}`;

const MASK = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uUnder; uniform float uMask, uPx, uRim;
float squircle(vec2 p){
  // A rounded box with continuous corners: the corner is measured in a norm a little past 2.
  float r = .46; vec2 q = abs(p) - (1. - r);
  vec2 m = max(q, 0.);
  float corner = pow(pow(m.x, 2.7) + pow(m.y, 2.7), 1. / 2.7);
  return corner + min(max(q.x, q.y), 0.) - r;
}
void main(){
  vec4 c = texture(uUnder, vec2(uv.x, 1.-uv.y));
  if (uMask < .5) { o = c; return; }
  vec2 p = (uv - .5) * 2.;
  float d = uMask < 1.5 ? squircle(p) : length(p) - 1.;
  float cov = clamp(.5 - d / (uPx * 2.), 0., 1.);
  // The tile's own rim, lit from above.
  float band = smoothstep(.016, 0., -d);
  float up = clamp(.5 - p.y * .9, 0., 1.), down = clamp(.5 + p.y * .9, 0., 1.);
  float rim = band * (up * up * .9 + down * down * .35) * uRim;
  c.rgb += rim * .2;
  c.a = c.a + rim * .2 * (1. - c.a);
  o = clamp(c, 0., 1.) * cov;
}`;

type Tex = { tex: WebGLTexture; used: number };
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

class GlassRenderer {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  lost = false;
  private bg: Program;
  private glass: Program;
  private maskP: Program;
  private fbo: [WebGLFramebuffer, WebGLFramebuffer];
  private tex: [WebGLTexture, WebGLTexture];
  private size = 0;
  private colours = new Map<string, Tex>();
  private fields = new Map<string, Tex>();
  private tick = 0;
  private scratch = document.createElement("canvas");

  constructor() {
    this.canvas = document.createElement("canvas");
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.canvas.addEventListener("webglcontextlost", () => { this.lost = true; });
    this.bg = this.program(BG);
    this.glass = this.program(GLASS);
    this.maskP = this.program(MASK);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    for (const pr of [this.bg, this.glass, this.maskP]) {
      const loc = gl.getAttribLocation(pr.p, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }
    this.tex = [gl.createTexture()!, gl.createTexture()!];
    this.fbo = [gl.createFramebuffer()!, gl.createFramebuffer()!];
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
  }

  private program(frag: string): Program {
    const gl = this.gl;
    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    const u: Program["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      if (info) u[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { p, u };
  }

  private resize(size: number) {
    if (this.size === size) return;
    const gl = this.gl;
    this.size = size;
    this.canvas.width = size;
    this.canvas.height = size;
    for (let i = 0; i < 2; i++) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.params();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[i]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex[i], 0);
    }
  }

  private params() {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Keeps the caches from growing without end: the least recently used textures go first. */
  private trim(cache: Map<string, Tex>, max: number) {
    if (cache.size <= max) return;
    const old = [...cache.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, cache.size - max);
    for (const [k, t] of old) {
      this.gl.deleteTexture(t.tex);
      cache.delete(k);
    }
  }

  /** The layers' picture and their distance field, as textures (cached until the art changes). */
  private shape(layers: RLayer[], raster: number, images: Images, stamp: number): { colour: WebGLTexture; field: WebGLTexture; fieldSize: number } {
    const gl = this.gl;
    const fieldSize = Math.min(raster, 512);
    const ck = colourKey(layers, raster) + "|" + stamp;
    const fk = shapeKey(layers, fieldSize) + "|" + stamp;
    let colour = this.colours.get(ck);
    let field = this.fields.get(fk);
    const c = this.scratch;
    if (!colour) {
      c.width = raster;
      c.height = raster;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      drawLayers(ctx, layers, raster, images);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      this.params();
      // Marked as just used before the cache is trimmed, or a full cache would drop the texture it was handed.
      colour = { tex, used: ++this.tick };
      this.colours.set(ck, colour);
      this.trim(this.colours, 96);
    }
    if (!field) {
      c.width = fieldSize;
      c.height = fieldSize;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      // The shape alone: a layer's opacity fades its colour, not its edge.
      drawLayers(ctx, layers, fieldSize, images, { opacity: false });
      const data = distanceField(ctx.getImageData(0, 0, fieldSize, fieldSize).data, fieldSize);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, fieldSize, fieldSize, 0, gl.RED, gl.FLOAT, data);
      this.params();
      field = { tex, used: ++this.tick };
      this.fields.set(fk, field);
      this.trim(this.fields, 64);
    }
    colour.used = field.used = ++this.tick;
    return { colour: colour.tex, field: field.tex, fieldSize };
  }

  private quad(target: WebGLFramebuffer | null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, this.size, this.size);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  render(scene: Resolved, o: RenderOptions, stamp: number) {
    const gl = this.gl;
    const size = Math.max(16, Math.min(2048, Math.round(o.size)));
    this.resize(size);
    const raster = size <= 300 ? 256 : size <= 640 ? 512 : 1024;
    const light = o.light ?? [0, -1];

    // The background.
    const bg = scene.background;
    const a = (bg.angle * Math.PI) / 180;
    gl.useProgram(this.bg.p);
    gl.uniform3fv(this.bg.u.uFrom, rgbOf(bg.from));
    gl.uniform3fv(this.bg.u.uTo, rgbOf(bg.to));
    gl.uniform2f(this.bg.u.uDir, Math.sin(a), -Math.cos(a));
    gl.uniform1f(this.bg.u.uAlpha, bg.alpha);
    let at = 0;
    this.quad(this.fbo[at]);

    const passes = passesOf(scene);
    const bgLum = luminance(bg.from) * 0.5 + luminance(bg.to) * 0.5;
    gl.useProgram(this.glass.p);
    const u = this.glass.u;
    passes.forEach((pass, i) => {
      const { group, layers } = pass;
      const { colour, field, fieldSize } = this.shape(layers, raster, o.images, stamp);
      const tone = fillMid(layers[layers.length - 1].fill);
      const glassOn = layers.some((l) => l.glass) ? 1 : 0;
      const depth = passes.length > 1 ? i / (passes.length - 1) : 1;
      // Before iOS 27 the highlight always sits inside the edge and nothing bends.
      const placement = scene.os === 26 ? "inside" : group.specular === "automatic" ? (luminance(tone) < bgLum ? "inside" : "outside") : group.specular;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[at]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, colour);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, field);
      gl.uniform1i(u.uUnder, 0);
      gl.uniform1i(u.uShape, 1);
      gl.uniform1i(u.uSdf, 2);
      gl.uniform2f(u.uShift, (o.parallax?.[0] ?? 0) * depth, (o.parallax?.[1] ?? 0) * depth);
      gl.uniform2f(u.uLight, light[0], light[1]);
      gl.uniform1f(u.uSdfPx, 1 / fieldSize);
      gl.uniform1f(u.uOpacity, group.opacity);
      gl.uniform1f(u.uGlass, glassOn);
      gl.uniform1f(u.uTransl, group.translucency.on ? group.translucency.value : 0);
      gl.uniform1f(u.uBlur, glassOn ? group.blur : 0);
      gl.uniform1f(u.uRefr, glassOn && group.refraction.on ? group.refraction.strength : 0);
      gl.uniform1f(u.uHeight, group.refraction.height);
      gl.uniform1f(u.uSpec, glassOn && group.specular !== "off" ? 1 : 0);
      gl.uniform1f(u.uPlace, placement === "outside" ? 1 : 0);
      gl.uniform1f(u.uShadow, group.shadow.kind === "none" ? 0 : group.shadow.opacity);
      gl.uniform3fv(u.uShadowCol, group.shadow.kind === "chromatic" && !scene.mono ? rgbOf(tone).map((v) => v * 0.45) : [0, 0, 0]);
      gl.uniform1f(u.uEdge, glassOn && scene.os === 27 ? 1 : 0);
      gl.uniform1f(u.uPlus, layers[0].blend === "plus-lighter" || layers[0].blend === "screen" ? 1 : 0);
      gl.uniform1f(u.uDisp, glassOn ? scene.studio.dispersion : 0);
      gl.uniform1f(u.uGlow, glassOn ? scene.studio.glow : 0);
      gl.uniform3fv(u.uGlowCol, rgbOf(scene.studio.glowColor ?? tone));
      gl.uniform1f(u.uHlw, scene.studio.hlWidth);
      gl.uniform1f(u.uHlb, scene.studio.hlStrength);
      gl.uniform1f(u.uGrain, glassOn ? scene.studio.grain : 0);
      gl.uniform1f(u.uMono, scene.mono ? 1 : 0);
      gl.uniform3fv(u.uInk, rgbOf(scene.mono?.ink ?? "#ffffff"));
      this.quad(this.fbo[1 - at]);
      at = 1 - at;
    });

    gl.useProgram(this.maskP.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[at]);
    gl.uniform1i(this.maskP.u.uUnder, 0);
    gl.uniform1f(this.maskP.u.uMask, o.mask === "none" ? 0 : o.mask === "squircle" ? 1 : 2);
    gl.uniform1f(this.maskP.u.uPx, 1 / size);
    gl.uniform1f(this.maskP.u.uRim, scene.background.alpha < 1 ? 1.6 : 1);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.quad(null);
  }
}

export type Pass = { group: RGroup; layers: RLayer[] };
/** The draw order: a group lit as one shape is one pass, otherwise each of its layers is its own. */
export function passesOf(scene: Resolved): Pass[] {
  const out: Pass[] = [];
  for (const g of scene.groups) {
    if (!g.layers.length) continue;
    if (g.lighting === "combined") out.push({ group: g, layers: g.layers });
    else for (const l of g.layers) out.push({ group: g, layers: [l] });
  }
  return out;
}

let shared: GlassRenderer | null = null;
let unsupported = false;
/** Bumped when an upload's picture arrives, so cached textures drawn without it are redrawn. */
let stamp = 0;
export const imagesChanged = () => { stamp++; };

/** Whether this browser draws the full glass (WebGL2), or the plainer Canvas 2D stand-in. */
export function glassSupport(): "webgl2" | "2d" {
  if (unsupported) return "2d";
  try {
    if (!shared || shared.lost) shared = new GlassRenderer();
    return "webgl2";
  } catch {
    unsupported = true;
    return "2d";
  }
}

/**
 * Draws one rendition of an icon onto `target` (resized to `size`). With WebGL2 this is the full
 * glass; without it, a Canvas 2D stand-in with shadow, translucency and edge light only.
 */
export function renderIcon(target: HTMLCanvasElement, scene: Resolved, o: RenderOptions) {
  const size = Math.max(16, Math.round(o.size));
  if (target.width !== size) target.width = size;
  if (target.height !== size) target.height = size;
  const ctx = target.getContext("2d");
  if (!ctx) return;
  if (glassSupport() === "webgl2" && shared) {
    try {
      shared.render(scene, { ...o, size }, stamp);
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(shared.canvas, 0, 0, size, size);
      return;
    } catch {
      unsupported = true;
    }
  }
  render2d(ctx, scene, { ...o, size });
}
