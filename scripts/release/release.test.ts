/**
 * The release script against a stand-in for the live site: a small server that has two versions of every page and sends
 * each request to one of them the way Cloudflare does (the split, or a version override for a version in it).
 */
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { isBranchBuild } from "./marker.mjs";
import { isWorse, mayRelease, release } from "./release.mjs";
import { site } from "./site.mjs";
import { smoke } from "./smoke.mjs";
import { readConfig, sharedWithProduction } from "./staging.mjs";

const OLD = "11111111-1111-4111-8111-111111111111";
const NEW = "22222222-2222-4222-8222-222222222222";
type Break = "page" | "chunk" | "cut-off" | "health" | "no-override" | "at-100";

let server: Server;
let origin = "";
let split: [string, number][] = [];
let broken: Break | null = null;
const history: string[] = [];

const pages = [...site.keyPages, ...Array.from({ length: site.minPages }, (_, i) => `/docs/page-${i}`)];

before(async () => {
  server = createServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://x").pathname + new URL(req.url ?? "/", "http://x").search;
    const wanted = String(req.headers["cloudflare-workers-version-overrides"] ?? "").match(/"([^"]+)"/)?.[1];
    const inSplit = split.some(([id]) => id === wanted);
    const version = wanted && inSplit && broken !== "no-override" ? wanted : [...split].sort((a, b) => b[1] - a[1])[0][0];
    const isNew = version === NEW;
    const answer = (status: number, type: string, body: string) => res.writeHead(status, { "content-type": type }).end(body);

    if (path === site.health) return answer(200, "application/json", JSON.stringify({ ok: true, version }));
    const api = site.apis.find((a: { path: string }) => a.path === path);
    if (api) return answer(api.status, "application/json", api.includes ?? "{}");
    if (path === "/sitemap.xml") return answer(200, "application/xml", `<urlset>${pages.map((p) => `<url><loc>${site.origin}${p}</loc></url>`).join("")}</urlset>`);
    if (path.startsWith("/_next/static/")) return isNew && broken === "chunk" ? answer(404, "text/html", "no") : answer(200, "text/javascript", "1");
    if (!pages.includes(path)) return answer(404, "text/html", "no");
    if (isNew && broken === "page" && path === "/docs/page-7") return answer(500, "text/html", "Internal Server Error");
    if (isNew && broken === "at-100" && split[0][0] === NEW && split[0][1] === 100) return answer(500, "text/html", "Internal Server Error");
    const html = `<!DOCTYPE html><html><head><script src="/_next/static/chunks/${version.slice(0, 4)}.js"></script></head><body>ok</body>`;
    return answer(200, "text/html", isNew && broken === "cut-off" && path === "/" ? html : `${html}</html>`);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((done) => server.close(() => done())));
beforeEach(() => {
  split = [[OLD, 100]];
  broken = null;
  history.length = 0;
});

const run = (overrides = {}) =>
  release({
    origin,
    build: { env: "production", commit: "abcdef1234" },
    live: () => split.map(([id, percent]) => ({ id, percent })),
    traffic: (next: [string, number][]) => {
      split = next;
      history.push(next.map(([id, percent]) => `${id === NEW ? "new" : "old"} ${percent}`).join(", "));
    },
    migrate: async () => {},
    upload: () => NEW,
    answers: async () => null,
    clicks: async () => ({ ok: true, ran: 1, failures: [] }),
    log: () => {},
    watchMs: 1,
    everyMs: 1,
    spreadMs: 300,
    ...overrides,
  });

test("a good version is tested at 0% and then goes to everyone at once", async () => {
  assert.deepEqual(await run(), { version: NEW, previous: OLD });
  assert.deepEqual(history, ["new 0, old 100", "new 100"]);
});

for (const problem of ["page", "chunk", "cut-off", "no-override"] as const) {
  test(`a version with a problem (${problem}) is never given to a visitor`, async () => {
    broken = problem;
    await assert.rejects(run());
    assert.deepEqual(history, ["new 0, old 100", "old 100"]);
  });
}

test("a version whose buttons don't work is never given to a visitor", async () => {
  let asked = "";
  const clicks = async ({ headers }: { headers: Record<string, string> }) => {
    asked = headers["Cloudflare-Workers-Version-Overrides"];
    return { ok: false, ran: 1, failures: ["search: the search button doesn't open the search"] };
  };
  await assert.rejects(run({ clicks }), /click tests/);
  assert.match(asked, new RegExp(NEW));
  assert.deepEqual(history, ["new 0, old 100", "old 100"]);
});

test("a browser that doesn't start stops the release too", async () => {
  await assert.rejects(run({ clicks: async () => { throw new Error("no browser"); } }), /no browser/);
  assert.deepEqual(history, ["new 0, old 100", "old 100"]);
});

test("the click tests can be switched off", async () => {
  await run({ clicks: null });
  assert.equal(history.at(-1), "new 100");
});

/** What visitors got: from the old version before the release, and from the new one after it. */
const visitors = (before: { requests: number; errors: number }, after: { requests: number; errors: number }) => ({
  answers: async ([version]: string[]) => new Map([[version, version === OLD ? before : after]]),
});

test("errors only visitors meet bring the old version back", async () => {
  await assert.rejects(run(visitors({ requests: 7000, errors: 10 }, { requests: 80, errors: 9 })), /9 of 80/);
  assert.deepEqual(history, ["new 0, old 100", "new 100", "old 100"]);
});

test("errors the old version had just as often don't stop a release", async () => {
  await run(visitors({ requests: 7000, errors: 700 }, { requests: 80, errors: 9 }));
  assert.equal(history.at(-1), "new 100");
});

test("a version that only fails once everyone is on it is taken off again", async () => {
  broken = "at-100";
  await assert.rejects(run());
  assert.deepEqual(history.slice(-2), ["new 100", "old 100"]);
});

test("nothing changes for visitors when the database or the upload fails", async () => {
  await assert.rejects(run({ migrate: async () => { throw new Error("no permission"); } }), /no permission/);
  await assert.rejects(run({ upload: () => { throw new Error("too big"); } }), /too big/);
  assert.deepEqual(history, []);
});

test("a release doesn't start on top of another one", async () => {
  split = [[NEW, 10], [OLD, 90]];
  await assert.rejects(run(), /part way through/);
  assert.deepEqual(history, []);
});

test("one stray error is not a verdict, and neither is an old version that is just as bad", () => {
  assert.equal(isWorse({ requests: 40, errors: 1 }, { requests: 400, errors: 0 }), false);
  assert.equal(isWorse({ requests: 100, errors: 5 }, { requests: 900, errors: 40 }), false);
  assert.equal(isWorse({ requests: 100, errors: 5 }, { requests: 900, errors: 2 }), true);
  assert.equal(isWorse(undefined, undefined), false);
});

test("only the production branch's build may release", () => {
  const production = { WORKERS_CI: "1", WORKERS_CI_BRANCH: site.production.branch };
  assert.match(String(mayRelease(production as never, [])), /Free Worker/);
  assert.match(String(mayRelease({ ...production, SWIFTPIECES_RELEASE_WORKER: "swiftpiecespro" } as never, [])), /Free Worker/);
  assert.equal(mayRelease({ ...production, SWIFTPIECES_RELEASE_WORKER: site.worker } as never, []), null);
  assert.match(String(mayRelease({ WORKERS_CI: "1", WORKERS_CI_BRANCH: site.staging.branch } as never, [])), /only/);
  assert.match(String(mayRelease({} as never, [])), /--production/);
});

test("another branch's build publishes nothing", () => {
  assert.equal(isBranchBuild({ WORKERS_CI: "1", WORKERS_CI_BRANCH: "feat/anything" } as never), true);
  assert.equal(isBranchBuild({ WORKERS_CI: "1", WORKERS_CI_BRANCH: site.production.branch } as never), false);
  assert.equal(isBranchBuild({} as never), false);
});

test("the smoke test passes a good copy and names what is wrong with a bad one", async () => {
  assert.equal((await smoke({ base: origin, retries: 0 })).ok, true);
  split = [[NEW, 100]];
  broken = "chunk";
  const result = await smoke({ base: origin, retries: 0 });
  assert.equal(result.ok, false);
  assert.match(result.failures[0], /_next\/static\/chunks\/2222\.js: status 404/);
});

test("staging shares nothing with production", () => {
  const config = readConfig();
  assert.deepEqual(sharedWithProduction(config), []);
  const mixed = structuredClone(config);
  mixed.env.staging.r2_buckets[0].bucket_name = config.r2_buckets[0].bucket_name;
  mixed.env.staging.kv_namespaces = [];
  const problems = sharedWithProduction(mixed).join("\n");
  assert.match(problems, /both use/);
  assert.match(problems, /staging has no .*kv_namespaces/);
});
