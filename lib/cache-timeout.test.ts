import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { createRequire } from "node:module";
import { CACHE_PAUSE_MS, CACHE_TIMEOUT_MS, withCacheTimeout, type TimedCache } from "./cache-timeout";

const { Batcher } = createRequire(import.meta.url)("next/dist/lib/batcher") as {
  Batcher: { create(): { batch(key: string, fn: () => Promise<unknown>): Promise<unknown>; pending: Map<string, unknown> } };
};

const never = <T,>() => new Promise<T>(() => {});
/** Lets promise callbacks queued by a timer run. */
const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

function fake(over: Partial<TimedCache> = {}): TimedCache {
  return {
    name: "fake",
    get: async () => ({ value: "page", lastModified: 1 }),
    set: async () => {},
    delete: async () => {},
    ...over,
  };
}

describe("withCacheTimeout", () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout", "Date"] });
    mock.method(console, "error", () => {});
  });
  afterEach(() => {
    mock.timers.reset();
    mock.restoreAll();
  });

  it("passes a quick read, write and delete straight through", async () => {
    const cache = withCacheTimeout(fake());
    assert.deepEqual(await cache.get("/"), { value: "page", lastModified: 1 });
    await cache.set("/", "v" as never);
    await cache.delete("/");
    assert.equal(cache.name, "fake");
  });

  it("turns a read that hangs into a miss", async () => {
    const cache = withCacheTimeout(fake({ get: () => never() }));
    const read = cache.get("/");
    mock.timers.tick(CACHE_TIMEOUT_MS);
    assert.equal(await read, null);
  });

  it("drops a write or delete that hangs", async () => {
    const cache = withCacheTimeout(fake({ set: () => never(), delete: () => never() }));
    const write = cache.set("/", "v" as never);
    const del = cache.delete("/");
    mock.timers.tick(CACHE_TIMEOUT_MS);
    assert.equal(await write, undefined);
    assert.equal(await del, undefined);
  });

  it("leaves the cache alone for a while after a timeout, then tries it again", async () => {
    let hanging = true;
    let reads = 0;
    let writes = 0;
    const cache = withCacheTimeout(
      fake({
        get: () => (reads++, hanging ? never<unknown>() : Promise.resolve({ value: "page", lastModified: 1 })),
        set: async () => void writes++,
      }),
    );
    const first = cache.get("/");
    mock.timers.tick(CACHE_TIMEOUT_MS);
    assert.equal(await first, null);

    // Paused: answers at once, without touching storage.
    assert.equal(await cache.get("/"), null);
    await cache.set("/", "v" as never);
    assert.equal(reads, 1);
    assert.equal(writes, 0);

    hanging = false;
    mock.timers.tick(CACHE_PAUSE_MS);
    assert.deepEqual(await cache.get("/"), { value: "page", lastModified: 1 });
    assert.equal(reads, 2);
  });

  it("still rejects when the cache itself fails in time", async () => {
    const cache = withCacheTimeout(fake({ get: async () => Promise.reject(new Error("r2 down")) }));
    await assert.rejects(cache.get("/"), /r2 down/);
  });

  // The failure of 2026-12-02: Next's batcher keeps one in-flight load per page and only clears it
  // when the load settles. A read that never settles leaves the page stuck for the whole isolate.
  it("lets Next's in-flight load for a page clear when the read hangs", async () => {
    const stuck = Batcher.create();
    void stuck.batch("/", () => fake({ get: () => never() }).get("/"));
    await settle();
    mock.timers.tick(60_000);
    await settle();
    assert.equal(stuck.pending.size, 1);

    const freed = Batcher.create();
    const cache = withCacheTimeout(fake({ get: () => never() }));
    const load = freed.batch("/", () => cache.get("/"));
    await settle();
    mock.timers.tick(CACHE_TIMEOUT_MS);
    assert.equal(await load, null);
    await settle();
    assert.equal(freed.pending.size, 0);
  });
});
