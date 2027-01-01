#!/usr/bin/env node
/**
 * Writes down what a build is for (.open-next/release.json, the last step of cf:build), and lets the release and
 * staging scripts refuse any other build. So a staging build can't be released, and a production build can't be
 * put on staging, whatever is typed into a dashboard field.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { site } from "./site.mjs";

const root = resolve(import.meta.dirname, "../..");
const file = join(root, ".open-next/release.json");

export const deployEnv = () => (process.env.DEPLOY_ENV === "staging" ? "staging" : "production");

export function commit() {
  const known = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA;
  if (known) return known;
  const git = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" });
  return git.status === 0 ? git.stdout.trim() : "";
}

/** When the commit was made, in seconds: later releases have higher numbers (lib/new-version.ts). 0 without git. */
export function releaseTime() {
  const git = spawnSync("git", ["log", "-1", "--format=%ct"], { cwd: root, encoding: "utf8" });
  return git.status === 0 ? Number(git.stdout.trim()) || 0 : 0;
}

export function readBuild(expected) {
  if (!existsSync(file)) throw new Error("There is no finished build here. Run the build command first.");
  const build = JSON.parse(readFileSync(file, "utf8"));
  if (build.env !== expected) throw new Error(`This is a ${build.env} build, and this step only takes a ${expected} build.`);
  return build;
}

/**
 * Whether this is Workers Builds building another branch than the production one. `npm run release` is the deploy
 * command for those too: the build has tested the site, and publishing nothing is all that is left to do.
 */
export const isBranchBuild = (env = process.env) => env.WORKERS_CI === "1" && Boolean(env.WORKERS_CI_BRANCH) && env.WORKERS_CI_BRANCH !== site.production.branch;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(file, JSON.stringify({ env: deployEnv(), commit: commit(), built: new Date().toISOString() }) + "\n");
}
