/**
 * A copy of each prerendered page, kept in the Workers Cache API of the data centre that served it,
 * and answered from edge/worker.ts before the Next server is loaded (wrangler.jsonc `main`).
 *
 * Why: every page view and link prefetch runs the Worker, and Cloudflare puts the Worker in front of
 * the zone cache, so `s-maxage` on a prerendered page caches nothing. A request that lands on a new
 * isolate first loads OpenNext's server bundle (`server-functions/default/handler.mjs`, ~40 MB) and
 * then renders through Next: 0.8 to 2.6 s on prod (2026-12-25, 6 of 10 page loads had one such
 * request), against 40 to 80 ms once the isolate is warm. A hit here skips both.
 *
 * What is kept: only answers Next itself served from its prerender cache (x-nextjs-cache HIT or
 * STALE), status 200, HTML or flight data, with no Set-Cookie and a public s-maxage. Everything
 * else goes to Next exactly as before.
 *
 * What never uses it: anything but a plain GET; any query but Next's `_rsc`; requests with an
 * Authorization header or a Clerk cookie (a session, or a client that has signed in: Clerk's
 * middleware must see those to refresh or hand off a session) or Next's draft-mode cookie; Accept
 * asking for Markdown; AI agents (middleware.ts reports their reads, and a hit would skip it);
 * Next's own revalidation requests.
 *
 * Keys: the deployed Worker version (so a deploy never serves a page that points at the old build's
 * chunks), the URL, and every request header Next varies on (its `Vary`), so a page's HTML, its full
 * flight data and each prefetch segment are separate entries.
 *
 * Freshness: a copy is served as it is for up to FRESH_MAX_SECONDS (less when the page's own
 * s-maxage is shorter). For a day after that it is still served at once while Next renders a new one
 * in the background. Past that the request waits for Next, and if Next fails (throws, 5xx, or takes
 * longer than ORIGIN_TIMEOUT_MS) the old copy is served instead, for up to a week.
 *
 * Every read and write has a time limit, so a cache that hangs (as on 2026-12-02) is a miss, not a
 * stuck request, and after one read runs out of time the isolate skips the cache for CACHE_PAUSE_MS,
 * so visitors don't each wait out the limit. The response says what happened in `x-edge-cache`
 * (HIT, STALE, MISS).
 *
 * Docs search answers (isCacheableApiRequest, apiFreshSeconds) use the same store and freshness:
 * they are the same for every visitor, and a new isolate otherwise loads the Next server and builds
 * the Orama index before the first keystroke gets an answer (1.2 to 1.7 s on 4 of 6 fresh
 * connections on prod, 2026-12-26, against 0.1 to 0.25 s warm). Both sides must agree before
 * anything is kept: the request carries no Authorization, Origin or license key, and the route
 * marked its answer `public` with an s-maxage (app/api/search). Off switch: EDGE_API_CACHE=off.
 */
import { AI_AGENT_USER_AGENT } from "@databuddy/sdk/agents";
import { limitSearchRequest } from "./search-limit";

/** Longest a copy is served without asking Next. Kept short: ISR pages (`revalidate = 3600`) change hourly. */
export const FRESH_MAX_SECONDS = 300;
/** After it is no longer fresh, how long a copy is still served at once while Next renders a new one. */
export const STALE_SECONDS = 24 * 60 * 60;
/** How long a copy is kept at all: past STALE_SECONDS it is only served when Next fails. */
export const KEEP_SECONDS = 7 * 24 * 60 * 60;
/** A cache read that takes longer than this counts as a miss. Cache API reads normally take a few ms. */
export const CACHE_TIMEOUT_MS = 500;
/** A cache write still running after this is left behind (it is a background task; the next miss writes again). */
export const WRITE_TIMEOUT_MS = 20_000;
/** After a cache read runs out of time, how long this isolate leaves the cache alone and goes straight to Next. */
export const CACHE_PAUSE_MS = 30_000;
/** With an old copy at hand, how long a visitor waits for Next before getting that copy. */
export const ORIGIN_TIMEOUT_MS = 8000;

/** The request headers Next's answer depends on (its `Vary`, plus `next-url` for intercepted routes). */
export const VARY_HEADERS = ["rsc", "next-router-state-tree", "next-router-prefetch", "next-router-segment-prefetch", "next-url"] as const;

const STORED_AT = "x-edge-cache-stored-at";
const FRESH_FOR = "x-edge-cache-fresh-for";
const ORIGINAL_CACHE_CONTROL = "x-edge-cache-cache-control";
const ORIGINAL_VARY = "x-edge-cache-vary";
const STATUS = "x-edge-cache";

/**
 * Clerk's cookies (also suffixed, e.g. `__session_<id>`; a signed-out client keeps `__client_uat=0`,
 * which is fine), and Next's draft-mode cookies, which make Next skip its prerender cache.
 */
const CLERK_COOKIE = /^(__session|__refresh|__clerk|__client_uat|__prerender_bypass|__next_preview_data)/;
/** Paths that are never a page: Next's files, the API, the CLI registry, Clerk's proxy, Cloudflare's own. */
const NOT_A_PAGE = /^\/(_next|api|r|__clerk|cdn-cgi)(\/|$)/;
const SEARCH_PATH = "/api/search";
/** The only query parameters fumadocs' search endpoint reads; any other parameter goes to Next uncached. */
const SEARCH_PARAMS = new Set(["query", "limit", "locale", "tag", "mode"]);
/** Request headers that name someone or another site: such a request never reads or fills the search cache. */
const PERSONAL_HEADERS = ["authorization", "x-license-key", "origin", "range"] as const;

export type EdgeCacheDeps = {
  cache: Pick<Cache, "match" | "put" | "delete">;
  /** The deployed Worker version (version metadata binding). */
  version: string;
  waitUntil(promise: Promise<unknown>): void;
  now?: () => number;
  /** False keeps search answers out of the cache (EDGE_API_CACHE=off); pages are unaffected. */
  api?: boolean;
};

/** Whether this request may be answered from, and fill, the page cache. */
export function isCacheableRequest(request: Request): boolean {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (NOT_A_PAGE.test(url.pathname) || url.pathname.endsWith(".md")) return false;
  for (const name of url.searchParams.keys()) if (name !== "_rsc") return false;
  const h = request.headers;
  if (h.has("authorization") || h.has("range") || h.has("next-action") || h.has("x-prerender-revalidate")) return false;
  if (/markdown/i.test(h.get("accept") ?? "")) return false;
  if (h.has("signature-agent") || AI_AGENT_USER_AGENT.test(h.get("user-agent") ?? "")) return false;
  return !hasClerkCookie(h.get("cookie"));
}

/**
 * Whether this request is a docs search the cache may answer (see the top of the file).
 * The answer still has to be marked shareable by the route (apiFreshSeconds) before it is kept.
 */
export function isCacheableApiRequest(request: Request): boolean {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  const h = request.headers;
  for (const name of PERSONAL_HEADERS) if (h.has(name)) return false;
  if (h.has("next-action") || h.has("x-prerender-revalidate")) return false;
  if (h.has("signature-agent") || AI_AGENT_USER_AGENT.test(h.get("user-agent") ?? "")) return false;
  if (hasClerkCookie(h.get("cookie"))) return false;
  if (url.pathname !== SEARCH_PATH) return false;
  const seen = new Set<string>();
  for (const name of url.searchParams.keys()) {
    if (!SEARCH_PARAMS.has(name) || seen.has(name)) return false;
    seen.add(name);
  }
  return Boolean(url.searchParams.get("query")?.trim());
}

/**
 * The request Next is asked for an API read, which is also what its cache key is made from, so a
 * kept answer is always the answer to its key. Search: parameters in one order, the result limit
 * Next would apply anyway (lib/search-limit.ts), and the query trimmed, lower-cased and with single
 * spaces; the search ignores case and spacing (the same bytes for "Tab  Bar" and "tab bar"), so
 * every way of typing a query shares one entry.
 */
export function canonicalApiRequest(request: Request): Request {
  const url = new URL(request.url);
  if (url.pathname !== SEARCH_PATH) return request;
  const limited = new URL(limitSearchRequest(request).url);
  const query = (limited.searchParams.get("query") ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  limited.searchParams.set("query", query);
  limited.searchParams.sort();
  return limited.href === request.url ? request : new Request(limited, request);
}

/** True when Clerk's middleware could treat the request as signed in or start a handshake. */
export function hasClerkCookie(cookie: string | null): boolean {
  if (!cookie) return false;
  for (const part of cookie.split(";")) {
    const eq = part.indexOf("=");
    const name = (eq === -1 ? part : part.slice(0, eq)).trim();
    if (!CLERK_COOKIE.test(name)) continue;
    // Clerk reads `__client_uat` as a number; 0 (or empty) means no signed-in client: signed out, no handshake.
    const value = eq === -1 ? "" : part.slice(eq + 1).trim();
    if (name.startsWith("__client_uat") && (value === "" || value === "0")) continue;
    return true;
  }
  return false;
}

/**
 * The cache key: version, host, path, and a digest of the query and every header Next varies on.
 * Pages take only `_rsc` from the query (any other parameter is never cached); API reads take the
 * whole (canonical) query.
 */
export async function cacheKey(request: Request, version: string): Promise<string> {
  const url = new URL(request.url);
  const api = NOT_A_PAGE.test(url.pathname);
  const parts = [api ? `api${url.search}` : (url.searchParams.get("_rsc") ?? ""), ...VARY_HEADERS.map((name) => request.headers.get(name) ?? "")];
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(parts))));
  const hex = Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return `http://edge-pages.local/${encodeURIComponent(version)}/${url.host}${url.pathname}?v=${hex}`;
}

/** Seconds a copy of this response may be served without asking Next, or null when it must not be kept. */
export function freshSeconds(response: Response): number | null {
  if (response.status !== 200 || response.headers.has("set-cookie")) return null;
  const served = response.headers.get("x-nextjs-cache") ?? response.headers.get("x-opennext-cache");
  if (served !== "HIT" && served !== "STALE") return null;
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("text/html") && !type.startsWith("text/x-component")) return null;
  const cc = (response.headers.get("cache-control") ?? "").toLowerCase();
  if (/(^|,)\s*(private|no-store|no-cache)/.test(cc)) return null;
  const sMaxAge = Number(/s-maxage=(\d+)/.exec(cc)?.[1] ?? 0);
  if (!(sMaxAge > 0)) return null;
  const vary = (response.headers.get("vary") ?? "").toLowerCase().split(",").map((v) => v.trim()).filter(Boolean);
  if (vary.some((name) => name !== "accept-encoding" && !(VARY_HEADERS as readonly string[]).includes(name))) return null;
  return Math.min(sMaxAge, FRESH_MAX_SECONDS);
}

/** Longest a search answer is served without asking Next. */
export const API_FRESH_MAX_SECONDS = 300;

/**
 * Seconds a copy of a search answer may be served without asking Next, or null when it must not
 * be kept: only a 200 JSON answer the route marked `public` with an s-maxage, with no Set-Cookie and
 * no Vary beyond the headers already in the key.
 */
export function apiFreshSeconds(response: Response): number | null {
  if (response.status !== 200 || response.headers.has("set-cookie")) return null;
  if (!(response.headers.get("content-type") ?? "").startsWith("application/json")) return null;
  const cc = (response.headers.get("cache-control") ?? "").toLowerCase();
  if (!/(^|,)\s*public\s*(,|$)/.test(cc) || /(^|,)\s*(private|no-store|no-cache)/.test(cc)) return null;
  const sMaxAge = Number(/s-maxage=(\d+)/.exec(cc)?.[1] ?? 0);
  if (!(sMaxAge > 0)) return null;
  const vary = (response.headers.get("vary") ?? "").toLowerCase().split(",").map((v) => v.trim()).filter(Boolean);
  if (vary.some((name) => name !== "accept-encoding" && !(VARY_HEADERS as readonly string[]).includes(name))) return null;
  return Math.min(sMaxAge, API_FRESH_MAX_SECONDS);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms);
  });
  return Promise.race([promise.catch(() => undefined), timeout]).finally(() => clearTimeout(timer));
}

function relabel(response: Response, status: string, restore: boolean): Response {
  const headers = new Headers(response.headers);
  if (restore) {
    headers.delete("cache-control");
    headers.delete("vary");
    const cc = headers.get(ORIGINAL_CACHE_CONTROL);
    const vary = headers.get(ORIGINAL_VARY);
    if (cc) headers.set("cache-control", cc);
    if (vary) headers.set("vary", vary);
    for (const name of [STORED_AT, FRESH_FOR, ORIGINAL_CACHE_CONTROL, ORIGINAL_VARY]) headers.delete(name);
  }
  headers.set(STATUS, status);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** Until when (epoch ms) this isolate skips the cache after a read ran out of time. */
let pausedUntil = 0;

/** Ends a pause early (tests). */
export function resetEdgeCachePause(): void {
  pausedUntil = 0;
}

/** Refreshes in flight in this isolate, so a burst of stale hits starts one render per page. */
const refreshing = new Set<string>();

/**
 * Answers `request` from the page cache when it can, and otherwise from `origin` (the OpenNext
 * Worker), keeping a copy of answers that may be shared.
 */
export async function serveWithEdgeCache(incoming: Request, origin: (request: Request) => Promise<Response>, deps: EdgeCacheDeps): Promise<Response> {
  const kind = isCacheableRequest(incoming) ? "page" : deps.api !== false && isCacheableApiRequest(incoming) ? "api" : null;
  if (!kind) return origin(incoming);
  const request = kind === "api" ? canonicalApiRequest(incoming) : incoming;
  if (Date.now() < pausedUntil) return origin(request);
  const freshness = kind === "api" ? apiFreshSeconds : freshSeconds;
  const now = deps.now ?? Date.now;
  const key = await cacheKey(request, deps.version);

  const store = (response: Response, fresh: number): Response => {
    const [served, kept] = response.body ? response.body.tee() : [null, null];
    const headers = new Headers(response.headers);
    headers.set(STORED_AT, String(now()));
    headers.set(FRESH_FOR, String(fresh));
    const cc = headers.get("cache-control");
    const vary = headers.get("vary");
    if (cc) headers.set(ORIGINAL_CACHE_CONTROL, cc);
    if (vary) headers.set(ORIGINAL_VARY, vary);
    headers.delete("vary");
    headers.set("cache-control", `public, max-age=${KEEP_SECONDS}`);
    deps.waitUntil(withTimeout(deps.cache.put(key, new Response(kept, { status: 200, headers })), WRITE_TIMEOUT_MS));
    return relabel(new Response(served, response), "MISS", false);
  };

  /** Next's answer for a request this cache handles: kept when it may be shared, dropped from the cache when the page no longer is. */
  const settle = (response: Response, hadCopy: boolean): Response => {
    const fresh = freshness(response);
    if (fresh !== null) return store(response, fresh);
    if (hadCopy && response.status < 500) deps.waitUntil(withTimeout(deps.cache.delete(key), CACHE_TIMEOUT_MS));
    return response;
  };

  let answered = false;
  const cached = await withTimeout(
    deps.cache.match(key).finally(() => (answered = true)),
    CACHE_TIMEOUT_MS,
  );
  if (!answered) {
    pausedUntil = Date.now() + CACHE_PAUSE_MS;
    return origin(request);
  }
  if (!cached) return settle(await origin(request), false);

  const age = (now() - Number(cached.headers.get(STORED_AT) ?? 0)) / 1000;
  const fresh = Number(cached.headers.get(FRESH_FOR) ?? 0);
  if (age < fresh) return relabel(cached, "HIT", true);

  if (age < fresh + STALE_SECONDS) {
    if (!refreshing.has(key)) {
      refreshing.add(key);
      deps.waitUntil(
        origin(request)
          .then(async (response) => {
            const kept = settle(response, true);
            // Read the copy through so the cache write above can finish.
            await kept.body?.pipeTo(new WritableStream());
          })
          .catch(() => {})
          .finally(() => refreshing.delete(key)),
      );
    }
    return relabel(cached, "STALE", true);
  }

  // Too old to serve at once: wait for Next, but fall back on the old copy if Next fails.
  const pending = origin(request).then(
    (response) => response,
    () => null,
  );
  const response = await withTimeout(pending, ORIGIN_TIMEOUT_MS);
  if (!response || response.status >= 500) {
    if (response) await response.body?.cancel();
    else deps.waitUntil(pending.then((late) => (late ? settle(late, true).body?.pipeTo(new WritableStream()) : undefined)));
    return relabel(cached, "STALE", true);
  }
  return settle(response, true);
}
