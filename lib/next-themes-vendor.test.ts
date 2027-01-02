import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { nextThemesDir, spSame, vendorNextThemes } from "../scripts/vendor-next-themes.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** A stand-in for <html>: its class list, attributes and inline color-scheme. */
function html(classes: string[], attrs: Record<string, string> = {}, colorScheme = "") {
  const set = new Set(classes);
  return {
    classList: { contains: (c: string) => set.has(c) },
    getAttribute: (a: string) => attrs[a] ?? null,
    hasAttribute: (a: string) => a in attrs,
    style: { colorScheme },
  };
}

describe("lib/next-themes (vendored next-themes)", () => {
  it("is exactly what scripts/vendor-next-themes.mjs makes from the installed next-themes", () => {
    const upstream = readFileSync(join(nextThemesDir(), "dist/index.mjs"), "utf8");
    const vendored = readFileSync(join(here, "next-themes/index.mjs"), "utf8");
    // Fails after a next-themes upgrade until `node scripts/vendor-next-themes.mjs` is rerun.
    assert.equal(vendored, vendorNextThemes(upstream));
  });

  it("skips only when <html> already carries the theme", () => {
    const themes = ["light", "dark"];
    // Same class and color-scheme as next-themes' own early script set: nothing to do.
    assert.equal(spSame(html(["light"], {}, "light"), "light", themes, "class", "light"), true);
    assert.equal(spSame(html(["dark", "other"], {}, "dark"), "dark", themes, "class", "dark"), true);
    // A real switch, a stale second class, a missing class or another color-scheme: apply.
    assert.equal(spSame(html(["light"], {}, "light"), "dark", themes, "class", "dark"), false);
    assert.equal(spSame(html(["light", "dark"], {}, "dark"), "dark", themes, "class", "dark"), false);
    assert.equal(spSame(html([], {}, ""), "light", themes, "class", "light"), false);
    assert.equal(spSame(html(["light"], {}, ""), "light", themes, "class", "light"), false);
    // color-scheme off (null) is not compared.
    assert.equal(spSame(html(["light"]), "light", themes, "class", null), true);
    // Data attributes, and several attributes at once.
    assert.equal(spSame(html([], { "data-theme": "dark" }), "dark", themes, "data-theme", null), true);
    assert.equal(spSame(html([], { "data-theme": "light" }), "dark", themes, "data-theme", null), false);
    assert.equal(spSame(html(["dark"], { "data-theme": "dark" }), "dark", themes, ["class", "data-theme"], null), true);
    assert.equal(spSame(html(["dark"], {}), "dark", themes, ["class", "data-theme"], null), false);
  });
});
