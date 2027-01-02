#!/usr/bin/env node
/**
 * Runs the Worker that was just built, in Cloudflare's own runtime (workerd, through `wrangler dev`),
 * smoke-tests every page of it, and then uses it in a real browser (clicks.mjs). `next dev` is a different program from the one that ships: every
 * outage so far passed there and failed here.
 *
 *   npm run smoke:worker                 # after `opennextjs-cloudflare build` (cf:build does both)
 *   npm run smoke:worker -- --keep       # leaves the Worker running, to look at it
 *
 * Local copies of every binding, empty at the start, so each page is rendered by the Worker with a
 * cold cache, as on the first request after a deploy. No Cloudflare sign-in, nothing remote.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { clicks, reportClicks } from "./clicks.mjs";
import { site } from "./site.mjs";
import { report, smoke } from "./smoke.mjs";

const root = resolve(import.meta.dirname, "../..");
const keep = process.argv.includes("--keep");
if (!existsSync(join(root, ".open-next/worker.js"))) {
  console.error("smoke:worker: no built Worker. Run `npm run cf:build` first.");
  process.exit(2);
}

const freePort = () =>
  new Promise((done, fail) => {
    const server = createServer().once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });

const state = mkdtempSync(join(tmpdir(), "worker-smoke-"));
const env = { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "true" };
// The checks need no account, and a token in the environment must not turn a local run into a remote one.
for (const name of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ENV", "WRANGLER_CI_OVERRIDE_NAME"]) delete env[name];

if (site.d1) {
  // Every migration from the first one, on an empty database: a migration that can't run stops here.
  const run = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", site.d1.name, "--local", "--persist-to", state], { cwd: root, env, encoding: "utf8" });
  if (run.status !== 0) {
    console.error(run.stdout + run.stderr);
    console.error("smoke:worker: the D1 migrations don't apply to an empty database");
    process.exit(1);
  }
}

const port = await freePort();
const inspector = await freePort();
const vars = Object.entries(site.localVars ?? {}).flatMap(([name, value]) => ["--var", `${name}:${value}`]);
let log = "";
const child = spawn("npx", ["wrangler", "dev", "--local", "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", state, "--show-interactive-dev-session=false", ...vars], {
  cwd: root,
  env,
  detached: true,
  stdio: ["ignore", "pipe", "pipe"],
});
let exited = false;
child.on("exit", () => (exited = true));
for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (log = (log + chunk).slice(-400_000)));

function stop() {
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    // Already gone.
  }
  rmSync(state, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => (stop(), process.exit(130)));

const base = `http://127.0.0.1:${port}`;
const deadline = Date.now() + 90_000;
let up = false;
while (!up && !exited && Date.now() < deadline) {
  up = await fetch(base + "/robots.txt", { signal: AbortSignal.timeout(30_000) }).then((r) => r.arrayBuffer().then(() => true), () => false);
  if (!up) await new Promise((r) => setTimeout(r, 400));
}
if (!up) {
  console.error(log.split("\n").slice(-40).join("\n"));
  console.error("smoke:worker: the built Worker didn't start");
  stop();
  process.exit(1);
}

const started = Date.now();
// A staging build names staging's address in its sitemaps, and its test keys answer differently (site.mjs).
const headers = process.env.DEPLOY_ENV === "staging" ? site.staging.headers : {};
const options = { base, origin: process.env.NEXT_PUBLIC_SITE_URL, headers, concurrency: 4, maxMs: 20_000 };
const result = await smoke(options);
report(result, `the built Worker (${Math.round((Date.now() - started) / 1000)} s)`);
if (result.ok) {
  // The key pages once more: now they come from the caches the first pass filled, which is what most visitors get.
  const cached = await smoke({ ...options, keyOnly: true });
  if (!cached.ok) report(cached, "the same pages from the cache");
  result.ok = cached.ok;
}
if (result.ok && process.env.RELEASE_CLICKS === "off") console.warn("Click tests skipped (RELEASE_CLICKS=off): nothing checked that buttons work.");
else if (result.ok) {
  const clicked = await clicks({ base });
  reportClicks(clicked, "the built Worker");
  result.ok = clicked.ok;
}

// Errors a status code doesn't show: the page answered, but something behind it threw.
const thrown = [...new Set(log.split("\n").filter((line) => /Uncaught|⨯|\[ERROR\]|TypeError|ReferenceError/.test(line) && !(site.ignoreLog ?? []).some((re) => re.test(line))))];
if (thrown.length) {
  console[result.ok ? "warn" : "error"](`The Worker logged ${thrown.length} different error(s):`);
  for (const line of thrown.slice(0, 15)) console.warn(`  ${line.trim().slice(0, 240)}`);
}

if (keep) {
  console.log(`Still running at ${base}. Ctrl+C stops it.`);
} else {
  stop();
  process.exit(result.ok ? 0 : 1);
}
