#!/usr/bin/env node
/**
 * Runs after `opennextjs-cloudflare build`, before `wrangler deploy` (npm run cf:build).
 *
 * Why: wrangler bundles everything `main` imports into one script, OpenNext's "lazy"
 * `import("./server-functions/default/handler.mjs")` included. With one script, every new isolate
 * compiles the whole ~43 MB Worker before its first request, even when edge/worker.ts answers from the
 * page cache and never touches Next. Measured with workerd: about 0.38 s of startup work, against
 * about 10 ms once the server is a module of its own.
 *
 * What it writes (edge/gen/, gitignored), each bundled by wrangler with the Worker's own compatibility
 * settings so Node built-ins resolve exactly as in a normal build:
 *   edge/gen/open-next.mjs  OpenNext's worker.js: routing, middleware, images.
 *   edge/gen/server.mjs     The Next.js server (handler.mjs), imported by open-next.mjs on its first miss.
 * wrangler.jsonc uploads both as extra modules (`find_additional_modules`, `rules`), and the
 * `new_module_registry` compatibility flag makes the runtime compile a module only when it is first
 * imported, so a page-cache hit compiles edge/worker.ts alone.
 *
 * It fails the build, rather than ship a slower or broken Worker, when:
 *   - OpenNext's worker.js no longer has exactly one `import("./server-functions/default/handler.mjs")`
 *     (an OpenNext upgrade changed its output; update PATTERN below);
 *   - the Next server ends up inside open-next.mjs or the Worker's main script anyway;
 *   - a module the Worker needs is missing from the final `wrangler deploy --dry-run` upload.
 *
 * Off switches:
 *   - Remove "new_module_registry" from wrangler.jsonc's compatibility_flags: the runtime goes back to
 *     compiling every module at startup (today's cold start), with no other change.
 *   - Build variable SPLIT_SERVER_BUNDLE=0: the Next server is bundled into open-next.mjs again, so
 *     OpenNext and Next are one module as before (the page cache path still stays separate).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const openNextDir = join(root, ".open-next");
const genDir = join(root, "edge", "gen");
const split = !["0", "off", "false"].includes(String(process.env.SPLIT_SERVER_BUNDLE ?? "").toLowerCase());

/** OpenNext's import of the Next server in .open-next/worker.js (@opennextjs/cloudflare 1.x). */
const PATTERN = 'import("./server-functions/default/handler.mjs")';
/** Code only the Next server has: its App Router runtime. Used to tell where the server ended up. */
const SERVER_MARKER = "app-page-turbo.runtime.prod.js";

function fail(message) {
  console.error(`\n::error::split-server-bundle: ${message}\n`);
  process.exit(1);
}

function readWranglerSettings() {
  const text = readFileSync(join(root, "wrangler.jsonc"), "utf8");
  const date = text.match(/"compatibility_date"\s*:\s*"([^"]+)"/)?.[1];
  const flags = text.match(/"compatibility_flags"\s*:\s*(\[[^\]]*\])/)?.[1];
  if (!date || !flags) fail("could not read compatibility_date / compatibility_flags from wrangler.jsonc");
  return { date, flags: JSON.parse(flags) };
}

/** Bundles one entry with wrangler (dry run, no bindings) and returns the bundled code. */
function bundle(entry, { date, flags }) {
  const out = mkdtempSync(join(tmpdir(), "split-server-"));
  const config = join(out, "wrangler.json");
  // keep_names as in wrangler.jsonc, which says why.
  writeFileSync(config, JSON.stringify({ name: "split-server-bundle", main: join(root, entry), compatibility_date: date, compatibility_flags: flags, keep_names: false }));
  execFileSync("npx", ["wrangler", "deploy", "--dry-run", "--config", config, "--outdir", join(out, "dist")], {
    cwd: root,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const name = entry.split("/").pop().replace(/\.[cm]?[jt]s$/, ".js");
  const code = readFileSync(join(out, "dist", name), "utf8").replace(/\n\/\/# sourceMappingURL=\S+\s*$/, "\n");
  rmSync(out, { recursive: true, force: true });
  return code;
}

const workerPath = join(openNextDir, "worker.js");
if (!existsSync(workerPath)) fail(".open-next/worker.js is missing: run `opennextjs-cloudflare build` first");
const worker = readFileSync(workerPath, "utf8");
const found = worker.split(PATTERN).length - 1;
if (found !== 1) fail(`expected exactly one ${PATTERN} in .open-next/worker.js, found ${found}. OpenNext's output changed.`);

const settings = readWranglerSettings();
if (split && !settings.flags.includes("new_module_registry")) {
  console.warn("split-server-bundle: new_module_registry is off, so every module still compiles at startup (no cold start win).");
}

rmSync(genDir, { recursive: true, force: true });
mkdirSync(genDir, { recursive: true });

// The specifier goes through a function so no bundler can resolve it and inline the server again.
const entryPath = join(openNextDir, "worker.split.js");
writeFileSync(
  entryPath,
  split ? `${worker.replace(PATTERN, 'import(nextServer("./server.mjs"))')}\nfunction nextServer(specifier) { return specifier; }\n` : worker,
);
const openNext = bundle(".open-next/worker.split.js", settings);
writeFileSync(join(genDir, "open-next.mjs"), openNext);

if (split) {
  if (openNext.includes(SERVER_MARKER)) fail("the Next server was bundled into edge/gen/open-next.mjs");
  if (!openNext.includes('nextServer("./server.mjs")')) fail("edge/gen/open-next.mjs lost its import of ./server.mjs");
  const serverEntry = join(openNextDir, "server.entry.mjs");
  writeFileSync(serverEntry, 'export { handler } from "./server-functions/default/handler.mjs";\nexport default {};\n');
  const server = bundle(".open-next/server.entry.mjs", settings);
  if (!server.includes(SERVER_MARKER) || !/export\s*\{[^}]*\bhandler\b/.test(server)) fail("edge/gen/server.mjs doesn't look like the Next server");
  writeFileSync(join(genDir, "server.mjs"), server);
}

// Final check on exactly what `wrangler deploy` will upload.
const out = mkdtempSync(join(tmpdir(), "split-check-"));
execFileSync("npx", ["wrangler", "deploy", "--dry-run", "--outdir", out], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
const files = readdirSync(out, { recursive: true }).map(String);
const main = readFileSync(join(out, "worker.js"), "utf8");
const sizes = {};
for (const f of files.filter((f) => /\.m?js$/.test(f))) sizes[f] = readFileSync(join(out, f)).length;
rmSync(out, { recursive: true, force: true });
if (main.includes(SERVER_MARKER) || main.includes('nextServer("./server.mjs")')) fail("OpenNext or the Next server was inlined into the Worker's main script");
for (const need of ["gen/open-next.mjs", ...(split ? ["gen/server.mjs"] : [])]) {
  if (!files.includes(need)) fail(`${need} is not in the upload: check find_additional_modules and rules in wrangler.jsonc`);
}
const mb = (n) => `${(n / 1048576).toFixed(2)} MB`;
console.log(
  `split-server-bundle: ${split ? "split" : "SPLIT_SERVER_BUNDLE=0, server inside open-next.mjs"}; ` +
    Object.entries(sizes).map(([f, n]) => `${f} ${mb(n)}`).join(", "),
);
