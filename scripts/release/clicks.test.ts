import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { clicks } from "./clicks.mjs";

// Elsewhere it depends on the Chrome that is installed (clicks.mjs).
const skip = process.platform !== "linux" && !process.env.CHROME;

const page = (script: string) => `<!DOCTYPE html><button>Open</button><p hidden>Opened</p><script>${script}</script>`;
const works = 'document.querySelector("button").onclick = () => { document.querySelector("p").hidden = false; };';
const pages: Record<string, string> = {
  "/works": page(works),
  "/does-nothing": page(""),
  "/throws": page(`${works} notDefined();`),
  "/posts": page(`${works} fetch("/count", { method: "POST" }).catch(() => {});`),
};
const got: { path: string; method: string; version?: string }[] = [];
let server: Server;
let base = "";

before(async () => {
  server = createServer((req, res) => {
    got.push({ path: req.url ?? "", method: req.method ?? "", version: String(req.headers["x-version"]) });
    const html = pages[req.url ?? ""];
    res.writeHead(html ? 200 : 404, { "content-type": "text/html" }).end(html ?? "");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((done) => server.close(() => done())));

const list = Object.keys(pages).map((path) => ({
  name: path,
  path,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  run: async ({ page, visible }: any) => {
    await page.getByRole("button", { name: "Open" }).click();
    await visible(page.getByText("Opened"), "Open doesn't open anything");
  },
}));

test("a button that does nothing and a script that throws both fail, and nothing is sent to the site", { skip }, async () => {
  const result = await clicks({ base, headers: { "x-version": "new" }, list, waitMs: 500 });
  assert.equal(result.ran, 4);
  assert.deepEqual(result.failures.sort(), ["/does-nothing: Open doesn't open anything", "/throws: the page threw ReferenceError: notDefined is not defined"]);
  assert.ok(got.every((r) => r.method === "GET" && r.version === "new"), "something else than a GET for the new version reached the site");
});

test("nothing to run is not a pass", async () => {
  assert.equal((await clicks({ base, list: [] })).ok, false);
});
