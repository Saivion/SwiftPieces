import assert from "node:assert/strict";
import { describe, it } from "node:test";
// The same cases as SwiftPiecesPro lib/brand/foundation-light-core.test.ts (vitest there).
const expect = (v: unknown) => ({ toEqual: (e: unknown) => assert.deepEqual(v, e), toBe: (e: unknown) => assert.equal(v, e), toBeUndefined: () => assert.equal(v, undefined) });
import { engine, workerMain } from "./foundation-light-core.js";
import { oldWebKit } from "./foundation-light.js";

const { createLoop, createRenderer } = engine();

type Call = [string, ...unknown[]];
/** A WebGL2 stand-in that records calls; `linked` says when KHR_parallel_shader_compile reports the program done. */
function fakeGL(opts: { parallel?: boolean; linked?: () => boolean; lost?: () => boolean } = {}) {
  const calls: Call[] = [];
  const ext = { COMPLETION_STATUS_KHR: "COMPLETION_STATUS_KHR" };
  const g = new Proxy({} as Record<string, unknown>, {
    get: (_t, k) => {
      if (typeof k !== "string") return undefined;
      if (/^[A-Z0-9_]+$/.test(k)) return k;
      return (...a: unknown[]) => {
        calls.push([k, ...a]);
        if (k === "getExtension") return a[0] === "KHR_parallel_shader_compile" && opts.parallel ? ext : null;
        if (k === "getProgramParameter") return opts.linked ? opts.linked() : true;
        if (k === "getShaderParameter") return true;
        if (k === "isContextLost") return opts.lost ? opts.lost() : false;
        return {};
      };
    },
  });
  return { g, calls };
}
function fakeCanvases(g: unknown) {
  const copies: unknown[][] = [];
  const on: Record<string, (e: { preventDefault: () => void }) => void> = {};
  const make = () => ({ width: 300, height: 150, addEventListener: (t: string, f: (e: { preventDefault: () => void }) => void) => { on[t] = f; }, getContext: (type: string) => (type === "webgl2" ? g : { drawImage: (...a: unknown[]) => copies.push(a) }) });
  /** Fires a canvas event; returns whether preventDefault was called. */
  const fire = (t: string) => { let p = false; on[t]?.({ preventDefault: () => (p = true) }); return p; };
  return { make, copies, fire };
}

describe("Foundation Light renderer", () => {
  it("grows the shared buffer to the surfaces it draws and copies the same bottom-left block", () => {
    const { g } = fakeGL();
    const { make, copies } = fakeCanvases(g);
    let shared: ReturnType<typeof make> | undefined;
    const r = createRenderer(() => (shared = make()));
    const cv = make();
    r.paint(cv, [0, 0], 9.3, 0, 298, 72);
    expect([shared!.width, shared!.height]).toEqual([512, 256]);
    expect(copies[0]).toEqual([shared, 0, 256 - 72, 298, 72, 0, 0, 298, 72]);
    r.paint(cv, [0, 0], 9.3, 0, 1836, 888);
    expect([shared!.width, shared!.height]).toEqual([2048, 1024]);
    r.paint(cv, [0, 0], 9.3, 0, 64, 40);
    expect([shared!.width, shared!.height]).toEqual([2048, 1024]);
    expect(copies[2]).toEqual([shared, 0, 1024 - 40, 64, 40, 0, 0, 64, 40]);
    // Larger than the old fixed 2048 x 1600 buffer: scaled down exactly as before.
    r.paint(cv, [0, 0], 9.3, 0, 2400, 900);
    expect([cv.width, cv.height, shared!.width, shared!.height]).toEqual([2048, 768, 2048, 1024]);
  });

  it("waits for the shader without blocking where the browser can report it", () => {
    let done = false;
    const { g, calls } = fakeGL({ parallel: true, linked: () => done });
    const { make } = fakeCanvases(g);
    const r = createRenderer(make);
    const later: (() => void)[] = [];
    let ok: boolean | undefined;
    r.whenReady((v: boolean) => (ok = v), (f: () => void) => later.push(f));
    expect(ok).toBeUndefined();
    expect(calls.some(([k]) => k === "getShaderParameter" || k === "getUniformLocation")).toBe(false);
    done = true;
    later.shift()!();
    expect(ok).toBe(true);
    expect(calls.filter(([k]) => k === "getUniformLocation").length).toBe(12);
  });

  it("keeps every surface's last frame while the context is lost, then rebuilds the shader and repaints the stills", () => {
    let lost = false;
    const { g, calls } = fakeGL({ lost: () => lost });
    const { make, copies, fire } = fakeCanvases(g);
    const r = createRenderer(make);
    const loop = createLoop(r, () => 0);
    const cv = make();
    const s = { cv, seed: [1, 2], moment: 9.3, w: 298, h: 72, vis: true };
    expect(loop.still(s)).toBe(true);
    expect(copies.length).toBe(1);
    lost = true;
    expect(fire("webglcontextlost")).toBe(true); // asks for the context back
    loop.size(s, 300, 72);
    expect(copies.length).toBe(1); // nothing copied out of a lost context: the old frame stays
    const programs = calls.filter(([k]) => k === "linkProgram").length;
    lost = false;
    fire("webglcontextrestored");
    expect(calls.filter(([k]) => k === "linkProgram").length).toBe(programs + 1);
    expect(copies.length).toBe(2);
    expect(copies[1].slice(-2)).toEqual([300, 72]);
  });

  it("reports no WebGL2", () => {
    const r = createRenderer(() => ({ width: 0, height: 0, getContext: () => null }));
    let ok: boolean | undefined;
    r.whenReady((v: boolean) => (ok = v), () => {});
    expect(ok).toBe(false);
  });
});

describe("Foundation Light loop", () => {
  it("paints a still once, and again only when its size really changes", () => {
    const paints: unknown[][] = [];
    const loop = createLoop({ paint: (...a: unknown[]) => paints.push(a) }, () => 0);
    const s = { cv: {}, seed: [1, 2], moment: 9.3, w: 298, h: 185, vis: true };
    loop.still(s);
    loop.size(s, 298, 185); // the ResizeObserver's first report: same size, no second paint
    expect(paints.length).toBe(1);
    loop.size(s, 300, 185);
    expect(paints.length).toBe(2);
    expect(paints[1]).toEqual([s.cv, s.seed, 9.3, 0, 300, 185]);
  });

  it("leaves a moving surface's resize to its next frame", () => {
    const paints: unknown[][] = [];
    const frames: ((t: number) => void)[] = [];
    const loop = createLoop({ paint: (...a: unknown[]) => paints.push(a) }, (f: (t: number) => void) => (frames.push(f), 1));
    const s = { cv: {}, seed: [1, 2], moment: 9.3, w: 298, h: 185, vis: true };
    loop.still(s);
    loop.move(s);
    loop.size(s, 400, 200);
    expect(paints.length).toBe(1);
    frames.shift()!(1000);
    expect(paints.length).toBe(2);
    expect(paints[1].slice(4)).toEqual([400, 200]);
  });
});

describe("Foundation Light worker source", () => {
  it("runs from its own source text, as the page starts it (nothing outside the functions)", () => {
    const run = new Function("self", `return (${workerMain})((${engine})(), self)`);
    const posted: unknown[] = [];
    const paints: unknown[][] = [];
    const { g } = fakeGL();
    const scope: Record<string, unknown> = {
      postMessage: (m: unknown) => posted.push(m),
      requestAnimationFrame: (f: (t: number) => void) => (f(0), 1),
      OffscreenCanvas: function () { return { width: 1, height: 1, getContext: () => g }; },
    };
    run(scope);
    const onmessage = scope.onmessage as (e: { data: unknown }) => void;
    const canvas = { width: 300, height: 150, getContext: () => ({ drawImage: (...a: unknown[]) => paints.push(a) }) };
    onmessage({ data: { type: "add", id: 1, canvas, seed: [1, 2], moment: 9.3, move: false } });
    expect(paints.length).toBe(0); // waits for its size
    onmessage({ data: { type: "size", id: 1, w: 298, h: 72 } });
    expect(paints.length).toBe(1);
    expect([canvas.width, canvas.height]).toEqual([298, 72]);
    expect(posted).toEqual([{ type: "drawn", id: 1, w: 298, h: 72 }, { type: "ready", id: 1 }]);
    onmessage({ data: { type: "size", id: 1, w: 298, h: 72 } });
    expect(paints.length).toBe(1);
  });

  it("paints only the latest size of a still during a live resize, on its next frame, and says when it's on screen", () => {
    const run = new Function("self", `return (${workerMain})((${engine})(), self)`);
    const posted: unknown[] = [];
    const paints: unknown[][] = [];
    const frames: ((t: number) => void)[] = [];
    const { g } = fakeGL();
    const scope: Record<string, unknown> = {
      postMessage: (m: unknown) => posted.push(m),
      requestAnimationFrame: (f: (t: number) => void) => (frames.push(f), 1),
      OffscreenCanvas: function () { return { width: 1, height: 1, getContext: () => g }; },
    };
    run(scope);
    const onmessage = scope.onmessage as (e: { data: unknown }) => void;
    const canvas = { width: 300, height: 150, getContext: () => ({ drawImage: (...a: unknown[]) => paints.push(a) }) };
    onmessage({ data: { type: "add", id: 1, canvas, seed: [1, 2], moment: 9.3, move: false } });
    onmessage({ data: { type: "size", id: 1, w: 298, h: 72 } });
    while (frames.length) frames.shift()!(0);
    expect(posted).toEqual([{ type: "drawn", id: 1, w: 298, h: 72 }, { type: "ready", id: 1 }]);
    posted.length = 0;
    for (let w = 300; w <= 340; w += 10) onmessage({ data: { type: "size", id: 1, w, h: 72 } });
    expect(paints.length).toBe(1);
    frames.shift()!(16);
    expect(paints.length).toBe(2);
    expect([canvas.width, canvas.height]).toEqual([340, 72]);
    expect(posted).toEqual([]);
    frames.shift()!(32);
    expect(posted).toEqual([{ type: "drawn", id: 1, w: 340, h: 72 }]);
  });

  it("holds a new surface's first frame while the context is lost", () => {
    const run = new Function("self", `return (${workerMain})((${engine})(), self)`);
    const posted: { type: string }[] = [];
    let lost = false;
    const { g } = fakeGL({ lost: () => lost });
    const on: Record<string, (e: { preventDefault: () => void }) => void> = {};
    const scope: Record<string, unknown> = {
      postMessage: (m: { type: string }) => posted.push(m),
      requestAnimationFrame: (f: (t: number) => void) => (f(0), 1),
      OffscreenCanvas: function () { return { width: 1, height: 1, getContext: () => g, addEventListener: (t: string, f: (e: { preventDefault: () => void }) => void) => { on[t] = f; } }; },
    };
    run(scope);
    const onmessage = scope.onmessage as (e: { data: unknown }) => void;
    const surface = () => ({ width: 300, height: 150, getContext: () => ({ drawImage: () => {} }) });
    onmessage({ data: { type: "add", id: 1, canvas: surface(), seed: [1, 2], moment: 9.3, move: false } });
    onmessage({ data: { type: "size", id: 1, w: 298, h: 72 } });
    expect(posted.map((m) => m.type)).toEqual(["drawn", "ready"]);
    lost = true;
    on.webglcontextlost({ preventDefault: () => {} });
    onmessage({ data: { type: "add", id: 2, canvas: surface(), seed: [1, 2], moment: 9.3, move: false } });
    onmessage({ data: { type: "size", id: 2, w: 298, h: 72 } });
    expect(posted.length).toBe(2);
    lost = false;
    on.webglcontextrestored({ preventDefault: () => {} });
    expect(posted.slice(2)).toEqual([{ type: "drawn", id: 2, w: 298, h: 72 }, { type: "ready", id: 2 }]);
  });

  it("tells the page when it can't draw", () => {
    const run = new Function("self", `return (${workerMain})((${engine})(), self)`);
    const posted: { type: string }[] = [];
    const scope: Record<string, unknown> = { postMessage: (m: { type: string }) => posted.push(m), OffscreenCanvas: function () { return { getContext: () => null }; } };
    run(scope);
    (scope.onmessage as (e: { data: unknown }) => void)({ data: { type: "add", id: 1, canvas: {}, seed: [0, 0], moment: 9.3, move: false } });
    expect(posted.map((m) => m.type)).toEqual(["nogl"]);
  });
});

describe("Foundation Light worker choice", () => {
  it("keeps WebKit before 17 (Safari, and every iOS browser) on the page without starting a worker", () => {
    const old = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_7_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/121.0 Mobile/15E148 Safari/605.1.15",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)",
    ];
    const ok = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
    ];
    expect(old.map(oldWebKit)).toEqual(old.map(() => true));
    expect(ok.map(oldWebKit)).toEqual(ok.map(() => false));
  });
});
