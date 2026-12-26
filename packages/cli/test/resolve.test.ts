import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FETCH_CONCURRENCY, resolveItems } from "../src/commands/add.js";
import type { RegistryItem } from "../src/registry.js";

type Fetched = { item: RegistryItem; source: "free" | "pro" };

function fetched(name: string, opts: { deps?: string[]; registryDeps?: string[]; source?: "free" | "pro" } = {}): Fetched {
  return {
    source: opts.source ?? "pro",
    item: { name, dependencies: opts.deps ?? [], registryDependencies: opts.registryDeps ?? [], files: [], shaders: [], assets: [] } as unknown as RegistryItem,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A registry where `design-system` resolves to DesignSystem, and each answer takes `delay(name)` ms. */
function registry(delay: (name: string) => number, catalog: Record<string, Fetched>) {
  const calls: string[] = [];
  let active = 0;
  let peak = 0;
  const fetchOne = async (name: string) => {
    calls.push(name);
    active++;
    peak = Math.max(peak, active);
    try {
      await sleep(delay(name));
      const hit = catalog[name];
      if (!hit) throw new Error(`No piece named "${name}"`);
      return hit;
    } finally {
      active--;
    }
  };
  return { fetchOne, calls, peak: () => peak };
}

describe("resolveItems", () => {
  const catalog: Record<string, Fetched> = {
    A: fetched("A", { deps: ["design-system"] }),
    B: fetched("B", { deps: ["design-system", "c-piece"] }),
    C: fetched("C", { deps: ["design-system"] }),
    "c-piece": fetched("CPiece", { deps: ["design-system"] }),
    "design-system": fetched("DesignSystem"),
    Free: fetched("Free", { registryDeps: ["Glass"], deps: ["ignored-for-free"], source: "free" }),
    Glass: fetched("Glass", { source: "free" }),
  };

  it("gives the one-at-a-time order whatever order the answers come in", async () => {
    const serialOrder = ["A", "B", "C", "DesignSystem", "CPiece"];
    for (const delay of [() => 1, (n: string) => (n === "A" ? 30 : 1), (n: string) => (n === "design-system" ? 1 : 20 - n.length)]) {
      const r = registry(delay, catalog);
      const got = await resolveItems(["A", "B", "C"], r.fetchOne);
      assert.deepEqual([...got.keys()], serialOrder);
    }
  });

  it("asks for each piece and shared dependency once", async () => {
    const r = registry(() => 5, catalog);
    await resolveItems(["A", "B", "C", "A"], r.fetchOne);
    assert.deepEqual([...r.calls].sort(), ["A", "B", "C", "c-piece", "design-system"]);
  });

  it("follows a free piece's registryDependencies but not its dependencies", async () => {
    const r = registry(() => 1, catalog);
    const got = await resolveItems(["Free"], r.fetchOne);
    assert.deepEqual([...got.keys()], ["Free", "Glass"]);
    assert.ok(!r.calls.includes("ignored-for-free"));
  });

  it("never has more than FETCH_CONCURRENCY fetches under way, and does use them", async () => {
    const many: Record<string, Fetched> = { "design-system": fetched("DesignSystem") };
    const names = Array.from({ length: 20 }, (_, i) => `P${i}`);
    for (const n of names) many[n] = fetched(n, { deps: ["design-system"] });
    const r = registry(() => 10, many);
    const got = await resolveItems(names, r.fetchOne);
    assert.equal(got.size, 21);
    assert.equal(r.peak(), FETCH_CONCURRENCY);
  });

  it("stops starting fetches after a failure, lets the ones under way settle, and throws it", async () => {
    const many: Record<string, Fetched> = {};
    const names = Array.from({ length: 20 }, (_, i) => `P${i}`);
    for (const n of names) many[n] = fetched(n);
    delete many.P1;
    const r = registry((n) => (n === "P1" ? 1 : 15), many);
    await assert.rejects(resolveItems(names, r.fetchOne), /No piece named "P1"/);
    assert.ok(r.calls.length <= FETCH_CONCURRENCY + 1, `asked for ${r.calls.length}`);
  });

  it("resolves an empty list to nothing", async () => {
    const got = await resolveItems([], async () => {
      throw new Error("never");
    });
    assert.equal(got.size, 0);
  });
});
