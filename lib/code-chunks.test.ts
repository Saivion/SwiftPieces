import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkLines as chunkWith, plainLineText, CHUNK_LINES, MIN_CHUNKED_LINES } from "./code-chunks";
import type { CompactNode } from "./compact-code";

// Runs of 40 lines from 120 up keep the cases small; the defaults are checked on their own.
const chunkLines = (nodes: CompactNode[]) => chunkWith(nodes, 40, 120);
const line = (...children: CompactNode[]): CompactNode => ["span", { className: "line" }, ...children];
const block = (lines: CompactNode[]): CompactNode[] => lines.flatMap((l, i) => (i === 0 ? [l] : ["\n", l]));
const text = (nodes: CompactNode[]): string => nodes.map((n) => (typeof n === "string" ? n : text(n.slice(2) as CompactNode[]))).join("");

test("a short block is left as it is", () => {
  assert.equal(chunkLines(block(Array.from({ length: 119 }, () => line("x")))), null);
});

test("a block in another shape is left as it is", () => {
  const nodes = block(Array.from({ length: 200 }, () => line("x")));
  nodes.splice(3, 0, ["span", 0, "y"]);
  assert.equal(chunkLines(nodes), null);
});

test("runs keep every node in order, 40 lines each, and the same text", () => {
  const lines = Array.from({ length: 205 }, (_, i) => line(["span", { className: "k" }, "let"], ` a${i} = ${"9".repeat(i % 7)}`));
  const nodes = block(lines);
  const chunks = chunkLines(nodes);
  assert.ok(chunks);
  assert.deepEqual(chunks.map((c) => c.lines), [40, 40, 40, 40, 40, 5]);
  assert.deepEqual(chunks.flatMap((c) => c.nodes), nodes);
  assert.equal(chunks.map((c) => text(c.nodes)).join(""), text(nodes));
  // Each run but the last ends on the newline after its last line.
  for (const c of chunks.slice(0, -1)) assert.equal(c.nodes.at(-1), "\n");
});

test("the widest line's run never skips; the others do", () => {
  const lines = Array.from({ length: 160 }, (_, i) => line(i === 97 ? "x".repeat(300) : "short"));
  const chunks = chunkLines(block(lines));
  assert.ok(chunks);
  assert.deepEqual(chunks.map((c) => c.skip), [true, true, false, true]);
});

test("a run with anything but plain ASCII token text always renders", () => {
  const lines = Array.from({ length: 160 }, () => line("plain"));
  lines[5] = line("3 Mar – 14 Apr");
  lines[45] = line("\tindented");
  lines[85] = ["span", { className: "line highlighted" }, "x"];
  lines[150] = line(["span", { style: { fontStyle: "italic" } }, "x"]);
  const chunks = chunkLines(block(lines));
  assert.ok(chunks);
  assert.deepEqual(chunks.map((c) => c.skip), [false, false, false, false]);
});

test("plain line text", () => {
  assert.equal(plainLineText(line(["span", { className: "k" }, "func"], " go() {}")), "func go() {}");
  assert.equal(plainLineText(line()), "");
  assert.equal(plainLineText(line(["span", { className: "zz" }, "x"])), null);
  assert.equal(plainLineText(line(["span", { className: "k" }, ["span", { className: "k" }, "x"]])), null);
  assert.equal(plainLineText(["span", { className: "line", "data-x": "1" }, "x"]), null);
});

test("by default, runs of 64 lines: on the 1/64 px layout grid every run starts on a whole pixel", () => {
  assert.equal(CHUNK_LINES, 64);
  assert.equal(chunkWith(block(Array.from({ length: MIN_CHUNKED_LINES - 1 }, () => line("x")))), null);
  const chunks = chunkWith(block(Array.from({ length: 200 }, () => line("x"))));
  assert.ok(chunks);
  assert.deepEqual(chunks.map((c) => c.lines), [64, 64, 64, 8]);
});
