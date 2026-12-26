import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  API_FRESH_MAX_SECONDS,
  CACHE_PAUSE_MS,
  CACHE_TIMEOUT_MS,
  FRESH_MAX_SECONDS,
  STALE_SECONDS,
  apiFreshSeconds,
  cacheKey,
  canonicalApiRequest,
  freshSeconds,
  hasClerkCookie,
  isCacheableApiRequest,
  isCacheableRequest,
  resetEdgeCachePause,
  serveWithEdgeCache,
  type EdgeCacheDeps,
} from "./edge-cache";

const SITE = "https://swiftpieces.test";

function req(path: string, headers: Record<string, string> = {}, method = "GET"): Request {
  return new Request(SITE + path, { method, headers });
}

function page(body = "<html>page</html>", headers: Record<string, string> = {}, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "s-maxage=31536000",
      vary: "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch",
      "x-nextjs-cache": "HIT",
      ...headers,
    },
  });
}

/** An in-memory stand-in for a Workers Cache API cache. */
function memoryCache() {
  const entries = new Map<string, { body: string; status: number; headers: [string, string][] }>();
  const cache: EdgeCacheDeps["cache"] & { entries: typeof entries } = {
    entries,
    async match(key) {
      const hit = entries.get(String(key));
      return hit ? new Response(hit.body, { status: hit.status, headers: hit.headers }) : undefined;
    },
    async put(key, response) {
      entries.set(String(key), { body: await response.text(), status: response.status, headers: [...response.headers] });
    },
    async delete(key) {
      return entries.delete(String(key));
    },
  };
  return cache;
}

function harness(over: Partial<EdgeCacheDeps> = {}) {
  let clock = 1_000_000;
  const pending: Promise<unknown>[] = [];
  const cache = memoryCache();
  const deps: EdgeCacheDeps = { cache, version: "v1", waitUntil: (p) => void pending.push(p), now: () => clock, ...over };
  return {
    cache,
    deps,
    advance: (seconds: number) => void (clock += seconds * 1000),
    flush: async () => {
      while (pending.length) await pending.shift();
    },
  };
}

describe("isCacheableRequest", () => {
  it("takes plain page and flight requests", () => {
    assert.equal(isCacheableRequest(req("/docs/introduction")), true);
    assert.equal(isCacheableRequest(req("/docs/cli?_rsc=abc", { rsc: "1", "next-router-prefetch": "1" })), true);
    assert.equal(isCacheableRequest(req("/", { cookie: "ph_session=1; theme=dark" })), true);
  });

  it("leaves everything else to Next", () => {
    assert.equal(isCacheableRequest(req("/docs", {}, "HEAD")), false);
    assert.equal(isCacheableRequest(req("/docs", {}, "POST")), false);
    assert.equal(isCacheableRequest(req("/docs?utm_source=x")), false);
    assert.equal(isCacheableRequest(req("/library?q=tabs")), false);
    assert.equal(isCacheableRequest(req("/api/search")), false);
    assert.equal(isCacheableRequest(req("/r/button.json")), false);
    assert.equal(isCacheableRequest(req("/_next/static/chunks/a.js")), false);
    assert.equal(isCacheableRequest(req("/library.md")), false);
    assert.equal(isCacheableRequest(req("/docs", { authorization: "Bearer x" })), false);
    assert.equal(isCacheableRequest(req("/docs", { range: "bytes=0-10" })), false);
    assert.equal(isCacheableRequest(req("/docs", { "x-prerender-revalidate": "id" })), false);
    assert.equal(isCacheableRequest(req("/", { "next-action": "abc" })), false);
  });

  it("leaves Markdown requests and AI agents to the middleware", () => {
    assert.equal(isCacheableRequest(req("/", { accept: "text/markdown, text/html;q=0.9" })), false);
    assert.equal(isCacheableRequest(req("/", { accept: "text/html, text/markdown;q=0.1" })), false);
    assert.equal(isCacheableRequest(req("/", { "user-agent": "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)" })), false);
    assert.equal(isCacheableRequest(req("/", { "user-agent": "Claude-User (claude-code/2.1.0; +https://support.anthropic.com/)" })), false);
    assert.equal(isCacheableRequest(req("/", { "signature-agent": '"https://chatgpt.com"' })), false);
    assert.equal(isCacheableRequest(req("/", { "user-agent": "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15" })), true);
  });
});

describe("hasClerkCookie", () => {
  it("lets signed-out visitors through", () => {
    assert.equal(hasClerkCookie(null), false);
    assert.equal(hasClerkCookie("theme=dark"), false);
    assert.equal(hasClerkCookie("__client_uat=0"), false);
    assert.equal(hasClerkCookie("__client_uat=0; __client_uat_Ab12=0; ph=1"), false);
    assert.equal(hasClerkCookie("__client_uat="), false);
  });

  it("sends anything Clerk's middleware acts on to Next", () => {
    assert.equal(hasClerkCookie("__session=eyJ"), true);
    assert.equal(hasClerkCookie("a=1; __session_Ab12=eyJ"), true);
    assert.equal(hasClerkCookie("__client_uat=1766600000"), true);
    assert.equal(hasClerkCookie("__client_uat_Ab12=1766600000"), true);
    assert.equal(hasClerkCookie("__client_uat=0; __client_uat_Ab12=1766600000"), true);
    assert.equal(hasClerkCookie("__clerk_db_jwt=x"), true);
    assert.equal(hasClerkCookie("__clerk_handshake=x"), true);
    assert.equal(hasClerkCookie("__clerk_redirect_count=1"), true);
    assert.equal(hasClerkCookie("__refresh_Ab12=x"), true);
    assert.equal(hasClerkCookie("__prerender_bypass=x"), true);
  });
});

describe("cacheKey", () => {
  it("keeps HTML, flight data and each prefetch segment apart", async () => {
    const html = await cacheKey(req("/docs/cli"), "v1");
    const flight = await cacheKey(req("/docs/cli?_rsc=a", { rsc: "1" }), "v1");
    const prefetch = await cacheKey(req("/docs/cli?_rsc=b", { rsc: "1", "next-router-prefetch": "1" }), "v1");
    const tree = await cacheKey(req("/docs/cli?_rsc=c", { rsc: "1", "next-router-prefetch": "1", "next-router-segment-prefetch": "/_tree" }), "v1");
    const head = await cacheKey(req("/docs/cli?_rsc=c", { rsc: "1", "next-router-prefetch": "1", "next-router-segment-prefetch": "/_head" }), "v1");
    const state = await cacheKey(req("/docs/cli?_rsc=a", { rsc: "1", "next-router-state-tree": "%5B%22%22%5D" }), "v1");
    assert.equal(new Set([html, flight, prefetch, tree, head, state]).size, 6);
  });

  it("is per deployed version and per host, and ignores headers Next doesn't vary on", async () => {
    assert.notEqual(await cacheKey(req("/docs"), "v1"), await cacheKey(req("/docs"), "v2"));
    assert.notEqual(await cacheKey(req("/docs"), "v1"), await cacheKey(new Request("https://other.test/docs"), "v1"));
    assert.equal(await cacheKey(req("/docs"), "v1"), await cacheKey(req("/docs", { cookie: "a=1", "user-agent": "x", "accept-language": "fr" }), "v1"));
  });
});

describe("freshSeconds", () => {
  it("keeps Next's prerendered answers, fresh for at most FRESH_MAX_SECONDS", () => {
    assert.equal(freshSeconds(page()), FRESH_MAX_SECONDS);
    assert.equal(freshSeconds(page("x", { "cache-control": "s-maxage=60, stale-while-revalidate=2592000" })), 60);
    assert.equal(freshSeconds(page("x", { "x-nextjs-cache": "STALE" })), FRESH_MAX_SECONDS);
    assert.equal(freshSeconds(page("x", { "content-type": "text/x-component" })), FRESH_MAX_SECONDS);
  });

  it("refuses anything that may not be shared", () => {
    assert.equal(freshSeconds(page("x", { "x-nextjs-cache": "MISS" })), null);
    assert.equal(freshSeconds(new Response("x", { headers: { "content-type": "text/html", "cache-control": "s-maxage=60" } })), null);
    assert.equal(freshSeconds(page("x", { "set-cookie": "a=1" })), null);
    assert.equal(freshSeconds(page("x", { "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate" })), null);
    assert.equal(freshSeconds(page("x", { "cache-control": "no-store" })), null);
    assert.equal(freshSeconds(page("x", { "cache-control": "s-maxage=0" })), null);
    assert.equal(freshSeconds(page("x", {}, 404)), null);
    assert.equal(freshSeconds(page("x", { "content-type": "application/json" })), null);
    assert.equal(freshSeconds(page("x", { vary: "rsc, accept-language" })), null);
    assert.equal(freshSeconds(page("x", { vary: "*" })), null);
  });
});

describe("serveWithEdgeCache", () => {
  it("renders once, then answers from the cache without calling Next", async () => {
    const h = harness();
    let calls = 0;
    const origin = async () => (calls++, page("<html>one</html>"));
    const first = await serveWithEdgeCache(req("/docs"), origin, h.deps);
    assert.equal(first.headers.get("x-edge-cache"), "MISS");
    assert.equal(await first.text(), "<html>one</html>");
    await h.flush();
    const second = await serveWithEdgeCache(req("/docs"), origin, h.deps);
    assert.equal(second.headers.get("x-edge-cache"), "HIT");
    assert.equal(await second.text(), "<html>one</html>");
    assert.equal(second.headers.get("cache-control"), "s-maxage=31536000");
    assert.equal(second.headers.get("vary"), "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch");
    assert.equal(second.headers.get("x-edge-cache-stored-at"), null);
    assert.equal(calls, 1);
  });

  it("never mixes HTML and flight data for the same URL", async () => {
    const h = harness();
    const origin = async (r: Request) => (r.headers.get("rsc") ? page("flight", { "content-type": "text/x-component" }) : page("<html>"));
    await (await serveWithEdgeCache(req("/docs"), origin, h.deps)).text();
    await (await serveWithEdgeCache(req("/docs?_rsc=a", { rsc: "1" }), origin, h.deps)).text();
    await h.flush();
    assert.equal(await (await serveWithEdgeCache(req("/docs"), origin, h.deps)).text(), "<html>");
    assert.equal(await (await serveWithEdgeCache(req("/docs?_rsc=a", { rsc: "1" }), origin, h.deps)).text(), "flight");
  });

  it("does not touch the cache for requests it doesn't take, or keep answers it may not share", async () => {
    const h = harness();
    const signedIn = await serveWithEdgeCache(req("/docs", { cookie: "__session=eyJ" }), async () => page(), h.deps);
    assert.equal(signedIn.headers.get("x-edge-cache"), null);
    const withCookie = await serveWithEdgeCache(req("/pricing"), async () => page("x", { "set-cookie": "a=1" }), h.deps);
    assert.equal(withCookie.headers.get("x-edge-cache"), null);
    const notFound = await serveWithEdgeCache(req("/nope"), async () => page("x", { "cache-control": "no-store" }, 404), h.deps);
    assert.equal(notFound.status, 404);
    await h.flush();
    assert.equal(h.cache.entries.size, 0);
  });

  it("after the fresh window serves the copy at once and refreshes it in the background", async () => {
    const h = harness();
    let version = "one";
    const origin = async () => page(`<html>${version}</html>`);
    await (await serveWithEdgeCache(req("/"), origin, h.deps)).text();
    await h.flush();
    version = "two";
    h.advance(FRESH_MAX_SECONDS + 1);
    const stale = await serveWithEdgeCache(req("/"), origin, h.deps);
    assert.equal(stale.headers.get("x-edge-cache"), "STALE");
    assert.equal(await stale.text(), "<html>one</html>");
    await h.flush();
    const fresh = await serveWithEdgeCache(req("/"), origin, h.deps);
    assert.equal(fresh.headers.get("x-edge-cache"), "HIT");
    assert.equal(await fresh.text(), "<html>two</html>");
  });

  it("drops the copy when the background render says the page is gone", async () => {
    const h = harness();
    let gone = false;
    const origin = async () => (gone ? page("missing", { "cache-control": "no-store" }, 404) : page());
    await (await serveWithEdgeCache(req("/docs/old"), origin, h.deps)).text();
    await h.flush();
    gone = true;
    h.advance(FRESH_MAX_SECONDS + 1);
    await (await serveWithEdgeCache(req("/docs/old"), origin, h.deps)).text();
    await h.flush();
    assert.equal(h.cache.entries.size, 0);
  });

  it("keeps the copy when the background render fails", async () => {
    const h = harness();
    let broken = false;
    const origin = async () => {
      if (broken) throw new Error("storage down");
      return page();
    };
    await (await serveWithEdgeCache(req("/"), origin, h.deps)).text();
    await h.flush();
    broken = true;
    h.advance(FRESH_MAX_SECONDS + 1);
    assert.equal((await serveWithEdgeCache(req("/"), origin, h.deps)).headers.get("x-edge-cache"), "STALE");
    await h.flush();
    assert.equal(h.cache.entries.size, 1);
  });

  it("past the stale window waits for Next, and falls back on the old copy when Next fails", async () => {
    const h = harness();
    let mode: "ok" | "throw" | "500" = "ok";
    const origin = async () => {
      if (mode === "throw") throw new Error("boom");
      return mode === "500" ? new Response("error", { status: 500 }) : page("<html>new</html>");
    };
    await (await serveWithEdgeCache(req("/"), origin, h.deps)).text();
    await h.flush();
    h.advance(FRESH_MAX_SECONDS + STALE_SECONDS + 1);
    mode = "throw";
    const a = await serveWithEdgeCache(req("/"), origin, h.deps);
    assert.equal(a.headers.get("x-edge-cache"), "STALE");
    assert.equal(a.status, 200);
    mode = "500";
    const b = await serveWithEdgeCache(req("/"), origin, h.deps);
    assert.equal(b.headers.get("x-edge-cache"), "STALE");
    assert.equal(b.status, 200);
    mode = "ok";
    const c = await serveWithEdgeCache(req("/"), origin, h.deps);
    assert.equal(c.headers.get("x-edge-cache"), "MISS");
    assert.equal(await c.text(), "<html>new</html>");
  });

  it("treats a cache that hangs as a miss, then leaves it alone for a while", async () => {
    const h = harness();
    let reads = 0;
    h.deps.cache = { ...h.cache, match: () => (reads++, new Promise<undefined>(() => {})) };
    const started = Date.now();
    const res = await serveWithEdgeCache(req("/"), async () => page("<html>rendered</html>"), h.deps);
    assert.equal(await res.text(), "<html>rendered</html>");
    assert.ok(Date.now() - started < CACHE_TIMEOUT_MS + 500);
    // The next request in the pause goes straight to Next, without waiting on the cache.
    const quick = Date.now();
    await (await serveWithEdgeCache(req("/docs"), async () => page(), h.deps)).text();
    assert.ok(Date.now() - quick < 100);
    assert.equal(reads, 1);
    assert.ok(CACHE_PAUSE_MS > CACHE_TIMEOUT_MS);
    resetEdgeCachePause();
  });

  it("starts one background render per page however many stale hits arrive", async () => {
    const h = harness();
    let calls = 0;
    const origin = async () => (calls++, page());
    await (await serveWithEdgeCache(req("/"), origin, h.deps)).text();
    await h.flush();
    h.advance(FRESH_MAX_SECONDS + 1);
    await Promise.all([1, 2, 3, 4, 5].map(async () => (await serveWithEdgeCache(req("/"), origin, h.deps)).text()));
    await h.flush();
    assert.equal(calls, 2);
  });
});

function json(body: unknown = [], headers: Record<string, string> = {}, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "public, max-age=0, s-maxage=300", ...headers },
  });
}

describe("isCacheableApiRequest", () => {
  it("takes search queries", () => {
    assert.equal(isCacheableApiRequest(req("/api/search?query=but")), true);
    assert.equal(isCacheableApiRequest(req("/api/search?query=tab%20bar&locale=en&limit=20")), true);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { cookie: "theme=dark; __client_uat=0" })), true);
  });

  it("never takes a request that carries a token, a license key, a session cookie or another site's origin", () => {
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { authorization: "Bearer x" })), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { "x-license-key": "sp_live_x" })), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { cookie: "__session=eyJ" })), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { origin: "https://pro.swiftpieces.com" })), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { range: "bytes=0-10" })), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", { "user-agent": "Claude-User (claude-code/2.1.0; +https://support.anthropic.com/)" })), false);
  });

  it("leaves every other API path, method and query to Next", () => {
    assert.equal(isCacheableApiRequest(req("/r/index.json")), false);
    assert.equal(isCacheableApiRequest(req("/r/AssistantOrb.json")), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", {}, "HEAD")), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=x", {}, "POST")), false);
    assert.equal(isCacheableApiRequest(req("/api/views/abc")), false);
    assert.equal(isCacheableApiRequest(req("/api/stars")), false);
    assert.equal(isCacheableApiRequest(req("/api/search")), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=%20")), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=a&utm_source=x")), false);
    assert.equal(isCacheableApiRequest(req("/api/search?query=a&query=b")), false);
    assert.equal(isCacheableApiRequest(req("/docs")), false);
    assert.equal(isCacheableRequest(req("/r/index.json")), false);
  });
});

describe("canonicalApiRequest", () => {
  it("gives every spelling of a search one request, with the limit Next applies anyway", () => {
    const urls = ["/api/search?query=Tab%20%20Bar", "/api/search?query=%20tab%20bar%20", "/api/search?limit=60&query=TAB+BAR", "/api/search?query=tab%20bar&limit=abc"];
    const out = new Set(urls.map((u) => canonicalApiRequest(req(u)).url));
    assert.deepEqual([...out], [`${SITE}/api/search?limit=60&query=tab+bar`]);
    assert.equal(canonicalApiRequest(req("/api/search?query=a&limit=500")).url, `${SITE}/api/search?limit=100&query=a`);
    assert.notEqual(canonicalApiRequest(req("/api/search?query=a&locale=fr")).url, canonicalApiRequest(req("/api/search?query=a")).url);
  });

  it("keeps the request's headers", () => {
    const r = req("/api/search?limit=60&query=a");
    assert.equal(canonicalApiRequest(r), r);
    assert.equal(canonicalApiRequest(req("/api/search?query=A", { "user-agent": "ua" })).headers.get("user-agent"), "ua");
  });
});

describe("apiFreshSeconds", () => {
  it("keeps 200 JSON the route marked public, for at most API_FRESH_MAX_SECONDS", () => {
    assert.equal(apiFreshSeconds(json()), 300);
    assert.equal(apiFreshSeconds(json([], { "cache-control": "public, max-age=300, s-maxage=3600" })), API_FRESH_MAX_SECONDS);
    assert.equal(apiFreshSeconds(json([], { "cache-control": "public, s-maxage=60" })), 60);
    assert.equal(apiFreshSeconds(json([], { vary: "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch" })), 300);
  });

  it("refuses anything the route didn't mark, or that may not be shared", () => {
    assert.equal(apiFreshSeconds(json([], { "cache-control": "no-store" })), null);
    assert.equal(apiFreshSeconds(new Response("[]", { headers: { "content-type": "application/json" } })), null);
    assert.equal(apiFreshSeconds(json([], { "cache-control": "s-maxage=300" })), null);
    assert.equal(apiFreshSeconds(json([], { "cache-control": "public, s-maxage=300, private" })), null);
    assert.equal(apiFreshSeconds(json([], { "cache-control": "public, max-age=300" })), null);
    assert.equal(apiFreshSeconds(json([], { "set-cookie": "a=1" })), null);
    assert.equal(apiFreshSeconds(json([], { vary: "origin" })), null);
    assert.equal(apiFreshSeconds(json([], { vary: "cookie" })), null);
    assert.equal(apiFreshSeconds(json([], { "content-type": "text/html" })), null);
    assert.equal(apiFreshSeconds(json({ error: "rate_limited" }, {}, 429)), null);
    assert.equal(apiFreshSeconds(json("Not found", {}, 404)), null);
  });
});

describe("serveWithEdgeCache, public API answers", () => {
  it("answers a repeated search query, however it is typed, from the cache", async () => {
    const h = harness();
    let calls = 0;
    const origin = async (r: Request) => (calls++, json({ url: r.url }));
    const miss = await serveWithEdgeCache(req("/api/search?query=Orb"), origin, h.deps);
    assert.equal(miss.headers.get("x-edge-cache"), "MISS");
    assert.deepEqual(await miss.json(), { url: `${SITE}/api/search?limit=60&query=orb` });
    await h.flush();
    const search = await serveWithEdgeCache(req("/api/search?query=%20orb"), origin, h.deps);
    assert.equal(search.headers.get("x-edge-cache"), "HIT");
    assert.equal(search.headers.get("cache-control"), "public, max-age=0, s-maxage=300");
    assert.deepEqual(await search.json(), { url: `${SITE}/api/search?limit=60&query=orb` });
    assert.equal(calls, 1);
  });

  it("never serves a request with a token or another site's origin from the cache, nor keeps its answer", async () => {
    const h = harness();
    await (await serveWithEdgeCache(req("/api/search?query=orb"), async () => json({ who: "anyone" }), h.deps)).text();
    await h.flush();
    assert.equal(h.cache.entries.size, 1);
    let calls = 0;
    for (const headers of [{ authorization: "Bearer x" }, { origin: "https://elsewhere.test" }] as Record<string, string>[]) {
      const res = await serveWithEdgeCache(req("/api/search?query=orb", headers), async () => (calls++, json({ who: "them" })), h.deps);
      assert.equal(res.headers.get("x-edge-cache"), null);
      assert.deepEqual(await res.json(), { who: "them" });
    }
    assert.equal(calls, 2);
    await h.flush();
    assert.equal(h.cache.entries.size, 1);
  });

  it("doesn't keep answers the route left unmarked", async () => {
    const h = harness();
    await (await serveWithEdgeCache(req("/api/search?query=y"), async () => json([], { "cache-control": "no-store" }), h.deps)).text();
    await (await serveWithEdgeCache(req("/api/search?query=x"), async () => json({ error: "rate_limited" }, { "cache-control": "no-store" }, 429), h.deps)).text();
    await h.flush();
    assert.equal(h.cache.entries.size, 0);
  });

  it("can be switched off without touching the page cache", async () => {
    const h = harness({ api: false });
    await (await serveWithEdgeCache(req("/api/search?query=x"), async () => json(), h.deps)).text();
    await (await serveWithEdgeCache(req("/docs"), async () => page(), h.deps)).text();
    await h.flush();
    assert.equal(h.cache.entries.size, 1);
  });

  it("keeps one entry per query and per deployed version", async () => {
    assert.notEqual(await cacheKey(req("/api/search?query=a"), "v1"), await cacheKey(req("/api/search?query=b"), "v1"));
    assert.notEqual(await cacheKey(req("/api/search?query=a"), "v1"), await cacheKey(req("/api/search?query=a"), "v2"));
  });
});
