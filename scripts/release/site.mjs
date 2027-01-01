/** What the release scripts need to know about this site. The scripts themselves are the same in both repos. */
export const site = {
  worker: "swiftpieces",
  staging: { worker: "swiftpieces-staging", branch: "develop" },
  production: { branch: "main" },
  /** Every kind of binding in wrangler.jsonc that points at something, and the fields that say at what (staging.mjs). */
  bindings: { r2_buckets: ["bucket_name"], kv_namespaces: ["id"], services: ["service"], ratelimits: ["namespace_id"] },
  /** The live address, and the host the sitemaps name. */
  origin: "https://swiftpieces.com",
  health: "/api/health",
  /** The pages that must never be down, asked for in every check, also after a release. */
  keyPages: ["/", "/components", "/pro", "/apps", "/create", "/styles", "/docs/introduction", "/docs/changelog"],
  /** Fewer pages than this in the sitemap means the build lost some. */
  minPages: 150,
  apis: [
    { path: "/api/search?query=button", status: 200 },
    { path: "/api/registry/index", status: 200 },
    { path: "/api/stars", status: 200 },
    // What tells an open page that a release has gone out (lib/new-version.ts).
    { path: "/version.json", status: 200, includes: '"release":' },
    { path: "/llms.txt", status: 200, includes: "SwiftPieces" },
    { path: "/docs/no-such-page", status: 404 },
    { path: "/_registry-items/index.json", status: 404 },
  ],
};
