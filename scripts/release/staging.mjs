#!/usr/bin/env node
/**
 * The staging site: the same code as its own Worker (`env.staging` in wrangler.jsonc), with its own storage and test
 * keys. Nothing here can touch production: every command names the staging environment, and the config is checked
 * first for anything the two share.
 *
 *   npm run staging:build     # the staging Worker's build command in Workers Builds
 *   npm run staging:deploy    # its deploy command
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { root, run, wrangler } from "./cloudflare.mjs";
import { readBuild } from "./marker.mjs";
import { site } from "./site.mjs";
import { report, smoke } from "./smoke.mjs";

/** wrangler.jsonc as an object: comments and trailing commas out, strings left alone. */
export function readConfig(path = join(root, "wrangler.jsonc")) {
  const text = readFileSync(path, "utf8").replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m.startsWith('"') ? m : ""));
  return JSON.parse(text.replace(/,(\s*[}\]])/g, "$1"));
}

const kinds = Object.entries(site.bindings);

/** Every Worker, storage name and id a config points at. */
function targets(config) {
  return [config.name, ...kinds.flatMap(([kind, fields]) => (config[kind] ?? []).flatMap((b) => fields.map((f) => b[f])))].filter(Boolean);
}

/** What staging and production share, or staging is missing. Empty is the only good answer. */
export function sharedWithProduction(config) {
  const staging = config.env?.staging;
  if (!staging) return ["wrangler.jsonc has no env.staging"];
  const production = new Set(targets(config));
  const problems = targets(staging).filter((t) => production.has(t)).map((t) => `staging and production both use ${t}`);
  if (staging.name !== site.staging.worker) problems.push(`staging's Worker is called ${staging.name}, not ${site.staging.worker}`);
  // Bindings aren't inherited by an environment: one left out is simply missing at run time.
  for (const [kind] of kinds) {
    const has = new Set((staging[kind] ?? []).map((b) => b.binding ?? b.name));
    for (const b of config[kind] ?? []) if (!has.has(b.binding ?? b.name)) problems.push(`staging has no ${b.binding ?? b.name} (${kind})`);
  }
  // A kind of storage added later must be listed in site.mjs, or it would never be compared.
  for (const [kind, value] of Object.entries(config)) {
    if (Array.isArray(value) && value.some((b) => b?.binding) && !site.bindings[kind]) problems.push(`${kind} isn't in scripts/release/site.mjs, so it can't be compared`);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const command = process.argv[2];
  const config = readConfig();
  const problems = sharedWithProduction(config);
  if (problems.length) {
    for (const p of problems) console.error(`::error::${p}`);
    process.exit(1);
  }
  const vars = config.env.staging.vars ?? {};
  const url = vars.NEXT_PUBLIC_SITE_URL;

  if (command === "build") {
    // Next writes NEXT_PUBLIC_ values into the build, so staging's own go in here, not only into the Worker.
    const refused = site.staging.refuse?.(process.env);
    if (refused) {
      console.error(`::error::${refused}`);
      process.exit(1);
    }
    run("npm", ["run", "cf:build"], { env: { ...vars, DEPLOY_ENV: "staging" }, show: true });
  } else if (command === "deploy") {
    readBuild("staging");
    if (site.d1) wrangler(["d1", "migrations", "apply", site.d1.staging, "--remote", "--env", "staging"], { show: true });
    run("npx", ["opennextjs-cloudflare", "deploy", "--env", "staging"], { show: true });
    // Cloudflare Access in front of staging lets these checks, and OpenNext's cache upload, in with a service token.
    const { CLOUDFLARE_ACCESS_CLIENT_ID: id, CLOUDFLARE_ACCESS_CLIENT_SECRET: secret } = process.env;
    const headers = { ...site.staging.headers, ...(id && secret ? { "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret } : {}) };
    const result = await smoke({ base: url, headers, retries: 4 });
    report(result, url);
    process.exit(result.ok ? 0 : 1);
  } else {
    console.error("usage: staging.mjs build | deploy");
    process.exit(2);
  }
}
