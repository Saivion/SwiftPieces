// App Icon Studio's document against what Apple's formats take: an Icon Composer file holds at most
// four groups, colours are written in Display P3, every look and arrangement resolves in all six
// renditions, and an alternate-icon family gets asset names Xcode accepts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runChecks } from "./checks";
import { familyNames, swiftPicker } from "./export/family";
import { GROUPS_FRONT_FIRST, groupBudget, iconJson, type LayerAssets } from "./export/icon-json";
import { ARRANGEMENTS, BOX, LOOKS, SCENES, SPARKLE, applyLook, arrange, blankDoc, buildScene, sampleDoc } from "./library";
import { MAX_GROUPS, RENDITIONS, STUDIO_ROUTE, applyVariant, assetName, newGroup, newLayer, p3, resolve, solid, type IconDoc } from "./model";

const assetsFor = (doc: IconDoc) => {
  const out: Record<string, LayerAssets> = {};
  for (const g of doc.groups) for (const l of g.layers) out[l.id] = { base: `${l.id}.svg` };
  return out;
};
type J = { fill: unknown; groups: Array<{ name: string; layers: Array<Record<string, unknown>> }>; "supported-platforms": Record<string, unknown> };
const json = (doc: IconDoc, baked = false) => iconJson(doc, assetsFor(doc), baked ? [{ name: "Highlights", blend: "plus-lighter", assets: { base: "baked.png" } }] : []) as unknown as J;

test("colours are written in Display P3", () => {
  assert.match(p3("#ffffff"), /^display-p3:1\.00000,1\.00000,1\.00000,1\.00000$/);
  assert.match(p3("#000000", 0.5), /^display-p3:0\.00000,0\.00000,0\.00000,0\.50000$/);
  // A saturated sRGB red sits inside P3, so every channel stays between 0 and 1.
  const parts = p3("#ff0000").slice("display-p3:".length).split(",").map(Number);
  assert.equal(parts.length, 4);
  for (const v of parts) assert.ok(v >= 0 && v <= 1);
  assert.ok(parts[0] < 1 && parts[1] > 0);
});

test("the sample icon writes an icon.json Icon Composer can hold", () => {
  const doc = sampleDoc();
  const j = json(doc);
  assert.ok(j.fill);
  assert.ok(j.groups.length >= 1 && j.groups.length <= MAX_GROUPS);
  assert.deepEqual(j["supported-platforms"], { squares: "shared" });
  const names = j.groups.flatMap((g) => g.layers.map((l) => l["image-name"]));
  assert.equal(names.length, doc.groups.flatMap((g) => g.layers).length);
  assert.equal(new Set(names).size, names.length);
});

test("groups are written in the order the format reads them", () => {
  const doc = arrange(blankDoc("Order"), "stack", SPARKLE);
  const j = json(doc);
  const ours = doc.groups.filter((g) => g.layers.length).map((g) => g.name);
  assert.deepEqual(j.groups.map((g) => g.name), GROUPS_FRONT_FIRST ? [...ours].reverse() : ours);
});

test("a baked effects group goes in front and counts toward the four", () => {
  const doc = arrange(blankDoc("Baked"), "stack", SPARKLE);
  const j = json(doc, true);
  assert.equal(j.groups.length, groupBudget(doc, true));
  assert.equal(j.groups[GROUPS_FRONT_FIRST ? 0 : j.groups.length - 1].layers[0]["image-name"], "baked.png");
  assert.equal(j.groups[GROUPS_FRONT_FIRST ? 0 : j.groups.length - 1].layers[0]["glass"], false);
});

test("Apple Watch adds the circles platform", () => {
  const doc = { ...sampleDoc(), platforms: { squares: true, circles: true } };
  assert.ok("circles" in json(doc)["supported-platforms"]);
});

test("every arrangement and look stays inside four groups and resolves in all six renditions", () => {
  for (const a of ARRANGEMENTS) {
    for (const look of LOOKS) {
      const doc = applyLook(arrange(blankDoc("Grid"), a.id, SPARKLE), look);
      assert.ok(doc.groups.length <= MAX_GROUPS, `${a.id} + ${look.id}: ${doc.groups.length} groups`);
      for (const r of RENDITIONS) {
        for (const f of ["studio", "native"] as const) {
          const res = resolve(doc, r.id, f);
          assert.ok(res.groups.length >= 1, `${a.id} + ${look.id} in ${r.id}`);
        }
      }
      assert.ok(json(doc).groups.length <= MAX_GROUPS);
    }
  }
});

test("every scene builds layers inside four groups", () => {
  for (const s of SCENES) {
    const groups = buildScene(s);
    assert.ok(groups.length >= 1 && groups.length <= MAX_GROUPS, s.id);
    assert.ok(groups.every((g) => g.layers.length >= 1), s.id);
  }
});

test(".icon view drops what Apple's format has no place for", () => {
  const doc = { ...sampleDoc(), studio: { ...sampleDoc().studio, dispersion: { base: 0.6 }, grain: { base: 0.4 } } };
  const studio = resolve(doc, "default", "studio"), native = resolve(doc, "default", "native");
  assert.ok(JSON.stringify(studio) !== JSON.stringify(native));
  assert.deepEqual(Object.keys(STUDIO_ROUTE).sort(), ["dispersion", "glow", "grain", "highlight"]);
});

test("too many groups fails the check and its fix brings the icon back to four", () => {
  const base = sampleDoc();
  const extra = Array.from({ length: MAX_GROUPS + 1 - base.groups.length }, (_, i) => newGroup(`Extra ${i}`, [newLayer(`Dot ${i}`, { kind: "shape", id: "dot" }, solid("#ffffff"))]));
  const doc = { ...base, groups: [...base.groups, ...extra] };
  const check = runChecks(doc).find((c) => c.id === "groups")!;
  assert.equal(check.level, "fail");
  assert.ok(check.fix);
  const fixed = check.fix!.apply(doc);
  assert.ok(fixed.groups.length <= MAX_GROUPS);
  assert.equal(fixed.groups.flatMap((g) => g.layers).length, doc.groups.flatMap((g) => g.layers).length);
  assert.equal(runChecks(fixed).find((c) => c.id === "groups")!.level, "pass");
});

test("every fix a check offers leaves a document that passes that check or gets no worse", () => {
  const rank = { pass: 0, warn: 1, fail: 2 };
  for (const a of ARRANGEMENTS) {
    const doc = arrange(blankDoc("Fix"), a.id, SPARKLE);
    for (const c of runChecks(doc)) {
      if (!c.fix) continue;
      const after = runChecks(c.fix.apply(doc)).find((x) => x.id === c.id)!;
      assert.ok(rank[after.level] <= rank[c.level], `${a.id}: ${c.id} went from ${c.level} to ${after.level}`);
    }
  }
});

test("alternate icons get distinct asset names Xcode accepts", () => {
  const doc = sampleDoc();
  const names = familyNames(doc);
  assert.equal(names.length, doc.variants.length + 1);
  assert.equal(names[0].asset, "AppIcon");
  assert.equal(new Set(names.map((n) => n.asset)).size, names.length);
  for (const n of names) assert.match(n.asset, /^[A-Za-z][A-Za-z0-9-]*$/);
  const swift = swiftPicker(doc);
  for (const n of names.slice(1)) assert.ok(swift.includes(`"${n.asset}"`), n.asset);
  assert.ok(swift.includes("setAlternateIconName"));
  assert.equal(assetName("my app 2!"), "MyApp2");
  for (const v of doc.variants) assert.ok(applyVariant(doc, v).groups.length === doc.groups.length);
});

test("the glyph library is unique paths in the 256 box, with its licence beside it", () => {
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
