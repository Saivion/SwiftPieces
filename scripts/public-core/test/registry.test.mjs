import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRegistry, parsePiece, validateDependencies } from "../scripts/registry.mjs";

test("each component installs with source, and its index entry omits that source", () => {
  const { items, index } = buildRegistry();
  assert.ok(items.length > 0);
  assert.equal(index.length, items.length);
  for (const [i, item] of items.entries()) {
    assert.equal(index[i].name, item.name);
    for (const key of ["files", "assets", "shaders"]) {
      assert.equal(index[i][key].length, item[key].length);
      for (const [j, { content, ...metadata }] of item[key].entries()) {
        assert.deepEqual(index[i][key][j], metadata);
        assert.match(metadata.path, /^registry\/swift\/[a-z]+\/[\w.-]+$/);
        assert.match(metadata.target, /^SwiftPieces\/[A-Za-z]+\/[\w.-]+$/);
        if (key !== "assets") {
          assert.match(content, /^\/\/ Copyright \(c\) 2026 Saivion Hayes/);
          assert.ok(content.includes("// Commons Clause Restriction"));
          assert.ok(!content.includes("// swiftpieces:"));
        }
      }
    }
  }
});

test("a component can reference only sibling files", () => {
  const source = [
    "// swiftpieces:",
    "// title: Example",
    "// description: A drawing",
    "// category: cards",
    '// minIOSVersion: "17.0"',
    "// shaders: [Example.metal]",
    "",
    "import SwiftUI",
  ].join("\n");
  assert.equal(parsePiece(source).body, "import SwiftUI");
  for (const path of ["../../other.metal", "/tmp/other.metal", "other.swift", "sub/other.metal"]) {
    assert.throws(() => parsePiece(source.replace("Example.metal", path)), /shaders/);
  }
  assert.throws(() => parsePiece(source.replace("shaders: [Example.metal]", "assets: [../other.svg]")), /assets/);
});

test("dependencies must resolve without cycles", () => {
  const entry = (name, ...registryDependencies) => ({ name, registryDependencies });
  validateDependencies([entry("First", "Second"), entry("Second")]);
  assert.throws(() => validateDependencies([entry("First", "Second")]), /Unknown registry dependency Second/);
  assert.throws(() => validateDependencies([entry("First", "Second"), entry("Second", "First")]), /Dependency cycle/);
});
