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
 * inside the request that started it. Checked in a local Worker with storage made to hang: without
 * the limit, pages requested during the hang stayed stuck after storage came back.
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
export const CACHE_TIMEOUT_MS = 2000;
/**
 * After one call runs out of time, how long the cache is left alone. A page load makes several
 * cache calls in a row (the page, its data, then the write back), so without this every visitor
 * would wait out the limit several times over while storage is down. The first call after the
 * pause tries storage again.
 */
export const CACHE_PAUSE_MS = 15_000;

const TIMED_OUT = Symbol("timed out");

export function withCacheTimeout<C extends TimedCache>(cache: C, ms: number = CACHE_TIMEOUT_MS, pauseMs: number = CACHE_PAUSE_MS): C {
  let pausedUntil = 0;

  async function within<T>(start: () => Promise<T>, fallback: T, what: string): Promise<T> {
    if (Date.now() < pausedUntil) return fallback;
    const work = start();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<typeof TIMED_OUT>((resolve) => {
      timer = setTimeout(() => resolve(TIMED_OUT), ms);
    });
    try {
      const result = await Promise.race([work, limit]);
      if (result !== TIMED_OUT) return result;
      pausedUntil = Date.now() + pauseMs;
      console.error(`Incremental cache ${what} took over ${ms} ms; skipping the cache for ${pauseMs / 1000} s`);
      // The abandoned call may still fail later; that must not become an unhandled rejection.
      work.catch(() => {});
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }

  const timed: TimedCache = {
    name: cache.name,
    get: (key, cacheType) => within(() => cache.get(key, cacheType), null, `read of ${key}`),
    set: (key, value, cacheType) => within(() => cache.set(key, value, cacheType), undefined, `write of ${key}`),
    delete: (key) => within(() => cache.delete(key), undefined, `delete of ${key}`),
  };
  return timed as C;
}
