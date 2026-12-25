#!/usr/bin/env node
/**
 * Waits until every URL answers, then exits at once. Use it instead of a fixed `sleep` after starting
 * `next dev`, `next start` or `wrangler dev`: those are ready in 1 to 15 s, and a guessed sleep either
 * wastes the difference or is too short and costs a retry.
 *
 *   node scripts/agent/wait-url.mjs http://localhost:3000/ [more URLs] [--timeout 180] [--log /tmp/dev.log] [--strict]
 *
 * A URL is ready as soon as the server answers it at all (the status is printed; 5xx prints the end of --log,
 * since a server error never fixes itself by waiting). With --strict it keeps waiting for a status below 500.
 * The first request to a `next dev` route compiles it, so waiting on the page you are about to open also
 * warms it. Exits 0 when every URL answered below 500, 1 otherwise or on timeout.
 */
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};
const timeout = Number(flag("timeout", "180")) * 1000;
const log = flag("log", "");
const strictIdx = args.indexOf("--strict");
const strict = strictIdx >= 0 && Boolean(args.splice(strictIdx, 1));
const urls = args.filter((a) => /^https?:\/\//.test(a));
if (!urls.length) {
  console.error("usage: wait-url.mjs <url> [url...] [--timeout seconds] [--log file]");
  process.exit(2);
}

const start = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = await Promise.all(
  urls.map(async (url) => {
    let last = "no answer";
    while (Date.now() - start < timeout) {
      try {
        const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(Math.max(1000, timeout - (Date.now() - start))) });
        await res.arrayBuffer().catch(() => {});
        if (res.status < 500 || !strict) {
          console.log(`${res.status < 500 ? "ready" : "answering"} ${res.status} ${url} after ${((Date.now() - start) / 1000).toFixed(1)}s`);
          return res.status < 500;
        }
        last = `status ${res.status}`;
      } catch (error) {
        last = error.cause?.code ?? error.name ?? String(error);
      }
      await sleep(250);
    }
    console.error(`not ready after ${timeout / 1000}s: ${url} (${last})`);
    return false;
  }),
);
if (results.every(Boolean)) process.exit(0);
if (log) {
  try {
    console.error(`--- last lines of ${log}\n${readFileSync(log, "utf8").split("\n").slice(-25).join("\n")}`);
  } catch {}
}
process.exit(1);
