import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { categories } from "./lib/categories";
import { blockCategories, legacyBlockDocs } from "./lib/blocks";
import { LIBRARY } from "./lib/apps/library";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SEO_PATTERNS_ON_PRO } from "./lib/seo-flags";
import { commit, deployEnv, releaseTime } from "./scripts/release/marker.mjs";

// Lets `next dev` see Cloudflare bindings (D1, R2, KV) from wrangler.jsonc.
initOpenNextCloudflareForDev();

const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

/**
 * Content Security Policy. Pages here are static, so a per-request script nonce isn't possible and
 * inline scripts (Next's, Fumadocs') stay allowed; everything else is locked to the hosts the site
 * actually uses: scripts only from this origin, PostHog's and Databuddy's, no plugins, no <base>
 * hijacking, no framing, forms only to this site, and network calls only to Pro (the session and,
 * later, saves), PostHog and Databuddy. It matters because Free is same-site with Pro.
 *
 * Enforced (2026-10-20), after a pass over every pre-rendered page and every client chunk found
 * nothing loaded from outside these lists: App Store images, Google Fonts for the Playground's brand
 * fonts, the Pro site and its Clerk host, PostHog, and (2026-10-23) Databuddy. Anything new from
 * another host needs its directive here first, or the browser blocks it.
 */
const PRO_ORIGIN = new URL(process.env.NEXT_PUBLIC_PRO_EMBED_URL ?? process.env.NEXT_PUBLIC_PRO_URL ?? "https://pro.swiftpieces.com").origin;
const MEDIA_ORIGIN = new URL(process.env.NEXT_PUBLIC_MEDIA_URL ?? "https://media.swiftpieces.com").origin;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;
const POSTHOG_ORIGIN = POSTHOG_HOST ? new URL(POSTHOG_HOST).origin : null;
// PostHog's hosts: events go to <region>.i.posthog.com, and its scripts and remote config come from
// <region>-assets.i.posthog.com. Scripts may come from that one asset host only (a wildcard would let
// any posthog.com subdomain run here); network calls may go to both. A reverse proxy serves both.
const POSTHOG_REGION = POSTHOG_ORIGIN ? new URL(POSTHOG_ORIGIN).hostname.match(/^([a-z]+)\.i\.posthog\.com$/)?.[1] : undefined;
const POSTHOG_SCRIPT_ORIGIN = POSTHOG_ORIGIN ? (POSTHOG_REGION ? `https://${POSTHOG_REGION}-assets.i.posthog.com` : POSTHOG_ORIGIN) : null;
const POSTHOG_CONNECT = POSTHOG_ORIGIN ? [...new Set([POSTHOG_ORIGIN, POSTHOG_SCRIPT_ORIGIN])].join(" ") : null;
// Databuddy (lib/analytics.ts): its script from the CDN, its events to the basket. Middleware's AI
// crawler reports leave from the Worker, which no CSP governs.
const DATABUDDY = Boolean(process.env.NEXT_PUBLIC_DATABUDDY_CLIENT_ID);
const dev = process.env.NODE_ENV === "development";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${POSTHOG_SCRIPT_ORIGIN ? ` ${POSTHOG_SCRIPT_ORIGIN}` : ""}${DATABUDDY ? " https://cdn.databuddy.cc" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://is1-ssl.mzstatic.com ${MEDIA_ORIGIN}`,
  `media-src 'self' blob: ${MEDIA_ORIGIN}`,
  `connect-src 'self' ${PRO_ORIGIN}${POSTHOG_CONNECT ? ` ${POSTHOG_CONNECT}` : ""}${DATABUDDY ? " https://basket.databuddy.cc" : ""}${dev ? " ws: http://localhost:* http://127.0.0.1:*" : ""}`,
  // Blob workers: PostHog's session recorder and Foundation Light (lib/foundation-light.js starts its drawing
  // worker from its own source, so the first frame waits for no download). Without this, it draws on the page.
  "worker-src 'self' blob:",
  // The Pro site's hidden token page (lib/pro-bridge.ts) is the only frame this site loads. While it
  // loads, Clerk may pass it through its own host (the Frontend API) to refresh the session.
  // The advent page embeds the iPhone Duo simulator (components/advent/duo-stage.tsx).
  `frame-src ${PRO_ORIGIN} https://clerk.pro.swiftpieces.com https://duo.doan-labs.com${dev ? " http://localhost:4800 http://localhost:3200 http://127.0.0.1:3200 https://*.clerk.accounts.dev" : ""}`,
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");
SECURITY_HEADERS.push({ key: "Content-Security-Policy", value: CSP });

/** Every category slug, for the redirects below. */
const CATEGORY_SLUGS = Object.values(categories).map((c) => c.slug).join("|");
const BLOCK_CATEGORY_SLUGS = Object.values(blockCategories).map((c) => c.slug).join("|");

/**
 * Pattern pages are Pro's (lib/seo-flags.ts): each /docs/patterns page 301s to its twin in Pro's library,
 * from the list both repos share. Old /blocks and /docs/blocks URLs reach them in two hops at most.
 */
type PatternSlugs = { hub: { free: string; pro: string }; patterns: { free: string; pro: string }[] };
const PATTERN_SLUGS: PatternSlugs = JSON.parse(readFileSync(join(process.cwd(), "docs/seo/pattern-slugs.json"), "utf8"));
const PRO_SITE = process.env.NEXT_PUBLIC_PRO_URL ?? "https://pro.swiftpieces.com";
const PATTERNS_TO_PRO = SEO_PATTERNS_ON_PRO
  ? // statusCode 301 rather than Next's 308 for `permanent`: Pro's cross-host check expects 301, and it is the classic signal.
    [PATTERN_SLUGS.hub, ...PATTERN_SLUGS.patterns].map((p) => ({ source: p.free, destination: `${PRO_SITE}${p.pro}`, statusCode: 301 as const }))
  : [];

/** Where an old Free pattern doc ends up: its Pro page when Patterns live on Pro, else the Free doc. */
function patternDestination(freePath: string): string {
  const hit = SEO_PATTERNS_ON_PRO ? PATTERN_SLUGS.patterns.find((p) => p.free === freePath) : undefined;
  return hit ? `${PRO_SITE}${hit.pro}` : freePath;
}

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // next-themes with one fix: it no longer restyles the whole page on every load to apply the theme
  // <html> already has (lib/next-themes/index.mjs, from scripts/vendor-next-themes.mjs).
  turbopack: { resolveAlias: { "next-themes": "./lib/next-themes/index.mjs" } },
  // Name the build in /api/health and in error reports (scripts/release/marker.mjs).
  env: { RELEASE_COMMIT: commit(), DEPLOY_ENV: deployEnv(), RELEASE_TIME: String(releaseTime()) },
  async headers() {
    // Baseline hardening for every response, including the Content Security Policy above.
    return [
      { source: "/(.*)", headers: SECURITY_HEADERS },
      // Staging is a copy of every page. It must never be in a search index.
      ...(deployEnv() === "staging" ? [{ source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : []),
    ];
  },
  // Never ship browser source maps: DevTools shows only minified bundles, not our original
  // TypeScript. scripts/audit-public.sh fails the deploy if a .map file or sourceMappingURL slips in.
  productionBrowserSourceMaps: false,
  // OG images are generated at build time and served from R2 (spec §4),
  // so we never need the runtime image optimizer on the Worker.
  images: { unoptimized: true },
  async redirects() {
    return [
      ...PATTERNS_TO_PRO,
      // One permanent hop for anyone still arriving at /docs; site links point at the final URL.
      { source: "/docs", destination: "/docs/introduction", permanent: true },
      // The Pro overview moved from /pricing to /pro: Free shows no prices, pricing lives on Pro.
      { source: "/pricing", destination: "/pro", permanent: true },
      // The changelog moved inside the docs. The Sep 26 and Sep 29 updates became one entry.
      { source: "/changelog", destination: "/docs/changelog", permanent: true },
      { source: "/changelog/:slug(light-mode|everyday-utilities)", destination: "/docs/changelog/apps-and-playground", permanent: true },
      // The three Nov 8 updates and the Nov 12 text pieces became one entry.
      { source: "/docs/changelog/:slug(pro-riso-phosphor-templates|five-new-games|eleven-everyday-pieces|smart-text-match-highlight-text-diff)", destination: "/docs/changelog/games-pieces-and-styles", permanent: true },
      { source: "/changelog/:slug", destination: "/docs/changelog/:slug", permanent: true },
      // The free screens gallery became the app library.
      { source: "/screens", destination: "/apps", permanent: true },
      // The Playground is one page per app now (/playground/lungy). Its catalog pages, and the old
      // per-pattern pages, lead to the app's Playground when there is one, else to the app library.
      { source: "/playground", destination: "/apps", permanent: false },
      // Remix your own screenshot is retired for now (attic-screenshot-remix-2026-10-01).
      { source: "/playground/screenshot", destination: "/apps", permanent: false },
      ...LIBRARY.flatMap((a) => [
        { source: `/playground/${a.pattern}`, destination: `/playground/${a.slug}`, permanent: false },
        { source: `/apps/${a.slug}/:pattern`, destination: `/playground/${a.slug}`, permanent: false },
      ]),
      { source: "/playground/:kind/:slug", destination: "/apps", permanent: false },
      // Category filters used to be query strings on /components; each category has its own page now.
      { source: "/components", has: [{ type: "query", key: "category", value: "(?<category>[a-z]+)" }], destination: "/components/:category", permanent: true },
      // Code Block was retired on 2026-10-08; Source Stack took its place in the AI pieces.
      { source: "/docs/components/ai/code-block", destination: "/docs/components/ai/source-stack", permanent: true },
      // Path Bar was replaced by the text pieces on 2026-11-12.
      { source: "/docs/components/navigation/path-bar", destination: "/docs/components/text/smart-text", permanent: true },
      // The docs sidebar's category folders have no page of their own; their URL leads to the hub.
      { source: `/docs/components/:category(${CATEGORY_SLUGS})`, destination: "/components/:category", permanent: true },
      // Pattern categories are sidebar folders too, with no page of their own: their URL leads to the patterns.
      { source: `/docs/patterns/:category(${BLOCK_CATEGORY_SLUGS})`, destination: "/patterns", permanent: true },
      // Blocks became Patterns on 2026-10-24, in Pro's categories, as on pro.swiftpieces.com. The first six kept
      // their slugs; two moved category (Invite Friends to Settings, Stats Overview to Dashboards).
      { source: "/blocks", destination: "/patterns", permanent: true },
      // Straight to the final page: when Patterns live on Pro, a hop through /docs/patterns would be a redirect chain.
      { source: "/docs/blocks", destination: SEO_PATTERNS_ON_PRO ? `${PRO_SITE}${PATTERN_SLUGS.hub.pro}` : "/docs/patterns", statusCode: 301 as const },
      ...legacyBlockDocs.map(([from, to]) => ({ source: `/docs/blocks/${from}`, destination: patternDestination(`/docs/patterns/${to}`), statusCode: 301 as const })),
      { source: "/docs/blocks/:path*", destination: "/patterns", permanent: true },
    ];
  },
  async rewrites() {
    return [
      // Public registry protocol path (spec §2): /r/GlassCard.json
      { source: "/r/:name.json", destination: "/api/registry/:name" },
    ];
  },
};

const withMDX = createMDX();

export default withMDX(config);
