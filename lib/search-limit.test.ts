import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SEARCH_CACHE_CONTROL, limitSearchRequest, withResultLimit, withSharedCache } from "./search-limit";

const limitOf = (url: string) => new URL(limitSearchRequest(new Request(url)).url).searchParams.get("limit");

describe("limitSearchRequest", () => {
  it("adds fumadocs' default of 60 when the client sends no limit", () => {
    assert.equal(limitOf("https://x/api/search?query=b"), "60");
  });
  it("clamps a large limit to 100 and keeps a small one", () => {
    assert.equal(limitOf("https://x/api/search?query=b&limit=5000"), "100");
    assert.equal(limitOf("https://x/api/search?query=b&limit=10"), "10");
  });
  it("falls back to 60 for a bad limit", () => {
    for (const bad of ["abc", "0", "-3", "1.5", ""]) assert.equal(limitOf(`https://x/api/search?query=b&limit=${bad}`), "60");
  });
  it("keeps the other params", () => {
    const url = new URL(limitSearchRequest(new Request("https://x/api/search?query=glass&tag=docs&locale=en")).url);
    assert.deepEqual([url.searchParams.get("query"), url.searchParams.get("tag"), url.searchParams.get("locale")], ["glass", "docs", "en"]);
  });
  it("passes the limited request to the handler", async () => {
    const get = withResultLimit(async (r) => Response.json(new URL(r.url).searchParams.get("limit")));
    assert.equal(await (await get(new Request("https://x/api/search?query=b"))).json(), "60");
  });
});

describe("withSharedCache", () => {
  it("marks successful search answers public for the edge cache, and nothing else", async () => {
    const ok = await withSharedCache(async () => Response.json([{ id: "a" }]))(new Request("https://x.test/api/search?query=a"));
    assert.equal(ok.headers.get("cache-control"), SEARCH_CACHE_CONTROL);
    const failed = await withSharedCache(async () => new Response("boom", { status: 500 }))(new Request("https://x.test/api/search?query=a"));
    assert.equal(failed.headers.get("cache-control"), null);
    const own = await withSharedCache(async () => Response.json([], { headers: { "cache-control": "no-store" } }))(new Request("https://x.test/api/search?query=a"));
    assert.equal(own.headers.get("cache-control"), "no-store");
  });
});
