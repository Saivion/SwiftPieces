/** Build the public /r payloads directly from the Swift sources. No website or network required. */
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { z } from "zod";
import { registryItemSchema } from "../packages/cli/src/schema.ts";
import { summaries, SUMMARY_MAX } from "../registry/summaries.ts";
import { motionDrift } from "./sync-motion.ts";

const root = join(import.meta.dirname, "..");
const folders = {
  ai: "AI", backgrounds: "Backgrounds", cards: "Cards", controls: "Controls",
  data: "Data", feedback: "Feedback", glass: "Glass", inputs: "Inputs",
  lists: "Lists", media: "Media", motion: "Motion", navigation: "Navigation",
  sheets: "Sheets", text: "Text",
};
const sibling = z.string().regex(/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+$/, "Expected a sibling filename");
const headerSchema = z.strictObject({
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(Object.keys(folders)),
  minIOSVersion: z.string().regex(/^\d+(\.\d+)?$/),
  version: z.string().default("1.0.0"),
  tags: z.array(z.string()).default([]),
  registryDependencies: z.array(z.string()).default([]),
  spmDependencies: z.array(z.object({ url: z.url(), from: z.string(), product: z.string().optional() })).default([]),
  requiredCapabilities: z.array(z.string()).default([]),
  infoPlist: z.record(z.string(), z.string()).default({}),
  shaders: z.array(sibling.endsWith(".metal")).default([]),
  assets: z.array(sibling).default([]),
  pro: z.string().regex(/^[a-z0-9-]+$/).optional(),
  added: z.iso.date().optional(),
});

// Quote the notice from LICENSE without the Markdown headings and emphasis.
const notice = readFileSync(join(root, "LICENSE"), "utf8").trim().replaceAll("\r\n", "\n")
  .replace(/^.*?\n\n/, "").replace("## Commons Clause Restriction", "Commons Clause Restriction")
  .replace("## No Warranty\n\n", "").replaceAll("**", "")
  .split("\n").map(line => line ? "// " + line : "//").join("\n");
if (!notice.startsWith("// Copyright ")) throw Error("Check the notice in LICENSE");

export function parsePiece(source) {
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  if (lines[0].trimEnd() !== "// swiftpieces:") throw Error("Missing // swiftpieces: header");
  let end = 1;
  while (lines[end]?.startsWith("//")) end++;
  const yaml = lines.slice(1, end).map(line => line.replace(/^\/\/ ?/, "")).join("\n");
  const header = headerSchema.parse(parse(yaml, { maxAliasCount: 0 }));
  const body = lines.slice(end).join("\n").replace(/^\n+/, "");
  if (!body.trim()) throw Error("Empty Swift source");
  return { header, body };
}

function loadItem(category, file, now) {
  const name = file.slice(0, -6);
  const slug = name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").toLowerCase();
  const base = "registry/swift/" + category + "/";
  function read(filename) {
    const path = join(root, base, filename);
    if (!lstatSync(path).isFile()) throw Error("Expected a regular file: " + filename);
    return readFileSync(path, "utf8");
  }
  const { header, body } = parsePiece(read(file));
  if (category !== header.category) throw Error("Category does not match folder");
  function payload(filename, type, content = read(filename)) {
    return {
      path: base + filename,
      type: "registry:" + type,
      target: "SwiftPieces/" + folders[category] + "/" + filename,
      content: content.includes("\0") || content.startsWith("// Copyright (c) 2026 Saivion Hayes\n")
        ? content : notice + "\n\n" + content,
    };
  }
  const { assets, shaders, added, ...metadata } = header;
  const item = {
    $schema: "https://swiftpieces.com/schema/registry-item.json",
    name, slug, type: "registry:component", ...metadata,
    license: "MIT+Commons-Clause", swiftToolsVersion: "6.1", dependencies: [],
    assets: assets.map(f => payload(f, "asset")),
    shaders: shaders.map(f => payload(f, "shader")),
    files: [payload(file, "component", body)],
    preview: {},
    docs: "https://swiftpieces.com/docs/components/" + category + "/" + slug,
    ...(added && { added }),
    isNew: Boolean(added && added > "2026-11-24" && now - Date.parse(added) < 30 * 86_400_000),
    liquidGlass: /glassEffect|GlassEffectContainer|buttonStyle\(\.glass/.test(body),
    metal: shaders.length > 0 || /ShaderLibrary/.test(body),
  };
  registryItemSchema.parse(item);
  return item;
}

export function validateDependencies(items) {
  const graph = new Map(items.map(item => [item.name, item.registryDependencies]));
  const visited = new Set();
  const active = new Set();
  function visit(name) {
    if (visited.has(name)) return;
    if (active.has(name)) throw Error("Dependency cycle at " + name);
    if (!graph.has(name)) throw Error("Unknown registry dependency " + name);
    active.add(name);
    graph.get(name).forEach(visit);
    active.delete(name);
    visited.add(name);
  }
  graph.forEach((_, name) => visit(name));
}

export function buildRegistry(now = Date.now()) {
  const items = [];
  const slugs = new Set();
  const swift = join(root, "registry/swift");
  for (const category of readdirSync(swift).sort()) {
    const dir = join(swift, category);
    if (!Object.hasOwn(folders, category) || !lstatSync(dir).isDirectory()) throw Error("Unknown category " + category);
    for (const file of readdirSync(dir).filter(f => f.endsWith(".swift")).sort()) {
      try {
        const item = loadItem(category, file, now);
        if (slugs.has(item.slug) || item.slug === "index") throw Error("Duplicate or reserved slug " + item.slug);
        slugs.add(item.slug);
        const summary = summaries[item.name];
        if (!summary?.trim() || summary.length > SUMMARY_MAX) throw Error("Missing or oversized summary");
        items.push(item);
      } catch (error) {
        throw Error(file + ": " + error.message, { cause: error });
      }
    }
  }
  if (!items.length || Object.keys(summaries).length !== items.length) throw Error("Check registry/summaries.ts");
  validateDependencies(items);
  const drift = motionDrift();
  if (drift.length) throw Error("Run npm run motion:sync for " + drift.join(", "));
  const withoutSource = ({ content, ...file }) => file;
  const index = items.map(({ files, shaders, assets, ...item }) => ({
    ...item, files: files.map(withoutSource), shaders: shaders.map(withoutSource), assets: assets.map(withoutSource),
  }));
  return { items, index };
}

function writeRegistry({ items, index }) {
  const dist = join(root, "dist");
  const output = join(dist, "r");
  for (const dir of [dist, output]) {
    if (!existsSync(dir)) mkdirSync(dir);
    if (!lstatSync(dir).isDirectory()) throw Error("Expected a directory at " + dir);
  }
  // Remove old generated payloads only after the whole registry has validated.
  for (const file of readdirSync(output)) {
    if (/^(index|[A-Z][A-Za-z0-9]+)\.json$/.test(file)) unlinkSync(join(output, file));
  }
  const write = (name, data) => writeFileSync(join(output, name + ".json"), JSON.stringify(data, null, 2), { flag: "wx" });
  for (const item of items) write(item.name, item);
  write("index", index);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const result = buildRegistry();
  const check = process.argv.includes("--check");
  if (!check) writeRegistry(result);
  console.log(result.items.length + (check ? " pieces validated" : " pieces written to dist/r"));
}
