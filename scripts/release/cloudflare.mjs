/** The few Cloudflare calls a release makes, all through this repo's own wrangler. */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const root = resolve(import.meta.dirname, "../..");

/** Runs a command in the repo and returns what it printed, or with `show` prints it as it comes. Throws when it fails. */
export function run(command, args, { env = {}, show = false } = {}) {
  const result = spawnSync(command, args, { cwd: root, env: { ...process.env, WRANGLER_SEND_METRICS: "false", ...env }, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: show ? ["ignore", "inherit", "inherit"] : ["ignore", "pipe", "pipe"] });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`.trim().split("\n").slice(-25).join("\n");
    throw new Error(`\`${[command, ...args].join(" ")}\` failed\n${output}`);
  }
  return result.stdout ?? "";
}

export const wrangler = (args, options) => run("npx", ["wrangler", ...args], options);

/** The JSON a wrangler command printed, past any banner lines before it. */
export function json(output) {
  const start = output.search(/^[[{]/m);
  if (start < 0) throw new Error(`expected JSON, got: ${output.slice(0, 200)}`);
  return JSON.parse(output.slice(start));
}

/** Which versions are live now, and how much traffic each one gets. */
export function liveVersions(worker) {
  const { versions } = json(wrangler(["deployments", "status", "--name", worker, "--json"]));
  return versions.map((v) => ({ id: v.version_id, percent: v.percentage }));
}

/** Points the Worker's traffic at these versions: `[[id, percent], ...]`, adding up to 100. */
export function setTraffic(worker, split, message) {
  wrangler(["versions", "deploy", ...split.map(([id, percent]) => `${id}@${percent}%`), "--name", worker, "--message", message.slice(0, 100), "--yes"]);
}

/** Uploads the built site as a new version that gets no traffic, and returns its id. */
export function uploadVersion({ tag, message }) {
  const dir = mkdtempSync(join(tmpdir(), "release-"));
  const file = join(dir, "wrangler.ndjson");
  try {
    // `opennextjs-cloudflare upload` fills the page cache for this build, then runs `wrangler versions upload`.
    // It hands the flags it doesn't know to wrangler through a shell, so the message may hold no spaces.
    run("npx", ["opennextjs-cloudflare", "upload", "--tag", tag, "--message", message.replace(/[^\w.-]+/g, "-").slice(0, 100)], { env: { WRANGLER_OUTPUT_FILE_PATH: file }, show: true });
    const entry = readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line)).findLast((line) => line.type === "version-upload");
    if (!entry?.version_id) throw new Error("wrangler didn't report the uploaded version's id");
    return entry.version_id;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * How many requests each of these versions answered since `since`, and how many of those answers were 5xx, from
 * Workers Logs. This is what real visitors got, which no test request shows. Returns null when it can't be read:
 * no account id, or a token without the "Workers Observability: Read" permission.
 */
export async function answersByVersion({ worker, versions, since, account = process.env.CLOUDFLARE_ACCOUNT_ID, token = process.env.RELEASE_METRICS_TOKEN || process.env.CLOUDFLARE_API_TOKEN, api = process.env.CLOUDFLARE_API_BASE_URL ?? "https://api.cloudflare.com/client/v4" }) {
  if (!account || !token) return null;
  try {
    const res = await fetch(`${api}/accounts/${account}/workers/observability/telemetry/query`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        queryId: "release-check",
        timeframe: { from: since, to: Date.now() },
        view: "calculations",
        limit: 100,
        parameters: {
          datasets: ["cloudflare-workers"],
          filterCombination: "and",
          filters: [
            { key: "$metadata.service", operation: "eq", type: "string", value: worker },
            { key: "$workers.scriptVersion.id", operation: "in", type: "string", value: versions.join(",") },
            { key: "$workers.event.response.status", operation: "exists", type: "number" },
          ],
          calculations: [{ operator: "count" }],
          groupBys: [
            { type: "string", value: "$workers.scriptVersion.id" },
            { type: "number", value: "$workers.event.response.status" },
          ],
        },
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json())?.result?.calculations?.[0]?.aggregates;
    if (!Array.isArray(rows)) return null;
    const totals = new Map(versions.map((id) => [id, { requests: 0, errors: 0 }]));
    for (const row of rows) {
      const group = Object.fromEntries((row.groups ?? []).map((g) => [g.key, g.value]));
      const total = totals.get(String(group["$workers.scriptVersion.id"]));
      if (!total) continue;
      total.requests += row.value;
      if (Number(group["$workers.event.response.status"]) >= 500) total.errors += row.value;
    }
    return totals;
  } catch {
    return null;
  }
}
