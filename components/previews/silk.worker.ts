/**
 * Draws the Silk preview off the main thread, on the canvas backgrounds.tsx hands over. The page only forwards
 * whether its tab is showing, so the fabric stops with a hidden tab exactly as it did on requestAnimationFrame.
 */
import { createSilk, type SilkMessage, type SilkReply } from "./silk-shader";

// The project compiles against the DOM library, not the worker one (both at once conflict), so the
// worker's own globals are typed here.
const scope = self as unknown as {
  onmessage: ((e: MessageEvent<SilkMessage>) => void) | null;
  postMessage: (m: SilkReply) => void;
  requestAnimationFrame?: (cb: (now: number) => void) => number;
};
// Every browser that can transfer a canvas to a worker also gives workers animation frames, but keep
// a timer behind it rather than trust that.
const nextFrame: (cb: (now: number) => void) => number =
  scope.requestAnimationFrame ? (cb) => scope.requestAnimationFrame!(cb) : (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number;

let silk: ReturnType<typeof createSilk> | null = null;
let raf = 0;
let visible = true;
// Frames drawn, up to 2: the page is told once the first has been committed, which is certain by the next frame.
let drawn = 0;

const tick = (now: number) => {
  raf = 0;
  if (!silk || !visible) return;
  const more = silk.frame(now);
  if (drawn < 2 && ++drawn === 2) scope.postMessage({ type: "drawn" });
  if (more || drawn < 2) raf = nextFrame(tick);
};
const start = () => {
  if (!raf && visible) raf = nextFrame(tick);
};

scope.onmessage = (e: MessageEvent<SilkMessage>) => {
  const m = e.data;
  if (m.type === "init") {
    const ctx = m.canvas.getContext("2d");
    if (!ctx) {
      scope.postMessage({ type: "failed" });
      return;
    }
    silk = createSilk(m.canvas, ctx, m.w, m.h, m.look, m.reduce);
    start();
  } else if (m.type === "visible") {
    visible = m.visible;
    start();
  }
};
