/**
 * A time limit on every read and write of OpenNext's incremental cache (open-next.config.ts).
 *
 * Why: on 2026-12-02 reads from the cache storage hung for 20 to 30 seconds. Next keeps one in-flight
 * load per page per Worker isolate and makes every visitor to that page wait on it (ResponseCache's
 * batcher). When the request that started a hung load was ended, the entry was never cleared, so
 * every later request for that page in that isolate failed at once with "This promise was created
 * by a request that has since ended", a 500, until the isolate was recycled.
 *
 * With a limit, a read that hangs counts as a miss and the page is rendered in the Worker instead,
 * and a write that hangs is dropped (the next miss writes it again). A load then ends in seconds,
 * inside the request that started it.
 *
 * Kept free of imports so the OpenNext config can bundle it and a test can run it.
 */
export type TimedCache = {
  name: string;
  get(key: string, cacheType?: never): Promise<unknown>;
  set(key: string, value: never, cacheType?: never): Promise<void>;
  delete(key: string): Promise<void>;
};

/** Long enough for a slow R2 read from another region, far below what a visitor will wait. */
export const CACHE_TIMEOUT_MS = 3000;

const TIMED_OUT = Symbol("timed out");

async function within<T>(work: Promise<T>, ms: number, fallback: T, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  try {
    const result = await Promise.race([work, limit]);
    if (result !== TIMED_OUT) return result;
    console.error(`Incremental cache ${what} took over ${ms} ms; carrying on without it`);
    // The abandoned call may still fail later; that must not become an unhandled rejection.
    work.catch(() => {});
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

export function withCacheTimeout<C extends TimedCache>(cache: C, ms: number = CACHE_TIMEOUT_MS): C {
  const timed: TimedCache = {
    name: cache.name,
    get: (key, cacheType) => within(cache.get(key, cacheType), ms, null, `read of ${key}`),
    set: (key, value, cacheType) => within(cache.set(key, value, cacheType), ms, undefined, `write of ${key}`),
    delete: (key) => within(cache.delete(key), ms, undefined, `delete of ${key}`),
  };
  return timed as C;
}
