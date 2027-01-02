import assert from "node:assert/strict";
import { test } from "node:test";
import { exportProject } from "./export";
import { sampleProject, SIZES } from "./model";

test("exports group translations without changing ZIP order and release both canvases on failure", async (t) => {
  const p = sampleProject();
  p.shots = ["a", "b"].map((id) => ({ id, layout: "statement", image: {} }));
  p.style = { ...p.style, ink: "light", background: "signature" };
  const locales = ["en-US", "ar-SA"];
  const sizes = SIZES.slice(0, 2).map((s) => ({ ...s, id: "test-" + s.id, w: 8, h: 12 }));
  SIZES.push(...sizes);
  t.after(() => { SIZES.splice(-sizes.length); });

  let paints = 0;
  const canvases: Array<{ width: number; height: number }> = [];
  const pixels = () => ({ data: new Uint8ClampedArray(8 * 12 * 4) });
  function canvas() {
    const ctx = {
      save() {}, restore() {}, clearRect() {}, drawImage() {}, putImageData() {},
      createImageData: pixels,
      getImageData() { paints++; return pixels(); },
    };
    const c = { width: 0, height: 0, getContext: () => ctx, toBlob: (send: BlobCallback) => send(new Blob(["image"])) };
    canvases.push(c);
    return c;
  }
  const anchor = { click() {}, remove() {} };
  const document = { createElement: (tag: string) => tag === "canvas" ? canvas() : anchor, body: { appendChild() {} } };
  const globals = { document, window: { setTimeout: (fn: () => void) => fn() } };
  Object.assign(globalThis, globals);
  t.after(() => { for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key); });
  let archive: Blob | undefined;
  t.mock.method(URL, "createObjectURL", (blob: Blob) => { archive = blob; return "blob:test"; });

  const order: number[] = [];
  const options = { sizes: sizes.map((s) => s.id), locales, format: "jpeg" as const, image: (i: number) => { order.push(i); return null; } };
  assert.equal(await exportProject(p, options), 8);
  assert.deepEqual(order, [0, 0, 1, 1, 0, 0, 1, 1]);
  assert.equal(paints, 4);
  assert.ok(archive);
  const names = (await archive.text()).match(/screenshots\/[\w.-]+\/[\w.-]+\.jpg/g);
  const expected = locales.flatMap((locale) => sizes.flatMap((s) => ["01", "02"].map((i) => `screenshots/${locale}/${s.folder}-${i}.jpg`)));
  assert.deepEqual(names, [...expected, ...expected]); // local entries and central directory
  assert.deepEqual(canvases.slice(0, 2).map((c) => c.width), [0, 0]);

  canvases.length = 0;
  await assert.rejects(exportProject(p, { ...options, onProgress() { throw new Error("interrupted"); } }), /interrupted/);
  assert.deepEqual(canvases.slice(0, 2).map((c) => c.width), [0, 0]);
});
