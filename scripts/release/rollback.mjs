#!/usr/bin/env node
/**
 * Puts an earlier version back on all traffic, in seconds, with no build.
 *
 *   npm run rollback                    # the version that was live before this one
 *   npm run rollback -- <version id>    # a given one (npx wrangler deployments list)
 *
 * Database changes stay: migrations only add things, so the older version runs on them.
 */
import { json, liveVersions, setTraffic, wrangler } from "./cloudflare.mjs";
import { site } from "./site.mjs";
import { report, smoke } from "./smoke.mjs";

const ID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
const asked = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
if (asked && !ID.test(asked)) {
  console.error("A version id looks like 6d3c7d42-24aa-49ca-84d6-ad083e6f25fd. See: npx wrangler deployments list");
  process.exit(2);
}

const live = liveVersions(site.worker);
const current = live.reduce((most, v) => (v.percent > most.percent ? v : most));

/** The last version that had all the traffic before the current one. During a split, that is the one with the most now. */
function previous() {
  if (live.length > 1) return current.id;
  const deployments = json(wrangler(["deployments", "list", "--name", site.worker, "--json"]))
    .toSorted((a, b) => Date.parse(b.created_on) - Date.parse(a.created_on));
  // After a rollback, the version before this one is the one that was just taken off.
  if (/^roll(ed )?back/.test(deployments[0]?.annotations?.["workers/message"] ?? "")) return undefined;
  const full = deployments
    .filter((d) => d.versions.length === 1)
    .map((d) => d.versions[0].version_id);
  return full.find((id) => id !== current.id);
}

const target = asked ?? previous();
if (!target) {
  console.error("The live version is already a rolled back one, or the only one there is. To go further back, name the version: npm run rollback -- <version id> (npx wrangler deployments list)");
  process.exit(1);
}
setTraffic(site.worker, [[target, 100]], "rollback by hand");
console.log(`All traffic is on ${target}. It was on ${live.map((v) => `${v.id} (${v.percent}%)`).join(" and ")}.`);

const result = await smoke({ base: site.origin, keyOnly: true, retries: 3 });
report(result, site.origin);
if (!result.ok) console.error("The site still fails these checks, so the release may not be the cause. A version from before the health check existed fails that line only.");
console.log(`Before the next release, undo the bad change on ${site.production.branch} too: its next build releases whatever is there.`);
