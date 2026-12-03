// App Icon Studio builds every icon from a recipe (a mark, a style, a colour). These hold the promise
// that makes: whatever a person picks, the icon fits what Apple's formats take (at most four groups,
// colours in Display P3, all six renditions), the mark stays readable, and nothing leaves the studio
// that the export can't write.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GROUPS_FRONT_FIRST, iconJson, type LayerAssets } from "./export/icon-json";
import { BOX, SPARKLE, markOf } from "./library";
import { MAX_GROUPS, RENDITIONS, assetName, contrast, fillMid, p3, resolve, studioInUse, type Fill, type IconDoc } from "./model";
import { COLOURS, DEFAULT_RECIPE, STYLES, buildIcon, cleanRecipe, deep, lit, tone, type Recipe } from "./styles";

const assetsFor = (doc: IconDoc) => {
  const out: Record<string, LayerAssets> = {};
  for (const g of doc.groups) for (const l of g.layers) out[l.id] = { base: `${l.id}.svg` };
  return out;
};
type J = { fill: unknown; groups: Array<{ name: string; layers: Array<Record<string, unknown>> }>; "supported-platforms": Record<string, unknown> };
const json = (doc: IconDoc) => iconJson(doc, assetsFor(doc), []) as unknown as J;
const every = (fn: (doc: IconDoc, label: string, recipe: Recipe) => void) => {
  for (const s of STYLES) for (const c of COLOURS) {
    const recipe = { ...DEFAULT_RECIPE, style: s.id, colour: c.hex };
    fn(buildIcon("Grid", recipe), `${s.id} in ${c.name}`, recipe);
  }
};

test("colours are written in Display P3", () => {
  assert.match(p3("#ffffff"), /^display-p3:1\.00000,1\.00000,1\.00000,1\.00000$/);
  assert.match(p3("#000000", 0.5), /^display-p3:0\.00000,0\.00000,0\.00000,0\.50000$/);
  // A saturated sRGB red sits inside P3, so every channel stays between 0 and 1.
  const parts = p3("#ff0000").slice("display-p3:".length).split(",").map(Number);
  assert.equal(parts.length, 4);
  for (const v of parts) assert.ok(v >= 0 && v <= 1);
  assert.ok(parts[0] < 1 && parts[1] > 0);
});

test("tones stay real colours and move the way they say", () => {
  for (const c of COLOURS) {
    for (const hex of [tone(c.hex, { l: 0.3 }), tone(c.hex, { l: -0.4 }), tone(c.hex, { to: 0.95, c: 0.3, h: 40 }), deep(c.hex, 0.2), lit(c.hex, 0.15)]) assert.match(hex, /^#[0-9a-f]{6}$/, c.name);
    assert.ok(contrast(lit(c.hex, 0.1), "#000000") > contrast(deep(c.hex, 0.1), "#000000"), c.name);
  }
  // A grey has no hue to lose: it stays grey.
  const g = tone("#808080", { l: 0.1 });
  assert.ok(new Set([g.slice(1, 3), g.slice(3, 5), g.slice(5, 7)]).size <= 2, g);
});

test("every style in every colour is an icon Apple's format can hold", () => {
  every((doc, label) => {
    assert.ok(doc.groups.length >= 1 && doc.groups.length <= MAX_GROUPS, label);
    assert.ok(doc.groups.every((g) => g.layers.length >= 1), label);
    const j = json(doc);
    assert.ok(j.fill, label);
    assert.equal(j.groups.length, doc.groups.length, label);
    assert.deepEqual(j["supported-platforms"], { squares: "shared" }, label);
    const names = j.groups.flatMap((g) => g.layers.map((l) => l["image-name"]));
    assert.equal(new Set(names).size, names.length, label);
    for (const r of RENDITIONS) assert.ok(resolve(doc, r.id).groups.length >= 1, `${label} in ${r.id}`);
  });
});

test("no style reaches past what the export writes", () => {
  every((doc, label) => {
    assert.ok(Object.values(studioInUse(doc)).every((on) => !on), label);
    assert.ok(doc.groups.every((g) => !g.refraction.base.on), label);
    assert.equal(doc.variants.length, 0, label);
  });
});

test("the mark reads against what is behind it, in Light and in Dark", () => {
  const mid = (f: Fill | "artwork") => fillMid(f);
  every((doc, label) => {
    for (const a of ["base", "dark"] as const) {
      const layers = doc.groups.flatMap((g) => g.layers.map((l) => ({ l, g })));
      const at = layers.map((x) => x.l.role).lastIndexOf("mark");
      const mark = layers[at];
      // What the mark sits on: the nearest solid part behind it, else the tile.
      const behind = layers.slice(0, at).reverse().find((x) => x.l.role === "part" && x.g.translucency.base.value < 0.5);
      const bg = doc.background[a] ?? doc.background.base;
      const ground = behind ? mid(behind.l.fill[a] ?? behind.l.fill.base) : mid(bg);
      const ink = mid(mark.l.fill[a] ?? mark.l.fill.base);
      // Clear is glass on its own colour by design: its edge light carries it.
      const floor = doc.look === "clear" ? 1.05 : 1.45;
      assert.ok(contrast(ink, ground) >= floor, `${label} ${a}: ${ink} on ${ground} is ${contrast(ink, ground).toFixed(2)}`);
    }
  });
});

test("groups are written in the order the format reads them", () => {
  const doc = buildIcon("Order", { ...DEFAULT_RECIPE, style: "stack" });
  const ours = doc.groups.map((g) => g.name);
  assert.deepEqual(json(doc).groups.map((g) => g.name), GROUPS_FRONT_FIRST ? [...ours].reverse() : ours);
});

test("the same recipe always builds the same icon", () => {
  const recipe: Recipe = { ...DEFAULT_RECIPE, style: "halo", colour: "#ff4438", tune: { size: 1.2, glass: 0.8, shadow: 0.1 } };
  assert.equal(JSON.stringify(buildIcon("Same", recipe)), JSON.stringify(buildIcon("Same", recipe)));
  assert.deepEqual(markOf(buildIcon("Same", recipe)), SPARKLE);
});

test("fine-tuning moves the mark's size, the glass and the shadow, inside safe limits", () => {
  const at = (tune: Recipe["tune"]) => buildIcon("Tune", { ...DEFAULT_RECIPE, style: "plate", tune });
  const base = at({ size: 1, glass: 0.5, shadow: 0.5 }), big = at({ size: 1.4, glass: 1, shadow: 1 }), small = at({ size: 0.6, glass: 0, shadow: 0 });
  const mark = (d: IconDoc) => d.groups.flatMap((g) => g.layers).find((l) => l.role === "mark")!;
  assert.ok(mark(big).position.scale > mark(base).position.scale && mark(base).position.scale > mark(small).position.scale);
  assert.ok(big.groups[0].translucency.base.value > base.groups[0].translucency.base.value);
  assert.ok(big.groups[0].translucency.base.value <= 0.95);
  assert.equal(small.groups[0].shadow.base.opacity, 0);
  // The plate is the style's own: tuning never resizes it.
  assert.equal(big.groups[0].layers[0].position.scale, small.groups[0].layers[0].position.scale);
});

test("a recipe read back from storage is put right", () => {
  const r = cleanRecipe({ style: "nope" as never, colour: "red", tune: { size: 9, glass: -2, shadow: Number.NaN } });
  assert.equal(r.style, STYLES[0].id);
  assert.equal(r.colour, DEFAULT_RECIPE.colour);
  assert.deepEqual(r.tune, { size: 1.4, glass: 0, shadow: 0.5 });
  assert.deepEqual(cleanRecipe(undefined).mark, SPARKLE);
});

test("an upload keeps its own colours only when asked, and its echo never does", () => {
  const upload = { kind: "upload" as const, asset: "a1", mime: "image/png" as const };
  const kept = buildIcon("Up", { ...DEFAULT_RECIPE, mark: upload, keepColours: true, style: "echo" });
  const marks = kept.groups.flatMap((g) => g.layers);
  assert.equal(marks.at(-1)!.fill.base, "artwork");
  assert.notEqual(marks[0].fill.base, "artwork");
  const dressed = buildIcon("Up", { ...DEFAULT_RECIPE, mark: upload, style: "bold" });
  assert.notEqual(dressed.groups[0].layers[0].fill.base, "artwork");
});

test("asset names are ones Xcode accepts", () => {
  assert.equal(assetName("my app 2!"), "MyApp2");
  assert.equal(assetName("9 lives"), "Lives");
});

test("the symbol library is unique paths in the 256 box, with its licence beside it", () => {
  const file = JSON.parse(readFileSync(join(process.cwd(), "public/icon-studio/glyphs.json"), "utf8")) as { glyphs: Array<{ id: string; name: string; group: string; d: string }> };
  assert.ok(file.glyphs.length >= 300);
  assert.equal(new Set(file.glyphs.map((g) => g.id)).size, file.glyphs.length);
  for (const g of file.glyphs) {
    assert.ok(g.d.startsWith("M"), g.id);
    const first = g.d.match(/^M(-?[\d.]+)[ ,](-?[\d.]+)/);
    assert.ok(first && Number(first[1]) >= 0 && Number(first[1]) <= BOX && Number(first[2]) >= 0 && Number(first[2]) <= BOX, g.id);
  }
  assert.match(readFileSync(join(process.cwd(), "public/icon-studio/LICENSES.txt"), "utf8"), /MIT License/);
});
