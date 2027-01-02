#!/usr/bin/env node
/**
 * Waits for a commit's GitHub checks (Actions jobs, Workers Builds, ...) to finish, then prints them and
 * exits at once. Use it instead of `sleep 150; gh api .../check-runs` loops, which either wake up too early
 * (and sleep again) or long after the checks finished.
 *
 *   node scripts/agent/wait-checks.mjs <sha | branch | pull request number> [--repo owner/name] [--timeout 1800]
 *
 * Polls `gh api` every 10 s. Exits 0 when every check passed (or was skipped/neutral), 1 when one failed,
 * 2 on timeout. If no check has appeared after --grace seconds (default 120) it stops and says so: GitHub
 * Actions has refused to start jobs before (billing), and waiting longer then only wastes time.
 */
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};
const gh = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
const originRepo = () => {
  const url = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf8" }).trim();
  return url.replace(/\.git$/, "").split(/[/:]/).slice(-2).join("/");
};
const repo = flag("repo", "") || originRepo();
const timeout = Number(flag("timeout", "1800")) * 1000;
const grace = Number(flag("grace", "120")) * 1000;
let ref = args[0];
if (!ref) {
  console.error("usage: wait-checks.mjs <sha|branch|pr-number> [--repo owner/name] [--timeout seconds]");
  process.exit(2);
}
if (/^\d+$/.test(ref)) ref = gh(`repos/${repo}/pulls/${ref}`).head.sha;

const start = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = new Set(["success", "skipped", "neutral"]);
let runs = [];
while (Date.now() - start < timeout) {
  runs = gh(`repos/${repo}/commits/${ref}/check-runs?per_page=100`).check_runs ?? [];
  const pending = runs.filter((r) => r.status !== "completed");
  if (runs.length && !pending.length) break;
  if (!runs.length && Date.now() - start > grace) {
    console.error(`no checks started on ${repo}@${ref.slice(0, 12)} after ${grace / 1000}s; check the Actions page (billing?) before waiting longer`);
    process.exit(2);
  }
  await sleep(10_000);
}
const secs = ((Date.now() - start) / 1000).toFixed(0);
for (const r of runs) console.log(`${r.status === "completed" ? r.conclusion : r.status}\t${r.name}${r.conclusion && !ok.has(r.conclusion) ? `\t${r.details_url}` : ""}`);
if (runs.some((r) => r.status !== "completed")) {
  console.error(`still running after ${secs}s`);
  process.exit(2);
}
const failed = runs.filter((r) => !ok.has(r.conclusion));
console.log(`${runs.length} checks done after ${secs}s, ${failed.length} not passing`);
process.exit(failed.length ? 1 : 0);
