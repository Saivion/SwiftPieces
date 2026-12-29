import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "next-themes";
import { THEME_BOOT_SCRIPT } from "./theme-boot";

// next-themes' own inline script, with the props Fumadocs' RootProvider and app/layout.tsx give it.
function nextThemesScript(): string {
  const html = renderToStaticMarkup(createElement(ThemeProvider, { attribute: "class", defaultTheme: "system", enableSystem: true, disableTransitionOnChange: true }, null));
  const m = html.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(m, "next-themes rendered no script");
  return m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;/g, "'");
}

type Case = { stored: string | null | "throws"; dark: boolean; before: string[] };

function run(script: string, c: Case) {
  const classes = new Set(c.before);
  const style: Record<string, string> = {};
  const documentElement = {
    classList: { add: (...n: string[]) => n.forEach((x) => classes.add(x)), remove: (...n: string[]) => n.forEach((x) => classes.delete(x)) },
    setAttribute: () => assert.fail("theme should go in a class"),
    style,
  };
  const localStorage = { getItem: (k: string) => { if (c.stored === "throws") throw new Error("blocked"); return k === "theme" ? c.stored : null; } };
  const matchMedia = (q: string) => ({ matches: q === "(prefers-color-scheme: dark)" ? c.dark : !c.dark });
  const ctx: Record<string, unknown> = { document: { documentElement }, localStorage, matchMedia };
  ctx.window = ctx;
  runInNewContext(script, ctx);
  return { classes: [...classes].sort(), colorScheme: style.colorScheme };
}

test("the head script does exactly what next-themes' body script does", () => {
  const theirs = nextThemesScript();
  const stored = [null, "", "light", "dark", "system", "sepia", "throws"] as const;
  let n = 0;
  for (const s of stored)
    for (const dark of [true, false])
      for (const before of [[], ["promo-off"], ["light"], ["dark"], ["dark", "promo-off"]]) {
        const c = { stored: s, dark, before };
        assert.deepEqual(run(THEME_BOOT_SCRIPT, c), run(theirs, c), JSON.stringify(c));
        n++;
      }
  assert.equal(n, 70);
});

test("after the head script, next-themes' script changes nothing", () => {
  const theirs = nextThemesScript();
  for (const s of [null, "light", "dark", "system"])
    for (const dark of [true, false]) {
      const once = run(THEME_BOOT_SCRIPT, { stored: s, dark, before: ["promo-off"] });
      const twice = run(theirs, { stored: s, dark, before: once.classes });
      assert.deepEqual(twice, once);
    }
});

test("picks the stored theme, else the system's", () => {
  assert.deepEqual(run(THEME_BOOT_SCRIPT, { stored: null, dark: false, before: [] }), { classes: ["light"], colorScheme: "light" });
  assert.deepEqual(run(THEME_BOOT_SCRIPT, { stored: null, dark: true, before: [] }), { classes: ["dark"], colorScheme: "dark" });
  assert.deepEqual(run(THEME_BOOT_SCRIPT, { stored: "light", dark: true, before: ["dark"] }), { classes: ["light"], colorScheme: "light" });
  assert.deepEqual(run(THEME_BOOT_SCRIPT, { stored: "dark", dark: false, before: [] }), { classes: ["dark"], colorScheme: "dark" });
  // Storage blocked: leave <html> alone (the dark tokens), as next-themes does.
  assert.deepEqual(run(THEME_BOOT_SCRIPT, { stored: "throws", dark: false, before: [] }), { classes: [], colorScheme: undefined });
});
