// A template's real screens: the app's own screens, cut at load time from its live App Store
// screenshots (hotlinked from Apple's image CDN, never copied into this site). A screen's id is the
// store image's URL with the cut in its hash: `https://…/1290x2796bb.jpg#cut=x,y,w,h,r`, where x, y,
// w and h are fractions of the store image and r is the screen's tilt in degrees.
import type { Drawable } from "./render";

export type Cut = { x: number; y: number; w: number; h: number; r: number };

/** Whether an image id is a store screen (lives on Apple's CDN, not in this browser). */
export const isStoreScreen = (id: string | undefined) => !!id && id.startsWith("https://");

/** A store screenshot's URL at the size the studio cuts from. */
export const storeImage = (url: string) => url.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/, "/1290x2796bb.$1");

export const screenId = (url: string, c: Cut) => `${storeImage(url)}#cut=${[c.x, c.y, c.w, c.h, c.r].map((n) => +n.toFixed(4)).join(",")}`;

function parse(id: string): { src: string; cut: Cut | null } {
  const [src, hash] = id.split("#");
  const m = hash?.match(/^cut=(.+)$/);
  if (!m) return { src, cut: null };
  const [x, y, w, h, r = 0] = m[1].split(",").map(Number);
  return { src, cut: { x, y, w, h, r } };
}

const cache = new Map<string, Promise<Drawable | null>>();

/** Loads a store screen, cut out and turned upright, as a canvas the renderer draws like any screenshot. */
export function loadStoreScreen(id: string): Promise<Drawable | null> {
  const hit = cache.get(id);
  if (hit) return hit;
  const { src, cut } = parse(id);
  const job = new Promise<Drawable | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onerror = () => resolve(null);
    img.onload = () => {
      if (!cut) return resolve(img);
      const W = img.naturalWidth;
      const H = img.naturalHeight;
      // A hair inside the found edge, so no sliver of the store shot's own bezel comes along.
      const w = Math.round(cut.w * W * 0.985);
      const h = Math.round(cut.h * H - cut.w * W * 0.015);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      // Undo the tilt round the screen's centre, then lift it out.
      ctx.translate(w / 2, h / 2);
      ctx.rotate((-cut.r * Math.PI) / 180);
      ctx.translate(-(cut.x + cut.w / 2) * W, -(cut.y + cut.h / 2) * H);
      // Rotation is applied in image space, so the cut's box is the unrotated screen round its centre.
      ctx.drawImage(img, 0, 0);
      resolve(c);
    };
    img.src = src;
  });
  cache.set(id, job);
  return job;
}
