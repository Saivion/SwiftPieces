// The stand-in for browsers without WebGL2: Canvas 2D only. It keeps the shadow, the translucency
// and a light on each layer's top edge; refraction, blur and dispersion need the GPU and are left out.
import { fillMid, rgbOf, type Resolved } from "../model";
import { drawLayers } from "./raster";
import type { RenderOptions } from "./renderer";

let layer: HTMLCanvasElement | null = null;

function tilePath(ctx: CanvasRenderingContext2D, size: number, mask: RenderOptions["mask"]) {
  ctx.beginPath();
  if (mask === "circle") ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  else if (mask === "squircle") {
    // A superellipse close to the system's continuous corner.
    const n = 5, r = size / 2;
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      const x = r + r * Math.sign(c) * Math.abs(c) ** (2 / n), y = r + r * Math.sign(s) * Math.abs(s) ** (2 / n);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
  } else ctx.rect(0, 0, size, size);
  ctx.closePath();
}

export function render2d(ctx: CanvasRenderingContext2D, scene: Resolved, o: RenderOptions) {
  const { size } = o;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  tilePath(ctx, size, o.mask);
  ctx.clip();
  const bg = scene.background;
  const a = (bg.angle * Math.PI) / 180;
  const vx = Math.sin(a) * size * 0.5, vy = -Math.cos(a) * size * 0.5;
  const grad = ctx.createLinearGradient(size / 2 - vx, size / 2 - vy, size / 2 + vx, size / 2 + vy);
  grad.addColorStop(0, bg.from);
  grad.addColorStop(1, bg.to);
  ctx.globalAlpha = bg.alpha;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;

  layer ??= document.createElement("canvas");
  layer.width = size;
  layer.height = size;
  const lctx = layer.getContext("2d")!;
  for (const g of scene.groups) {
    const sets = g.lighting === "combined" ? [g.layers] : g.layers.map((l) => [l]);
    for (const layers of sets) {
      if (!layers.length) continue;
      const fills = scene.mono ? layers.map((l) => ({ ...l, fill: { kind: "solid" as const, color: scene.mono!.ink }, opacity: l.opacity * (0.3 + 0.7 * rgbOf(fillMid(l.fill))[0]) })) : layers;
      drawLayers(lctx, fills, size, o.images);
      // A light on the top edge: the shape again in white, cut by itself moved down a little.
      lctx.save();
      lctx.globalCompositeOperation = "source-atop";
      const light = lctx.createLinearGradient(0, 0, 0, size);
      light.addColorStop(0, "rgba(255,255,255,0.35)");
      light.addColorStop(0.5, "rgba(255,255,255,0)");
      light.addColorStop(1, "rgba(0,0,0,0.12)");
      lctx.fillStyle = light;
      if (layers.some((l) => l.glass) && g.specular !== "off") lctx.fillRect(0, 0, size, size);
      lctx.restore();
      ctx.save();
      if (g.shadow.kind !== "none") {
        ctx.shadowColor = `rgba(0,0,0,${0.45 * g.shadow.opacity})`;
        ctx.shadowBlur = size * 0.035;
        ctx.shadowOffsetY = size * 0.014;
      }
      ctx.globalAlpha = g.opacity * (g.translucency.on ? 1 - g.translucency.value * 0.6 : 1);
      if (layers[0].blend === "plus-lighter" || layers[0].blend === "screen") ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}
