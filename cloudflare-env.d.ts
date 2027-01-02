/** Bindings this Worker is given in wrangler.jsonc. Generated shape, kept by hand: Free has few. */
interface CloudflareEnv {
  /** The view count's running total and when PostHog was last asked. See lib/views.ts. */
  VIEWS?: KVNamespace;
  /** The version of the Worker that is answering (app/api/health). */
  CF_VERSION_METADATA?: { id: string; tag: string; timestamp: string };
  /** Per-IP ceiling on /api and /r (middleware.ts). */
  API_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** Per-IP ceiling on /api/search, which runs as the user types. */
  SEARCH_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}
