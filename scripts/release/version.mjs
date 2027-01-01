#!/usr/bin/env node
/**
 * Writes public/version.json, which tells pages that are still open which release a reload would bring
 * (lib/new-version.ts), and when that release was built. Runs after `next build`; OpenNext then copies public/ into the Worker's static files.
 */
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { releaseTime } from "./marker.mjs";

const version = { release: releaseTime(), built: Math.floor(Date.now() / 1000) };
writeFileSync(join(resolve(import.meta.dirname, "../.."), "public/version.json"), JSON.stringify(version) + "\n");
