#!/usr/bin/env node
/**
 * Puts the build in .open-next live, in steps, and puts the old version back by itself if any step fails. This is
 * the production Worker's deploy command in Workers Builds (`npm run release`), so a merge into the production
 * branch still is the release. docs/releasing.md has the whole path, and what to do by hand.
 *
 *   1. Database: apply waiting D1 migrations, after noting the point in time to go back to. The live version keeps
 *      running on the changed database, so a migration may only add things (migrations.mjs refuses the rest).
 *   2. Upload:   the new version exists, and nobody gets it.
 *   3. Test:     put it live at 0%, ask for every page from it at the real address, with the real bindings, and
 *                click through it in a browser.
 *   4. Split:    10% of visitors for a few minutes. Only when the zone keeps each visitor on one version (health's
 *                `affinity`): without that, a page from one version asks the other for its scripts and breaks.
 *   5. Everyone: 100%, then a last watch.
 *
 * A failure in 1 or 2 changes nothing for visitors. A failure after that sends all traffic back to the version that
 * was live, and the build turns red.
 */
import { pathToFileURL } from "node:url";
import { clicks, reportClicks } from "./clicks.mjs";
import { answersByVersion, liveVersions, setTraffic, uploadVersion } from "./cloudflare.mjs";
import { isBranchBuild, readBuild } from "./marker.mjs";
import { applyMigrations } from "./migrations.mjs";
import { site } from "./site.mjs";
import { report, smoke } from "./smoke.mjs";

export const SPLIT_PERCENT = 10;
/** A Workers Build is stopped after 20 minutes, the build itself included. These leave it several minutes over. */
export const SPLIT_MS = 4 * 60_000;
export const LAST_WATCH_MS = 2 * 60_000;
const CHECK_EVERY_MS = 20_000;
/** How long a traffic change may take to reach the location these checks go through. */
const SPREAD_MS = 90_000;

/** Whether the new version answers real visitors worse than the old one does. One stray error isn't a verdict. */
export function isWorse(next, previous) {
  if (!next || next.errors < 3) return false;
  const rate = next.errors / next.requests;
  const before = previous?.requests ? previous.errors / previous.requests : 0;
  return rate >= 0.02 && rate > before * 2;
}

const overrideFor = (version) => ({ "Cloudflare-Workers-Version-Overrides": `${site.worker}="${version}"` });

/** Asks the live address which version answers. Null when it doesn't answer properly. */
async function askHealth(origin, headers = {}) {
  try {
    const res = await fetch(`${origin}${site.health}`, { headers: { "user-agent": "SwiftPieces-Release-Check/1.0", ...headers }, signal: AbortSignal.timeout(10_000) });
    const body = await res.text();
    if (!body.startsWith("{")) return { status: res.status, blocked: res.headers.has("cf-mitigated") };
    return { status: res.status, ...JSON.parse(body) };
  } catch {
    return null;
  }
}

export async function release(overrides = {}) {
  const deps = {
    origin: site.origin,
    live: () => liveVersions(site.worker),
    traffic: (split, message) => setTraffic(site.worker, split, message),
    migrate: applyMigrations,
    upload: uploadVersion,
    answers: (versions, since) => answersByVersion({ worker: site.worker, versions, since }),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    log: (line) => console.log(`[release] ${line}`),
    splitMs: SPLIT_MS,
    watchMs: LAST_WATCH_MS,
    everyMs: CHECK_EVERY_MS,
    spreadMs: SPREAD_MS,
    split: process.env.RELEASE_SPLIT !== "off",
    clicks: process.env.RELEASE_CLICKS === "off" ? null : clicks,
    ...overrides,
  };
  const { log, origin } = deps;
  const build = deps.build ?? readBuild("production");
  const name = (build.commit || "local").slice(0, 7);

  const live = deps.live();
  if (live.length !== 1) {
    throw new Error(`Another release is part way through (${live.map((v) => `${v.id} at ${v.percent}%`).join(", ")}). Let it finish. If nothing is running, \`npm run rollback\` puts one version back on all traffic; then retry this build.`);
  }
  const old = live[0].id;
  log(`live now: ${old}`);

  await deps.migrate(log);
  const next = deps.upload({ tag: name, message: `release ${name}` });
  log(`uploaded ${next}, on no traffic yet`);

  /** From here on, whatever goes wrong ends with the old version on all traffic. */
  let moved = false;
  const back = () => {
    if (!moved) return;
    deps.traffic([[old, 100]], `rolled back ${name}`);
    log(`ROLLED BACK: all traffic is on ${old} again`);
  };
  const interrupted = () => {
    log("stopped from outside");
    try {
      back();
    } finally {
      process.exit(1);
    }
  };
  process.once("SIGTERM", interrupted);
  process.once("SIGINT", interrupted);

  const waitFor = async (headers, why) => {
    const deadline = Date.now() + deps.spreadMs;
    let seen;
    do {
      seen = await askHealth(origin, headers);
      if (seen?.version === next) return seen;
      if (seen?.blocked) throw new Error(`${origin} answers these checks with a bot challenge (${seen.status}). Let the user agent SwiftPieces-Release-Check through in the zone's security rules.`);
      await deps.sleep(Math.min(3000, deps.everyMs));
    } while (Date.now() < deadline);
    throw new Error(`${why}: ${origin}${site.health} answered ${seen ? `with version ${seen.version ?? "unknown"} (status ${seen.status})` : "nothing"}`);
  };

  /** Key pages again and again, and what real visitors got, until `ms` have passed. Throws on the first problem. */
  const watch = async (ms, headers, label) => {
    const since = Date.now();
    let counted = null;
    while (Date.now() - since < ms) {
      const result = await smoke({ base: origin, headers, keyOnly: true, concurrency: 3, expectVersion: next, retries: 2 });
      if (!result.ok) {
        report(result, `${origin}, ${label}`);
        throw new Error(`the checks failed ${label}`);
      }
      counted = await deps.answers([next, old], since);
      const now = counted?.get(next);
      if (isWorse(now, counted?.get(old))) throw new Error(`visitors are getting errors ${label}: ${now.errors} of ${now.requests} answers were 5xx`);
      await deps.sleep(deps.everyMs);
    }
    const total = counted?.get(next);
    log(`${label}: checks passed${total ? `, ${total.requests} visitor requests, ${total.errors} server errors` : " (visitor errors can't be read with this token, so only test requests were watched)"}`);
  };

  try {
    moved = true;
    deps.traffic([[next, 0], [old, 100]], `test ${name}`);
    const health = await waitFor(overrideFor(next), "the new version can't be reached for testing");
    const tested = await smoke({ base: origin, headers: overrideFor(next), expectVersion: next });
    report(tested, `${next} at ${origin}, before any visitor`);
    if (!tested.ok) throw new Error("the new version failed its tests");
    if (!deps.clicks) log("skipping the click tests (RELEASE_CLICKS=off)");
    else {
      const clicked = await deps.clicks({ base: origin, headers: overrideFor(next) });
      reportClicks(clicked, `${next} at ${origin}, before any visitor`);
      if (!clicked.ok) throw new Error("the new version failed its click tests");
    }

    if (!deps.split) log("skipping the 10% step (RELEASE_SPLIT=off)");
    else if (!health.affinity) log("skipping the 10% step: the zone has no version key rule yet (docs/releasing.md, One-time setup)");
    else {
      deps.traffic([[next, SPLIT_PERCENT], [old, 100 - SPLIT_PERCENT]], `${SPLIT_PERCENT}% ${name}`);
      log(`${SPLIT_PERCENT}% of visitors get ${next}`);
      await watch(deps.splitMs, overrideFor(next), `at ${SPLIT_PERCENT}%`);
    }

    deps.traffic([[next, 100]], `release ${name}`);
    await waitFor({}, "the release didn't reach the live address");
    log(`everyone gets ${next}`);
    await watch(deps.watchMs, {}, "at 100%");
    log(`released ${name}`);
    return { version: next, previous: old };
  } catch (error) {
    back();
    throw error;
  } finally {
    process.off("SIGTERM", interrupted);
    process.off("SIGINT", interrupted);
  }
}

/** Only the production branch's own build may release. From a computer, it takes saying so. */
export function mayRelease(env = process.env, args = process.argv) {
  if (env.WORKERS_CI === "1") {
    return env.WORKERS_CI_BRANCH === site.production.branch ? null : `This is a build of ${env.WORKERS_CI_BRANCH}, and only ${site.production.branch} is released.`;
  }
  return args.includes("--production") ? null : "This puts the build live on the production site. Add --production if that is what you want.";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (isBranchBuild()) {
    console.log(`Branch ${process.env.WORKERS_CI_BRANCH} was built and tested. Nothing is published: only ${site.production.branch} is released.`);
    process.exit(0);
  }
  const refused = mayRelease();
  if (refused) {
    console.error(refused);
    process.exit(2);
  }
  release().catch((error) => {
    console.error(`::error::Release stopped: ${error.message}`);
    process.exit(1);
  });
}
