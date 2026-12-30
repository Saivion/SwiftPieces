#!/usr/bin/env node
/**
 * Writes public/version.json, which tells pages that are still open which release a reload would bring
 * (lib/new-version.ts). Runs after `next build`; OpenNext then copies public/ into the Worker's static files.
 */
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { releaseTime } from "./marker.mjs";

writeFileSync(join(resolve(import.meta.dirname, "../.."), "public/version.json"), JSON.stringify({ release: releaseTime() }) + "\n");
