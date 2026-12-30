import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * The home wall stops its pieces' CSS transition and animation events before React sees them (useQuietMotionEvents,
 * components/landing/glass-wall.tsx): some 1,600 a second, each one walked through React's event system for a handler
 * no preview had. A React handler for one of them inside a preview would never fire on the wall, so none may exist.
 * A preview that needs one listens with addEventListener on its own element instead (that still works there).
 */
const ROOT = join(import.meta.dirname, "..");
const SOURCES = ["components/previews", "components/landing"].map((dir) => join(ROOT, dir));
const HANDLER = /\bon(?:Transition(?:Run|Start|End|Cancel)|Animation(?:Start|End|Iteration))(?:Capture)?\s*[=:]/g;

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

describe("preview motion events", () => {
  it("no preview has a React handler for a CSS transition or animation event", () => {
    const found: string[] = [];
    for (const file of SOURCES.flatMap(walk).filter((f) => /\.(t|j)sx?$/.test(f))) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(HANDLER)) found.push(`${relative(ROOT, file)}: ${m[0]}`);
    }
    assert.deepEqual(found, [], "the home wall stops these events before React; listen with addEventListener instead");
  });
});
