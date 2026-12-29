import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_PER_MINUTE, envelope, ingestUrl, sendServerError, stackFrames } from "./sentry-server";

const DSN = "https://abc123@o1.ingest.us.sentry.io/42";

test("a DSN names where reports go, and anything else sends nothing", () => {
  assert.match(String(ingestUrl(DSN)), /^https:\/\/o1\.ingest\.us\.sentry\.io\/api\/42\/envelope\/\?.*sentry_key=abc123/);
  assert.equal(ingestUrl(""), null);
  assert.equal(ingestUrl("https://example.com/x"), null);
});

test("a report carries the release and the route, never the query string", () => {
  const error = new TypeError("boom");
  const text = envelope(error, { path: "/docs/a?token=secret", method: "GET", routePath: "/docs/[[...slug]]", version: "v1" }, { release: "abc", environment: "production" });
  const [head, item, event] = text.trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(item.type, "event");
  assert.equal(head.event_id, event.event_id);
  assert.equal(event.release, "abc");
  assert.equal(event.transaction, "/docs/[[...slug]]");
  assert.equal(event.tags.worker_version, "v1");
  assert.equal(event.exception.values[0].type, "TypeError");
  assert.equal(text.includes("secret"), false);
});

test("frames run from the oldest call to the newest", () => {
  const frames = stackFrames("Error: x\n    at inner (worker.js:10:5)\n    at async outer (gen/server.mjs:20:7)\n    at worker.js:1:2");
  assert.deepEqual(frames.map((f) => [f.function, f.lineno]), [["?", 1], ["async outer", 20], ["inner", 10]]);
});

test("a failing Sentry never throws, and an outage doesn't flood it", async () => {
  let calls = 0;
  const send = (async () => {
    calls++;
    throw new Error("down");
  }) as unknown as typeof fetch;
  for (let i = 0; i < MAX_PER_MINUTE * 3; i++) assert.equal(await sendServerError(new Error("x"), {}, { dsn: DSN, environment: "production", send }), false);
  assert.equal(calls, MAX_PER_MINUTE);
});
