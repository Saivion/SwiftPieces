import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/**
 * Every animation the site names must have its @keyframes in the same file, in a file it imports, or in the
 * global CSS. A name whose @keyframes only some other component defines resolves only while that component
 * happens to be mounted. The rest of the time the element stands still, and Chrome restyles the whole document
 * whenever a stylesheet with @keyframes is added or removed, which previews do as they mount. One such name on
 * /components took a 4x-CPU scroll from 0–1 whole-page restyles to 28–29 (54 without the hoisted preview
 * styles); Pro's /library scroll storm (SwiftPiecesPro#433) was exactly this.
 */
const ROOT = join(import.meta.dirname, "..");
const SOURCES = ["components", "app", "packages/builder/src/react"].map((dir) => join(ROOT, dir));

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const KEYFRAMES = /@keyframes\s+([A-Za-z_][\w-]*)/g;
const IMPORTS = /from\s+["']((?:\.{1,2}|@)\/[^"']+)["']/g;
/** Keyframes Tailwind writes into the global CSS for its `animate-*` utilities. */
const TAILWIND = new Set(["spin", "ping", "pulse", "bounce"]);

const defined = (text: string) => new Set([...text.matchAll(KEYFRAMES)].map((m) => m[1]));

/** Animation names on lines that set an animation: a string that starts with a name and a duration
 *  (`"drp-shake 380ms …"`, `` `af-pop ${ms}ms …` ``, also inside a ternary), `animationName: "name"`,
 *  `{animation:name …` / `;animation-name:name` inside CSS strings, and Tailwind's `[animation:name_1s_…]`. */
function used(text: string) {
  const names = new Set<string>();
  for (const line of text.split("\n")) {
    // A style prop's animation value, up to the next property on the line.
    for (const m of line.matchAll(/\banimation\s*:(.*)/g)) {
      const value = m[1].split(/\b[a-zA-Z]+\s*:/)[0];
      for (const s of value.matchAll(/["'`]([A-Za-z_][\w-]*)\s+(?:[\d.]+m?s\b|\$\{)/g)) names.add(s[1]);
    }
    for (const m of line.matchAll(/animationName\s*:\s*["'`]([A-Za-z_][\w-]*)["'`]/g)) names.add(m[1]);
    // Minified CSS in a string: `{animation:name …` or `;animation-name:name`.
    for (const m of line.matchAll(/[{;]animation(?:-name)?:([A-Za-z_][\w-]*)/g)) if (m[1] !== "none") names.add(m[1]);
    // Tailwind arbitrary property: `[animation:name_1.2s_ease_infinite]` (underscores are spaces).
    for (const m of line.matchAll(/\[animation(?:-name)?:([A-Za-z][A-Za-z0-9-]*)/g)) if (m[1] !== "none") names.add(m[1]);
  }
  return names;
}

function resolveImport(from: string, spec: string) {
  const base = spec.startsWith("@/") ? join(ROOT, spec.slice(2)) : resolve(dirname(from), spec.replace(/\.js$/, ""));
  return [`${base}.tsx`, `${base}.ts`, join(base, "index.tsx"), join(base, "index.ts")].find((p) => existsSync(p));
}

/** Keyframes a file can rely on: its own, and those of the files it imports (two levels deep). */
function reachable(file: string, depth = 2, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return new Set();
  seen.add(file);
  const text = readFileSync(file, "utf8");
  const names = defined(text);
  if (depth > 0) {
    for (const m of text.matchAll(IMPORTS)) {
      const dep = resolveImport(file, m[1]);
      if (dep) for (const n of reachable(dep, depth - 1, seen)) names.add(n);
    }
  }
  return names;
}

const files = SOURCES.flatMap(walk);
const GLOBAL = defined(
  files
    .filter((p) => p.endsWith(".css"))
    .map((p) => readFileSync(p, "utf8"))
    .join("\n"),
);
const code = files.filter((p) => /\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p));

describe("animation keyframes", () => {
  it("finds the components and the animations they name", () => {
    assert.ok(code.length > 300, `only ${code.length} files`);
    assert.ok(code.reduce((n, f) => n + used(readFileSync(f, "utf8")).size, 0) > 100);
    assert.deepEqual([...used('style={{ animation: lit ? "drp-shake 380ms ease-out" : undefined }}')], ["drp-shake"]);
    assert.deepEqual([...used("const s = `@keyframes a{}.x{animation:af-in .2s}`;")], ["af-in"]);
    assert.deepEqual([...used('className="[animation:duo-wait_1.2s_ease-in-out_infinite]"')], ["duo-wait"]);
  });

  it("never names an animation whose @keyframes only another component defines", () => {
    const missing: string[] = [];
    for (const file of code) {
      const names = used(readFileSync(file, "utf8"));
      if (!names.size) continue;
      const have = reachable(file);
      for (const name of names) if (!have.has(name) && !GLOBAL.has(name) && !TAILWIND.has(name)) missing.push(`${relative(ROOT, file)}: ${name}`);
    }
    assert.deepEqual(missing, []);
  });
});
