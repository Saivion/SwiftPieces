// Lining pieces up on a Screenshot Studio shot: a drag snaps a centre to the shot's middle (down and
// across) and to other pieces' centres, and the align buttons put a piece on an edge or a middle.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { aligned, alignedOn, dragged } from "./direct";
import type { Shot } from "./model";
import type { Hit } from "./render";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≈ ${b}`);
const W = 1000;
const H = 2000;
const box = (key: string, cx: number, cy: number, w = 200, h = 100, rotate = 0): Hit => ({ key, cx, cy, w, h, rotate, m: [1, 0, 0, 1] });
const shot = (over: Partial<Shot> = {}): Shot => ({ id: "s", layout: "free", image: {}, overlays: [{ id: "a", kind: "chip", text: "x", x: 0.3, y: 0.3, scale: 1, rotate: 0 }], ...over }) as Shot;

describe("dragging snaps both ways", () => {
  const badge = box("overlay:a", 300, 600);
  it("holds a centre to the shot's middle across", () => {
    const out = dragged({ shot: shot(), hit: badge, hits: [badge], gesture: "move", w: W, h: H, x: 300, y: 600 }, 505, 700);
    assert.equal(out.guides?.x, 0.5);
    near(out.shot.overlays![0].x, 0.5);
  });
  it("holds a centre to the shot's middle down", () => {
    const out = dragged({ shot: shot(), hit: badge, hits: [badge], gesture: "move", w: W, h: H, x: 300, y: 600 }, 400, 1006);
    assert.equal(out.guides?.y, 0.5);
    assert.equal(out.guides?.x, undefined);
    near(out.shot.overlays![0].y, 0.3 + 400 / H);
  });
  it("lines up with another piece's centre", () => {
    const other = box("device", 700, 1400, 500, 900);
    const out = dragged({ shot: shot(), hit: badge, hits: [badge, other], gesture: "move", w: W, h: H, x: 300, y: 600 }, 695, 650);
    assert.equal(out.guides?.x, 0.7);
  });
  it("Alt lets it go anywhere", () => {
    const out = dragged({ shot: shot(), hit: badge, hits: [badge], gesture: "move", w: W, h: H, x: 300, y: 600 }, 505, 1006, false, false);
    assert.equal(out.guides, undefined);
  });
});

describe("align buttons", () => {
  it("puts a piece on each edge and the middles, and knows where it sits", () => {
    const badge = box("overlay:a", 300, 600);
    for (const [edge, x, y] of [["left", 75 + 100, undefined], ["center", 500, undefined], ["right", 1000 - 75 - 100, undefined], ["top", undefined, 75 + 50], ["middle", undefined, 1000], ["bottom", undefined, 2000 - 75 - 50]] as const) {
      const next = aligned(shot(), badge, [badge], W, H, edge).overlays![0];
      if (x !== undefined) near(next.x * W, x);
      if (y !== undefined) near(next.y * H, y);
      const moved = box("overlay:a", x ?? 300, y ?? 600);
      assert.ok(alignedOn(moved, W, H).includes(edge));
    }
  });
  it("counts a turned piece's upright box", () => {
    const turned = box("overlay:a", 300, 600, 200, 100, 90);
    const next = aligned(shot(), turned, [turned], W, H, "left").overlays![0];
    near(next.x * W, 75 + 50);
  });
  it("lines the words up their own way too", () => {
    const words = { ...box("text", 500, 200, 880, 160), text: { x: 0.5, y: 0.06, w: 0.88, size: 41, sub: 16, align: "center" as const } };
    const left = aligned(shot({ layout: "top" }), words, [words], W, H, "left");
    assert.equal(left.layout, "free");
    assert.deepEqual([left.text!.align, left.text!.x, left.text!.w], ["left", 0.075, 0.85]);
    const right = aligned(shot({ layout: "top" }), words, [words], W, H, "right");
    assert.deepEqual([right.text!.align, right.text!.x], ["right", 0.925]);
    const mid = aligned(shot({ layout: "free", text: words.text }), words, [words], W, H, "middle");
    near(mid.text!.y * H, 1000 - 80);
  });
});
