// Writes Apple's icon.json (the manifest inside an AppIcon.icon bundle) from a document. Apple does
// not publish the schema; these are the keys Icon Composer files are known to carry (kebab-case,
// per-appearance values under `<key>-specializations`, colours as display-p3 strings). Kept free of
// the browser so it is tested directly (icon-json.test.ts).
//
// Two things here follow the product spec and still need a file saved by Icon Composer 2 on a Mac
// to confirm: the keys for refraction and for Inside/Outside highlights (REFRACTION_KEY,
// SPECULAR_PLACEMENT_KEY), and the order of `groups` (GROUPS_FRONT_FIRST).
import { MAX_GROUPS, fillColors, p3, type Fill, type Group, type IconDoc, type Layer, type Vary } from "../model";

/** icon.json lists groups the way Icon Composer's sidebar does: the front group first. */
export const GROUPS_FRONT_FIRST = true;
export const REFRACTION_KEY = "refraction";
export const SPECULAR_PLACEMENT_KEY = "specular-placement";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Spec<T> = Array<{ appearance?: "dark" | "tinted"; value: T }>;

const fillJson = (f: Fill): Json => {
  const [from, to] = fillColors(f);
  return f.kind === "solid" ? { solid: p3(f.color) } : { "linear-gradient": [p3(from), p3(to)], orientation: { start: point(f.angle, -1), stop: point(f.angle, 1) } };
};
/** A gradient's end as icon.json holds it: a point in the unit square, y down. */
function point(angle: number, dir: 1 | -1) {
  const a = (angle * Math.PI) / 180;
  return { x: Number((0.5 + (Math.sin(a) * dir) / 2).toFixed(4)), y: Number((0.5 - (Math.cos(a) * dir) / 2).toFixed(4)) };
}

/** `key` with its base value, plus `key-specializations` when Dark or Mono differ. Mono is written as the "tinted" appearance. */
function put<T>(out: Record<string, Json>, key: string, v: Vary<T>, to: (x: T) => Json, skipBase?: (x: T) => boolean) {
  if (!skipBase?.(v.base)) out[key] = to(v.base);
  const spec: Spec<Json> = [];
  if (v.dark !== undefined) spec.push({ appearance: "dark", value: to(v.dark) });
  if (v.mono !== undefined) spec.push({ appearance: "tinted", value: to(v.mono) });
  if (spec.length) out[`${key}-specializations`] = spec as unknown as Json;
}

/** The file a layer's art is written to in Assets/, per appearance when its picture differs. */
export type LayerAssets = { base: string; dark?: string; mono?: string };
/** A baked studio layer: plain images over everything, the highlights added as light. */
export type BakedLayer = { name: string; blend?: "plus-lighter"; assets: LayerAssets };

function layerJson(l: Layer, assets: LayerAssets): Json {
  const out: Record<string, Json> = { "image-name": assets.base, name: l.name };
  const spec: Spec<Json> = [];
  if (assets.dark) spec.push({ appearance: "dark", value: assets.dark });
  if (assets.mono) spec.push({ appearance: "tinted", value: assets.mono });
  if (spec.length) out["image-name-specializations"] = spec as unknown as Json;
  // The art is written already placed on the canvas and already in its Default colours, so only
  // what differs is said here.
  const fills: Vary<Fill | "artwork"> = l.fill;
  const fspec: Spec<Json> = [];
  if (fills.dark && fills.dark !== "artwork" && !assets.dark) fspec.push({ appearance: "dark", value: fillJson(fills.dark) });
  if (fills.mono && fills.mono !== "artwork" && !assets.mono) fspec.push({ appearance: "tinted", value: fillJson(fills.mono) });
  if (fspec.length) out["fill-specializations"] = fspec as unknown as Json;
  if (!l.glass) out.glass = false;
  if (l.blend && l.blend !== "normal") out["blend-mode"] = l.blend;
  put(out, "opacity", l.opacity, (x) => Number(x.toFixed(3)), (x) => x >= 0.999);
  if (l.hidden) put(out, "hidden", l.hidden, (x) => x, (x) => !x);
  return out;
}

function groupJson(g: Group, assets: Record<string, LayerAssets>): Json {
  const out: Record<string, Json> = { name: g.name, layers: orderOf(g.layers).map((l) => layerJson(l, assets[l.id])) };
  if (g.layers.length > 1) out.lighting = g.lighting;
  put(out, "specular", g.specular, (x) => x !== "off");
  const placed = (["base", "dark", "mono"] as const).some((a) => g.specular[a] === "inside" || g.specular[a] === "outside");
  if (placed) put(out, SPECULAR_PLACEMENT_KEY, g.specular, (x) => (x === "off" ? "automatic" : x));
  put(out, "blur-material", g.blur, (x) => Number(x.toFixed(3)));
  put(out, "translucency", g.translucency, (x) => ({ enabled: x.on, value: Number(x.value.toFixed(3)) }));
  put(out, "shadow", g.shadow, (x) => ({ kind: x.kind === "chromatic" ? "layer-color" : x.kind, opacity: Number(x.opacity.toFixed(3)) }));
  if ((["base", "dark", "mono"] as const).some((a) => g.refraction[a]?.on)) put(out, REFRACTION_KEY, g.refraction, (x) => ({ enabled: x.on, strength: Number(x.strength.toFixed(3)), height: Number(x.height.toFixed(3)) }));
  put(out, "opacity", g.opacity, (x) => Number(x.toFixed(3)), (x) => x >= 0.999);
  return out;
}

const orderOf = <T,>(list: T[]): T[] => (GROUPS_FRONT_FIRST ? [...list].reverse() : list);

/**
 * The manifest. `assets` names each layer's file(s); `baked` adds one more group of plain image
 * layers (glass off) holding the studio effects. Throws when the icon has more groups than the
 * format holds: the export's checks offer the fix before this is reached.
 */
export function iconJson(doc: IconDoc, assets: Record<string, LayerAssets>, baked: BakedLayer[] = []): Record<string, Json> {
  const groups = doc.groups.filter((g) => g.layers.length);
  if (groups.length + (baked.length ? 1 : 0) > MAX_GROUPS) throw new Error(`An .icon holds at most ${MAX_GROUPS} groups.`);
  const out: Record<string, Json> = {};
  put(out, "fill", doc.background, fillJson);
  const list: Json[] = groups.map((g) => groupJson(g, assets));
  if (baked.length) {
    const layers = orderOf(baked).map((b): Json => {
      const l: Record<string, Json> = { "image-name": b.assets.base, name: b.name, glass: false };
      if (b.assets.dark) l["image-name-specializations"] = [{ appearance: "dark", value: b.assets.dark }];
      // Coloured fringes and glows have no place in a luminance-only annotation.
      l["hidden-specializations"] = [{ appearance: "tinted", value: true }];
      if (b.blend) l["blend-mode"] = b.blend;
      return l;
    });
    list.push({ name: "Studio effects", layers, specular: false, shadow: { kind: "none", opacity: 0 }, translucency: { enabled: false, value: 0 } });
  }
  out.groups = orderOf(list);
  out["supported-platforms"] = { ...(doc.platforms.squares ? { squares: "shared" } : {}), ...(doc.platforms.circles ? { circles: ["watchOS"] } : {}) };
  return out;
}

/** How many of the format's groups an export uses, with or without the baked one. */
export const groupBudget = (doc: IconDoc, baked: boolean) => doc.groups.filter((g) => g.layers.length).length + (baked ? 1 : 0);
