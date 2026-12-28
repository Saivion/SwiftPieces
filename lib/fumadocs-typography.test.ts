import { test } from "node:test";
import assert from "node:assert/strict";
import typography from "@fumadocs/tailwind/typography";
import wrapped, { FROM, TO } from "./fumadocs-typography.mjs";

type Styles = Record<string, unknown>;
type Plugin = { handler: (api: Record<string, unknown>) => void };

function selectors(pluginFn: (opts?: unknown) => Plugin): string[] {
  const out: string[] = [];
  const walk = (styles: Styles) => {
    for (const [key, value] of Object.entries(styles)) {
      out.push(key);
      if (value && typeof value === "object" && !Array.isArray(value)) walk(value as Styles);
    }
  };
  pluginFn().handler({
    addVariant: () => {},
    addComponents: (components: Styles) => walk(components),
    prefix: (s: string) => s,
  });
  return out;
}

const original = selectors(typography as unknown as (opts?: unknown) => Plugin);
const fixed = selectors(wrapped as unknown as (opts?: unknown) => Plugin);

test("fumadocs typography wrapper drops the subtree-wide :not(tr:last-child *) selector", () => {
  assert.ok(original.some((s) => s.includes(FROM)));
  assert.ok(!fixed.some((s) => s.includes(FROM)));
  assert.ok(fixed.some((s) => s.includes(TO)));
});

test("fumadocs typography wrapper changes nothing else", () => {
  assert.deepEqual(fixed, original.map((s) => s.replaceAll(FROM, TO)));
});
