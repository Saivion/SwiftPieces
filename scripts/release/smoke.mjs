#!/usr/bin/env node
/**
 * Smoke test: asks a running copy of the site for every page in its sitemaps, a few API routes, and
 * every script and style sheet those pages load. Anything a visitor would see as broken fails it.
 *
 *   node scripts/release/smoke.mjs --base http://127.0.0.1:8788
 *   node scripts/release/smoke.mjs --base https://staging.example.com --key        # key pages only
 *   node scripts/release/smoke.mjs --base https://example.com --header "Name: value" --expect-version <id>
 *
 * Fails on: a page that isn't 200, a page cut off before </html>, Next's error shell served as a 200,
 * a page slower than --max-ms, a script or style sheet that is missing (or answered with HTML), and
 * any API route whose status isn't the one scripts/release/site.mjs names.
 *
 * Only GETs, so it is safe against production. No dependencies.
 */
import { performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { site } from "./site.mjs";

const UA = "Mozilla/5.0 (compatible; SwiftPieces-Release-Check/1.0)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs `job` over `items`, at most `width` at a time. */
async function pool(items, width, job) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(width, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await job(item);
  }));
}

/**
 * @param {{ base: string, headers?: Record<string, string>, keyOnly?: boolean, concurrency?: number,
 *   maxMs?: number, retries?: number, expectVersion?: string, origin?: string, log?: (line: string) => void }} options
 * @returns {Promise<{ ok: boolean, failures: string[], pages: number, assets: number, apis: number, slowest: { path: string, ms: number }[] }>}
 */
export async function smoke(options) {
  const base = options.base.replace(/\/$/, "");
  const { headers = {}, keyOnly = false, concurrency = 6, maxMs = 10_000, retries = 1, expectVersion } = options;
  /** The host the sitemaps and canonicals name: a local or staging copy is still built with one of these. */
  const origins = new Set([base, site.origin, ...(options.origin ? [options.origin] : [])]);
  const failures = [];
  const timings = [];

  async function get(path, extra = {}) {
    const started = performance.now();
    const res = await fetch(base + path, {
      redirect: "manual",
      headers: { "user-agent": UA, accept: "text/html,*/*", ...headers, ...extra },
      signal: AbortSignal.timeout(maxMs + 5000),
    });
    const body = await res.text();
    return { status: res.status, type: res.headers.get("content-type") ?? "", headers: res.headers, body, ms: Math.round(performance.now() - started) };
  }

  /** One retry, so a single dropped connection doesn't stop a release. A page that fails twice is broken. */
  async function check(path, judge, extra) {
    let problem = "";
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt) await sleep(500);
      try {
        const res = await get(path, extra);
        problem = judge(res) ?? "";
        if (!problem) return res;
      } catch (error) {
        problem = error?.name === "TimeoutError" ? `no answer in ${maxMs + 5000} ms` : `request failed (${error?.cause?.code ?? error?.message ?? error})`;
      }
    }
    failures.push(`${path}: ${problem}`);
    return null;
  }

  // 1. Health: every storage binding answers, and this really is the version under test.
  await check(site.health, (res) => {
    if (res.status !== 200) return `health is ${res.status}: ${res.body.slice(0, 200)}`;
    const health = JSON.parse(res.body);
    if (expectVersion && health.version !== expectVersion) return `answered by version ${health.version}, not ${expectVersion}`;
  });

  // 2. The pages: the key ones, and unless --key everything the sitemaps list.
  const pages = new Set(site.keyPages);
  if (!keyOnly) {
    const seen = new Set();
    const readSitemap = async (path) => {
      if (seen.has(path)) return;
      seen.add(path);
      const res = await check(path, (r) => (r.status !== 200 ? `status ${r.status}` : /<(urlset|sitemapindex)/.test(r.body) ? null : "not a sitemap"));
      if (!res) return;
      const index = res.body.includes("<sitemapindex");
      for (const [, loc] of res.body.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) {
        const url = new URL(loc.replaceAll("&amp;", "&"));
        if (!origins.has(url.origin)) failures.push(`${path}: lists ${loc}, which is on another host`);
        else if (index) await readSitemap(url.pathname);
        else pages.add(url.pathname + url.search);
      }
    };
    await readSitemap("/sitemap.xml");
    if (pages.size < site.minPages) failures.push(`/sitemap.xml: only ${pages.size} pages, expected at least ${site.minPages}`);
  }

  const assets = new Set();
  await pool(pages, concurrency, async (path) => {
    const res = await check(path, (r) => {
      if (r.status !== 200) return `status ${r.status}${r.headers.get("location") ? ` to ${r.headers.get("location")}` : ""}`;
      if (!r.type.startsWith("text/html")) return `answered ${r.type || "no content type"}, not HTML`;
      if (r.body.includes('id="__next_error__"')) return "is Next's error page with a 200 status";
      if (!r.body.includes("</html>")) return "is cut off before </html>";
      if (r.ms > maxMs) return `took ${r.ms} ms`;
    });
    if (!res) return;
    timings.push({ path, ms: res.ms });
    for (const [url] of res.body.matchAll(/\/_next\/static\/[^"'\\\s)<>]+\.(?:js|css|woff2)/g)) assets.add(url);
  });

  // 3. What those pages load. A missing chunk is a page that looks fine to a status check and is dead to a visitor.
  await pool(assets, concurrency * 2, (path) =>
    check(path, (r) => (r.status !== 200 ? `status ${r.status}` : r.type.startsWith("text/html") ? "answered with HTML" : null), { accept: "*/*" }),
  );

  // 4. The API: the routes the CLI, the editor tools and the site itself call.
  for (const api of site.apis) {
    await check(api.path, (r) => {
      if (r.status !== api.status) return `status ${r.status}, expected ${api.status}: ${r.body.slice(0, 160)}`;
      if (api.includes && !r.body.includes(api.includes)) return `answer doesn't contain ${JSON.stringify(api.includes)}`;
      if (api.excludes && r.body.includes(api.excludes)) return `answer contains ${JSON.stringify(api.excludes)}, which it must not`;
    }, { accept: "application/json" });
  }

  timings.sort((a, b) => b.ms - a.ms);
  return { ok: failures.length === 0, failures, pages: pages.size, assets: assets.size, apis: site.apis.length, slowest: timings.slice(0, 5) };
}

/** Prints a result the way every script here does. */
export function report(result, where) {
  console.log(`Smoke test of ${where}: ${result.pages} pages, ${result.assets} assets, ${result.apis} API routes`);
  if (result.slowest.length) console.log(`  slowest: ${result.slowest.map((t) => `${t.path} ${t.ms} ms`).join(", ")}`);
  for (const line of result.failures.slice(0, 40)) console.error(`  FAIL ${line}`);
  if (result.failures.length > 40) console.error(`  ... and ${result.failures.length - 40} more`);
  console.log(result.ok ? "  passed" : `  ${result.failures.length} problem(s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
  const one = (name) => all(name)[0];
  const base = one("base");
  if (!base) {
    console.error("usage: smoke.mjs --base <url> [--key] [--header 'Name: value'] [--expect-version id] [--concurrency 6] [--max-ms 10000]");
    process.exit(2);
  }
  const headers = Object.fromEntries(all("header").map((h) => [h.slice(0, h.indexOf(":")).trim(), h.slice(h.indexOf(":") + 1).trim()]));
  const result = await smoke({ base, headers, keyOnly: args.includes("--key"), expectVersion: one("expect-version"), concurrency: Number(one("concurrency") ?? 6), maxMs: Number(one("max-ms") ?? 10_000) });
  report(result, base);
  process.exit(result.ok ? 0 : 1);
}
