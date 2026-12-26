/**
 * The Worker's entry (wrangler.jsonc `main`): answers prerendered pages from the data centre's cache
 * (lib/edge-cache.ts) and hands everything else to OpenNext's Worker, which is only loaded on a miss.
 * A hit therefore never loads the Next server bundle, which is most of a cold request's time.
 *
 * Off switch: set the Worker variable EDGE_PAGE_CACHE to "off" (dashboard › Settings › Variables,
 * which deploys a new version without a build) and every request goes straight to OpenNext again.
 * EDGE_API_CACHE "off" does the same for docs search answers only and leaves the page cache on.
 */
import { serveWithEdgeCache } from "../lib/edge-cache";

type Env = { CF_VERSION_METADATA?: { id: string }; EDGE_PAGE_CACHE?: string; EDGE_API_CACHE?: string } & Record<string, unknown>;
type OpenNextWorker = { fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> };

let openNext: Promise<OpenNextWorker> | undefined;
/**
 * Loaded on first use, so the cache path doesn't evaluate the Next middleware and server. It is a
 * module of its own (edge/gen/open-next.mjs, written by scripts/split-server-bundle.mjs after the
 * OpenNext build), and with the `new_module_registry` flag the runtime compiles it, and the Next server
 * it imports, only then: a new isolate answering from the page cache compiles this file alone.
 */
function loadOpenNext(): Promise<OpenNextWorker> {
  openNext ??= importModule("./gen/open-next.mjs").then((mod: { default: OpenNextWorker }) => mod.default);
  return openNext;
}
/** Through a function, so wrangler leaves the import to the runtime instead of inlining the module. */
function importModule(specifier: string): Promise<{ default: OpenNextWorker }> {
  return import(specifier);
}

let pages: Promise<Cache> | undefined;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const origin = async (req: Request) => (await loadOpenNext()).fetch(req, env, ctx);
    if (env.EDGE_PAGE_CACHE === "off") return origin(request);
    let cache: Cache;
    try {
      cache = await (pages ??= caches.open("edge-pages"));
    } catch {
      return origin(request);
    }
    return serveWithEdgeCache(request, origin, {
      cache,
      version: env.CF_VERSION_METADATA?.id ?? "local",
      waitUntil: (promise) => ctx.waitUntil(promise),
      api: env.EDGE_API_CACHE !== "off",
    });
  },
};
