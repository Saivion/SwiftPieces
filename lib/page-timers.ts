/**
 * `setTimeout` and `setInterval` whose clock stops while the tab is hidden, for the previews' loops.
 *
 * The previews step through their stories on ordinary timers, and the browser keeps firing those in a
 * background tab (only rAF and CSS animations stop). Measured on the home page (2026-12-25, headed
 * Chrome, the tab switched away): about 1,600 timers and 5–7 s of CPU a minute, re-rendering pieces no
 * one could see, for as long as the tab stayed open. Pro's loops already hold while hidden.
 *
 * Importing these in place of the globals is the whole change at a call site: same arguments, same
 * ids to clear. While the page is hidden every pending timer is parked with the time it had left, and
 * when the page shows again each one resumes with exactly that remainder. Nothing restarts, skips or
 * jumps: a loop picks up on the frame it was on, as if the hidden minutes never happened.
 */

type Timer = { fn: (...args: unknown[]) => void; args: unknown[]; every: number | null; left: number; start: number; native: ReturnType<typeof globalThis.setTimeout> | undefined };

const timers = new Map<number, Timer>();
let nextId = 1;
let listening = false;

const isHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";

function arm(id: number, t: Timer) {
  t.start = performance.now();
  t.native = globalThis.setTimeout(() => fire(id), t.left);
}

function fire(id: number) {
  const t = timers.get(id);
  if (!t) return;
  t.native = undefined;
  if (t.every === null) timers.delete(id);
  else {
    t.left = t.every;
    if (!isHidden()) arm(id, t);
  }
  t.fn(...t.args);
}

function onVisibility() {
  if (isHidden()) {
    const now = performance.now();
    for (const t of timers.values()) {
      if (t.native === undefined) continue;
      globalThis.clearTimeout(t.native);
      t.native = undefined;
      t.left = Math.max(0, t.left - (now - t.start));
    }
  } else {
    for (const [id, t] of timers) if (t.native === undefined) arm(id, t);
  }
}

function add(fn: (...args: unknown[]) => void, ms: number | undefined, args: unknown[], repeat: boolean): number {
  if (!listening && typeof document !== "undefined") {
    listening = true;
    document.addEventListener("visibilitychange", onVisibility);
  }
  const delay = Math.max(0, Number(ms) || 0);
  const id = nextId++;
  const t: Timer = { fn, args, every: repeat ? delay : null, left: delay, start: 0, native: undefined };
  timers.set(id, t);
  if (!isHidden()) arm(id, t);
  return id;
}

/** Like `window.setTimeout`, but the time spent hidden does not count. */
export function setTimeout<A extends unknown[]>(fn: (...args: A) => void, ms?: number, ...args: A): number {
  return add(fn as (...args: unknown[]) => void, ms, args, false);
}

/** Like `window.setInterval`, but it holds while the page is hidden and carries on from where it was. */
export function setInterval<A extends unknown[]>(fn: (...args: A) => void, ms?: number, ...args: A): number {
  return add(fn as (...args: unknown[]) => void, ms, args, true);
}

/** Clears a timer from either function above. Unknown or empty ids are ignored, as the globals ignore them. */
export function clearTimeout(id: number | null | undefined): void {
  if (id == null) return;
  const t = timers.get(id);
  if (!t) return;
  if (t.native !== undefined) globalThis.clearTimeout(t.native);
  timers.delete(id);
}

export const clearInterval = clearTimeout;
