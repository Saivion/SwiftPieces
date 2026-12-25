import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import { withCacheTimeout } from "./lib/cache-timeout";

export default defineCloudflareConfig({
  // Workers Cache API in front of R2 cuts CPU per cache hit on a docs-heavy site (spec §4a).
  // Each build's entries are removed by an R2 lifecycle rule (README › ISR cache retention).
  // The time limit turns a cache read that hangs into a miss, so a page load can't sit on dead storage
  // until its request is ended and jam that page for the whole isolate (lib/cache-timeout.ts).
  incrementalCache: withCacheTimeout(withRegionalCache(r2IncrementalCache, { mode: "long-lived" })),
  // Runs time-based revalidation (`revalidate = 3600` on the homepage) through WORKER_SELF_REFERENCE.
  // Without a queue OpenNext uses a no-op, so ISR pages never refresh after the build: the visit
  // count and GitHub star count would stay at their build-time values until the next deploy.
  queue: memoryQueue,
  // Prerendered pages are answered from the incremental cache by OpenNext's routing layer, before
  // the Next server bundle is loaded: a request on a new isolate no longer waits for that bundle.
  // It was off because @opennextjs/aws answered segment prefetches (`next-router-segment-prefetch`)
  // with the whole page, and the client re-requested them in a loop. 4.2.0 (pinned by
  // @opennextjs/cloudflare) answers each with its own segment (`segmentData`) or leaves it to Next.
  // The audit script checks that the installed version still does.
  enableCacheInterception: true,
});
