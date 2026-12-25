/**
 * Single source of truth: registry/swift/<category>/<Name>.swift
 *
 * Each .swift file starts with a `// swiftpieces:` header block (YAML inside
 * line comments). An optional sidecar <Name>.mdx next to it holds prose.
 * This script emits, mirroring React Bits' unified build (spec §4):
 *   registry/__registry__/index.json   public index (no file contents)
 *   registry/__registry__/blocks.json  the blocks' public index (no file contents)
 *   registry/__registry__/items.json   full items, pieces and blocks (committed; read only by `next dev`)
 *   public/_registry-items/<name>.json one full item per file, read by the Worker through ASSETS
 *                                      (lib/registry-items.ts); gitignored, private (wrangler.jsonc)
 *   content/docs/<category>/<slug>.mdx generated docs pages
 *   content/docs/patterns/...          generated pattern pages: free blocks with source, Pro patterns as locked pages
 *   registry/__registry__/docs.json    every docs page's URL, title and search text (search, sitemap)
 *   registry/__registry__/skills.json  the free agent skills in skills/, served by the MCP as prompts and resources
 *   public/llms.txt                    AI discoverability
 *   public/schema/registry-item.json   JSON schema for the registry protocol
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { structure } from "fumadocs-core/mdx-plugins";
import { findPath, type Root } from "fumadocs-core/page-tree";
import { loader, type VirtualFile } from "fumadocs-core/source";
import remarkMdx from "remark-mdx";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  blockItemSchema,
  categorySchema,
  registryItemSchema,
  type BlockIndexEntry,
  type BlockItem,
  type Category,
  type RegistryIndexEntry,
  type RegistryItem,
} from "../lib/registry-schema";
import { categories } from "../lib/categories";
import { SEO_PATTERNS_ON_PRO } from "../lib/seo-flags";
import { blockCategories, blockCategoryIds, blockPath, blockSlug, patternSlug, proBlocks, proBlockUrl, type BlockCategory } from "../lib/blocks";
import { exploreProPages, proCatalog, proCountsLabel, proPlans } from "../lib/pro-catalog";
import { hubs, hubItems, hubPath } from "../lib/hubs";
import { homeFaqs } from "../lib/faqs";
import { changelog, changelogPath } from "../lib/changelog";
import { appSlugs } from "../lib/apps/slugs";
import { motionDrift } from "./sync-motion";
import type { KnownPages } from "../lib/known-pages";
import { SUMMARY_MAX, summaries } from "../registry/summaries";

const ROOT = join(import.meta.dirname, "..");
const SWIFT_DIR = join(ROOT, "registry/swift");
const BLOCKS_DIR = join(ROOT, "registry/blocks");
const OUT_DIR = join(ROOT, "registry/__registry__");
const DOCS_DIR = join(ROOT, "content/docs");
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://swiftpieces.com";
const MEDIA_URL = process.env.NEXT_PUBLIC_MEDIA_URL ?? "https://media.swiftpieces.com";
const PRO_URL = process.env.NEXT_PUBLIC_PRO_URL ?? "https://pro.swiftpieces.com";

/**
 * The copyright and permission notice LICENSE requires in every copy. Quoted here, not rewritten:
 * the LICENSE file itself is unchanged. Markdown emphasis in that file is not part of the notice.
 */
const INSTALLED_LICENSE_NOTICE = `// Copyright (c) 2026 Saivion Hayes
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, and distribute the Software as part of
// an application, website, or product, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// Commons Clause Restriction
//
// You may use this Software, including for any commercial purpose, so long as
// you do not sell, sublicense, or redistribute the components themselves, whether
// alone, in a bundle, or as a ported version.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.`;

/** Prepended to every installed text file. Binary content (a NUL byte) is left as it is. */
function withLicenseNotice(content: string): string {
  if (content.includes("\0") || content.startsWith("// Copyright (c) 2026 Saivion Hayes\n")) return content;
  return `${INSTALLED_LICENSE_NOTICE}\n\n${content}`;
}

const headerSchema = z.object({
  title: z.string(),
  description: z.string(),
  category: categorySchema,
  minIOSVersion: z.string(),
  version: z.string().default("1.0.0"),
  tags: z.array(z.string()).default([]),
  registryDependencies: z.array(z.string()).default([]),
  spmDependencies: z.array(z.object({ url: z.string(), from: z.string(), product: z.string().optional() })).default([]),
  requiredCapabilities: z.array(z.string()).default([]),
  infoPlist: z.record(z.string(), z.string()).default({}),
  shaders: z.array(z.string()).default([]),
  assets: z.array(z.string()).default([]),
  /** The SwiftPieces Pro screen this piece grows into (a Pro registry id), shown as the upgrade path on its page. */
  pro: z.string().regex(/^[a-z0-9-]+$/).optional(),
  /** Day the piece shipped, as "YYYY-MM-DD" (quoted, so YAML keeps it a string). Drives the "New" badge. */
  added: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

/** A block's header: a piece's, with a block category. `registryDependencies` names the pieces it is built from. */
const blockHeaderSchema = headerSchema.extend({ category: z.enum(blockCategoryIds) });

/**
 * The "New" badge marks every piece added in the last this-many days (measured at registry build time),
 * so a run of drops (the advent doors, the list pieces before them) all wear it together and lead
 * /components, newest first. Each piece loses it on its own once it is older than this.
 */
const NEW_FOR_DAYS = 30;
const isRecent = (added: string) => Date.now() - Date.parse(`${added}T00:00:00Z`) < NEW_FOR_DAYS * 86_400_000;
/**
 * Pieces added on or before this date never show New, whatever NEW_FOR_DAYS says. The owner retired the
 * 2026-10-12 wave early (2026-10-19); on 2026-12-15 New moved to everything from the advent run on
 * (the 2026-11-30 list pieces and the doors), so the 2026-11-24 wave sits with the rest of the library.
 * Blocks follow their own rule below.
 */
const PIECES_NEW_RETIRED_THROUGH = "2026-11-24";

// Docs live under the single "components" root section: /docs/components/<category slug>/<piece slug>.
export const docsPath = (category: Category, slug: string) => `/docs/components/${categories[category].slug}/${slug}`;

type PreviewManifest = Record<string, { webm?: string; mp4?: string; poster?: string }>;

function readPreviewManifest(): PreviewManifest {
  const p = join(ROOT, "previews/manifest.json");
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as PreviewManifest) : {};
}


/** Absolute URLs pass through; "/previews/x" is site-relative; anything else is an R2 key under MEDIA_URL. */
function mediaUrl(value?: string): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//.test(value)) return value;
  if (value.startsWith("/")) return `${SITE_URL}${value}`;
  return `${MEDIA_URL}/${value}`;
}

function parseHeader<S extends z.ZodType = typeof headerSchema>(source: string, file: string, schema?: S): { header: z.infer<S>; body: string } {
  const lines = source.split("\n");
  if (!lines[0]?.startsWith("// swiftpieces:")) {
    throw new Error(`${file}: first line must be "// swiftpieces:"`);
  }
  const yamlLines: string[] = [];
  let end = 1;
  for (; end < lines.length; end++) {
    const line = lines[end];
    if (!line.startsWith("//")) break;
    yamlLines.push(line.replace(/^\/\/ ?/, ""));
  }
  const parsed = (schema ?? headerSchema).safeParse(parseYaml(yamlLines.join("\n")));
  if (!parsed.success) {
    throw new Error(`${file}: invalid header\n${parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  }
  return { header: parsed.data as z.infer<S>, body: lines.slice(end).join("\n").replace(/^\n+/, "") };
}

export function toSlug(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

function build() {
  // Each piece carries its own copy of the motion sections it uses (registry/foundation/PieceMotion.swift).
  // A stale copy would ship old motion to the registry and the docs, so it stops the build.
  const drift = motionDrift();
  if (drift.length) throw new Error(`Piece motion blocks are out of date in ${drift.join(", ")}. Run \`npm run motion:sync\`.`);
  const previews = readPreviewManifest();
  const items: RegistryItem[] = [];

  for (const category of readdirSync(SWIFT_DIR).sort()) {
    const catDir = join(SWIFT_DIR, category);
    const parsedCat = categorySchema.safeParse(category);
    if (!parsedCat.success) throw new Error(`Unknown category folder: ${category}`);

    for (const file of readdirSync(catDir).filter((f) => f.endsWith(".swift")).sort()) {
      const name = basename(file, ".swift");
      const abs = join(catDir, file);
      const raw = readFileSync(abs, "utf8");
      const { header, body } = parseHeader(raw, relative(ROOT, abs));
      if (header.category !== parsedCat.data) {
        throw new Error(`${file}: header category "${header.category}" does not match folder "${category}"`);
      }
      const slug = toSlug(name);
      const folder = categories[header.category].folder;
      const preview = previews[slug] ?? {};

      const shaders = header.shaders.map((s) => {
        const p = join(catDir, s);
        if (!existsSync(p)) throw new Error(`${file}: shader ${s} not found`);
        return {
          path: relative(ROOT, p),
          type: "registry:shader" as const,
          target: `SwiftPieces/${folder}/${s}`,
          content: withLicenseNotice(readFileSync(p, "utf8")),
        };
      });
      const assets = header.assets.map((a) => {
        const p = join(catDir, a);
        if (!existsSync(p)) throw new Error(`${file}: asset ${a} not found`);
        return {
          path: relative(ROOT, p),
          type: "registry:asset" as const,
          target: `SwiftPieces/${folder}/${a}`,
          content: withLicenseNotice(readFileSync(p, "utf8")),
        };
      });

      const item = registryItemSchema.parse({
        name,
        slug,
        type: "registry:component",
        title: header.title,
        description: header.description,
        category: header.category,
        version: header.version,
        minIOSVersion: header.minIOSVersion,
        tags: header.tags,
        registryDependencies: header.registryDependencies,
        spmDependencies: header.spmDependencies,
        requiredCapabilities: header.requiredCapabilities,
        infoPlist: header.infoPlist,
        shaders,
        assets,
        files: [
          {
            path: relative(ROOT, abs),
            type: "registry:component",
            target: `SwiftPieces/${folder}/${file}`,
            content: withLicenseNotice(body),
          },
        ],
        preview: {
          video: mediaUrl(preview.webm),
          videoMp4: mediaUrl(preview.mp4),
          poster: mediaUrl(preview.poster),
        },
        docs: `${SITE_URL}${docsPath(header.category, slug)}`,
        pro: header.pro,
        added: header.added,
        isNew: false, // set below, once the latest wave is known
        liquidGlass: /glassEffect|GlassEffectContainer|buttonStyle\(\.glass/.test(body),
        metal: shaders.length > 0 || /ShaderLibrary/.test(body),
      });
      items.push(item);
    }
  }
  // Advent pieces still behind their door get New too: the pages hide them until it opens (lib/advent.ts),
  // so each one shows up already badged and leading the grid on its day, with no rebuild needed.
  for (const i of items) i.isNew = Boolean(i.added) && isRecent(i.added!) && i.added! > PIECES_NEW_RETIRED_THROUGH;

  const names = new Set(items.map((i) => i.name));
  for (const item of items) {
    for (const dep of item.registryDependencies) {
      if (!names.has(dep)) throw new Error(`${item.name}: registryDependency "${dep}" does not exist`);
    }
  }

  const blocks = buildBlocks(items);

  // Every piece and block needs a recording scene, or previews silently go missing.
  const catalog = readFileSync(join(ROOT, "previews/SwiftPiecesPreviews/PreviewCatalog.swift"), "utf8");
  const missingScenes = [...items, ...blocks].filter((i) => !catalog.includes(`"${i.name}"`)).map((i) => i.name);
  if (missingScenes.length) throw new Error(`PreviewCatalog.swift has no scene for: ${missingScenes.join(", ")}`);
  checkSummaries([...items, ...blocks].map((i) => i.name));

  mkdirSync(OUT_DIR, { recursive: true });
  const index: RegistryIndexEntry[] = items.map((i) => ({
    ...i,
    files: i.files.map(({ content: _c, ...f }) => f),
    shaders: i.shaders.map(({ content: _c, ...f }) => f),
    assets: i.assets.map(({ content: _c, ...f }) => f),
  }));
  writeFileSync(join(OUT_DIR, "index.json"), JSON.stringify(index, null, 2));
  const blockIndex: BlockIndexEntry[] = blocks.map((b) => ({
    ...b,
    files: b.files.map(({ content: _c, ...f }) => f),
    shaders: b.shaders.map(({ content: _c, ...f }) => f),
    assets: b.assets.map(({ content: _c, ...f }) => f),
  }));
  writeFileSync(join(OUT_DIR, "blocks.json"), JSON.stringify(blockIndex, null, 2));
  writeFileSync(join(OUT_DIR, "items.json"), JSON.stringify(Object.fromEntries([...items, ...blocks].map((i) => [i.name, i])), null, 2));
  writeItemAssets([...items, ...blocks]);

  writeDocs(items);
  writeBlockDocs(blocks);
  writeDocsIndex();
  writeLlms(items, blocks);
  writeSchema();
  writeReadmeCount(items.length, Object.keys(categories).length);
  writeSkills();

  console.log(`registry: ${items.length} free pieces, ${items.filter((i) => i.liquidGlass).length} Liquid Glass, ${items.filter((i) => i.metal).length} Metal; ${blocks.length} free blocks, ${proBlocks.length} Pro blocks listed`);
}

/**
 * The free agent skills: skills/<name>/SKILL.md (Agent Skills frontmatter) plus references/*.md. The
 * MCP serves each one as a prompt, a tool and resources, so a Worker with no file system can read them.
 */
function writeSkills() {
  const dir = join(ROOT, "skills");
  const skills = existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name)).map((d) => {
        const raw = readFileSync(join(dir, d.name, "SKILL.md"), "utf8");
        const fm = raw.match(/^---\n([\s\S]*?)\n---\n/);
        if (!fm) throw new Error(`skills/${d.name}/SKILL.md has no frontmatter`);
        const meta = z.object({ name: z.literal(d.name), description: z.string().min(1), metadata: z.object({ version: z.string() }).passthrough() }).passthrough().parse(parseYaml(fm[1]));
        const body = raw.slice(fm[0].length).trim();
        const title = body.match(/^# (.+)$/m)?.[1] ?? d.name;
        const refDir = join(dir, d.name, "references");
        const references = existsSync(refDir)
          ? readdirSync(refDir).filter((f) => f.endsWith(".md")).sort().map((f) => {
              const text = readFileSync(join(refDir, f), "utf8").trim();
              return { id: basename(f, ".md"), title: text.match(/^# (.+)$/m)?.[1] ?? basename(f, ".md"), body: text };
            })
          : [];
        // SKILL.md links its references by relative path; every one must exist, or the agent follows a dead link.
        for (const [, ref] of body.matchAll(/\]\(references\/([\w-]+)\.md\)/g)) {
          if (!references.some((r) => r.id === ref)) throw new Error(`skills/${d.name}/SKILL.md links references/${ref}.md, which does not exist`);
        }
        return { name: meta.name, title, description: meta.description, version: meta.metadata.version, body, references };
      })
    : [];
  writeFileSync(join(OUT_DIR, "skills.json"), JSON.stringify(skills, null, 2));
}

/**
 * Free blocks: registry/blocks/<category>/<Name>Block.swift, with the same header as a piece but a block category.
 * A block is built from pieces, which it names in `registryDependencies` and the CLI installs with it. It installs
 * to SwiftPieces/Blocks/. Each one also needs a sidecar .mdx, since a block's page explains how its parts fit.
 */
function buildBlocks(pieces: RegistryItem[]): BlockItem[] {
  mkdirSync(OUT_DIR, { recursive: true });
  const pieceNames = new Set(pieces.map((p) => p.name));
  const out: BlockItem[] = [];
  for (const category of existsSync(BLOCKS_DIR) ? readdirSync(BLOCKS_DIR).sort() : []) {
    const catDir = join(BLOCKS_DIR, category);
    const parsedCat = z.enum(blockCategoryIds).safeParse(category);
    if (!parsedCat.success) throw new Error(`Unknown block category folder: ${category} (lib/blocks.ts blockCategories)`);
    for (const file of readdirSync(catDir).filter((f) => f.endsWith(".swift")).sort()) {
      const name = basename(file, ".swift");
      const abs = join(catDir, file);
      if (!/Block$/.test(name)) throw new Error(`${relative(ROOT, abs)}: a block's type ends in "Block"`);
      const { header, body } = parseHeader(readFileSync(abs, "utf8"), relative(ROOT, abs), blockHeaderSchema);
      if (header.category !== parsedCat.data) throw new Error(`${file}: header category "${header.category}" does not match folder "${category}"`);
      if (!existsSync(join(catDir, `${name}.mdx`))) throw new Error(`${relative(ROOT, abs)}: a block needs its notes in ${name}.mdx`);
      if (!header.registryDependencies.length) throw new Error(`${file}: a block is built from pieces; name them in registryDependencies`);
      for (const dep of header.registryDependencies) {
        if (!pieceNames.has(dep)) throw new Error(`${name}: registryDependency "${dep}" is not a free piece`);
      }
      if (pieceNames.has(name)) throw new Error(`${name}: a block can't share a piece's name`);
      out.push(blockItemSchema.parse({
        name,
        slug: blockSlug(name),
        type: "registry:block",
        title: header.title,
        description: header.description,
        category: header.category,
        version: header.version,
        minIOSVersion: header.minIOSVersion,
        tags: header.tags,
        registryDependencies: header.registryDependencies,
        spmDependencies: header.spmDependencies,
        requiredCapabilities: header.requiredCapabilities,
        infoPlist: header.infoPlist,
        shaders: [],
        assets: [],
        files: [{ path: relative(ROOT, abs), type: "registry:block", target: `SwiftPieces/Blocks/${file}`, content: withLicenseNotice(body) }],
        preview: {},
        docs: `${SITE_URL}${blockPath({ category: header.category, name })}`,
        pro: header.pro,
        added: header.added,
        isNew: false,
        // Every free piece is liquid glass, so a block built from them is too, as is one drawing its own.
        liquidGlass: /pieceLiquid|glassEffect/.test(body) || header.registryDependencies.some((d) => pieces.find((p) => p.name === d)?.liquidGlass),
        metal: false,
      }));
    }
  }
  const names = new Set(out.map((b) => b.name));
  if (proCatalog.blocks !== proBlocks.length) throw new Error(`lib/pro-catalog.ts says Pro has ${proCatalog.blocks} patterns; lib/blocks.ts lists ${proBlocks.length}`);
  for (const p of proBlocks) {
    if (names.has(p.name) || pieceNames.has(p.name)) throw new Error(`Pro block ${p.name} shares a name with a free piece or block`);
  }
  // Patterns no longer wear New (2026-11-02): New is kept for Games and the newest free pieces.
  for (const b of out) b.isNew = false;
  writeFileSync(join(OUT_DIR, "pro-blocks.json"), JSON.stringify(proBlocks.map((p) => ({ ...p, slug: patternSlug(p), isNew: false })), null, 2));
  return out;
}


/** The README's piece count is generated from the registry, so it cannot drift from the files. */
function writeReadmeCount(pieces: number, categoryCount: number) {
  const path = join(ROOT, "README.md");
  const text = readFileSync(path, "utf8");
  const pattern = /\*\*\d+ pieces across \d+ categories:\*\*/;
  if (!pattern.test(text)) throw new Error("README.md is missing the \"N pieces across M categories\" sentence.");
  const next = text.replace(pattern, `**${pieces} pieces across ${categoryCount} categories:**`);
  if (next !== text) writeFileSync(path, next);
}


/** Pulls the `///` doc block above the first `public struct|extension` and the `#Preview` body. */
function extractDocs(body: string) {
  const lines = body.split("\n");
  const docLines: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*\/\/\//.test(line)) {
      docLines.push(line.replace(/^\s*\/\/\/ ?/, ""));
    } else if (docLines.length && /^\s*(public|@available|@MainActor|@Observable)/.test(line)) {
      break;
    } else if (docLines.length) {
      docLines.length = 0;
    }
  }
  let summary = "";
  const params: { name: string; text: string }[] = [];
  let inParams = false;
  for (const l of docLines) {
    if (/^- Parameters:/.test(l)) { inParams = true; continue; }
    const m = inParams ? l.match(/^\s*-\s*([A-Za-z0-9_]+):\s*(.*)$/) : null;
    if (m) params.push({ name: m[1], text: m[2] });
    else if (!inParams && l.trim()) summary += (summary ? " " : "") + l.trim();
  }
  const previewStart = body.indexOf("#Preview");
  let preview = "";
  if (previewStart >= 0) {
    const open = body.indexOf("{", previewStart);
    let depth = 0;
    for (let i = open; i < body.length; i++) {
      if (body[i] === "{") depth++;
      if (body[i] === "}") { depth--; if (depth === 0) { preview = body.slice(open + 1, i); break; } }
    }
    // Dedent by the smallest indent.
    const pl = preview.replace(/^\n+|\s+$/g, "").split("\n");
    const indent = Math.min(...pl.filter((l) => l.trim()).map((l) => l.match(/^\s*/)![0].length));
    preview = pl.map((l) => l.slice(indent)).join("\n");
  }
  return { summary, params, preview };
}

/**
 * Every piece and free block shows a short description under its docs title (registry/summaries.ts),
 * not the Swift header's full paragraph: one exists for each, none runs past SUMMARY_MAX, and none
 * names something the registry no longer has.
 */
function checkSummaries(names: string[]) {
  const missing = names.filter((n) => !summaries[n]);
  const long = names.filter((n) => (summaries[n]?.length ?? 0) > SUMMARY_MAX);
  const stale = Object.keys(summaries).filter((k) => !names.includes(k));
  const problems = [
    missing.length ? `no short description for ${missing.join(", ")}` : "",
    long.length ? `over ${SUMMARY_MAX} characters: ${long.join(", ")}` : "",
    stale.length ? `not in the registry: ${stale.join(", ")}` : "",
  ].filter(Boolean);
  if (problems.length) throw new Error(`registry/summaries.ts: ${problems.join("; ")}.`);
}

function writeDocs(items: RegistryItem[]) {
  // Everything under content/docs/components is generated, so the section is rebuilt from scratch; stale legacy category folders at the docs root go too.
  for (const cat of Object.keys(categories)) rmSync(join(DOCS_DIR, cat), { recursive: true, force: true });
  const root = join(DOCS_DIR, "components");
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });

  const cats = (Object.keys(categories) as Category[]).filter((c) => items.some((i) => i.category === c));
  writeFileSync(join(root, "index.mdx"), `---\ntitle: "All SwiftUI components"\ndescription: "Every free SwiftPieces component for iOS with a live preview. Filter by category, then open a piece for its source and install command."\nindex: true\n---\n\n{/* GENERATED FILE. Edit scripts/build-registry.ts. */}\n`);
  // Explore Pro: Pro's screens, flows, templates and games as cards that open on pro.swiftpieces.com. The cards
  // come from lib/pro-cards.json and public/pro-cards/, refreshed by scripts/pro-cards/capture.ts.
  writeFileSync(join(root, "screens.mdx"), `---\ntitle: "Screens"\ndescription: "Production-ready SwiftUI screens from SwiftPieces Pro. Each one is a complete, themed screen you drop into your app and wire to your data."\npro: "screen"\n---\n\n{/* GENERATED FILE. Edit scripts/build-registry.ts. */}\n`);
  writeFileSync(join(root, "flows.mdx"), `---\ntitle: "Flows"\ndescription: "Whole journeys through SwiftPieces Pro's app templates, screen by screen: first run and sign in, the core of each app, then settings."\npro: "flow"\n---\n\n{/* GENERATED FILE. Edit scripts/build-registry.ts. */}\n`);
  writeFileSync(join(root, "templates.mdx"), `---\ntitle: "Templates"\ndescription: "Complete Xcode app templates from SwiftPieces Pro, wired end to end. Open the project, swap the brand and the copy, ship."\npro: "template"\n---\n\n{/* GENERATED FILE. Edit scripts/build-registry.ts. */}\n`);
  // Games: every game in SwiftPieces Games (lib/pro-catalog.ts proGames), each opening its page on pro.swiftpieces.com.
  writeFileSync(join(root, "games.mdx"), `---\ntitle: "Games"\ndescription: "Complete iOS games from SwiftPieces Games, in SwiftUI and Metal. Real levels, Game Center and a StoreKit shop, with the full Xcode project."\npro: "game"\n---\n\n{/* GENERATED FILE. Edit scripts/build-registry.ts. */}\n`);
  writeFileSync(join(root, "meta.json"), JSON.stringify({
    title: "Components",
    root: true,
    pages: ["index", "---Explore Pro---", ...exploreProPages, `---Categories · ${cats.length}---`, ...cats.map((c) => categories[c].slug)],
  }, null, 2));

  for (const cat of cats) {
    const dir = join(root, categories[cat].slug);
    mkdirSync(dir, { recursive: true });
    const members = items.filter((i) => i.category === cat);
    writeFileSync(join(dir, "meta.json"), JSON.stringify({ title: categories[cat].title, description: categories[cat].description, defaultOpen: false, pages: members.map((i) => i.slug) }, null, 2));
    for (const item of members) {
      const sidecar = join(SWIFT_DIR, item.category, `${item.name}.mdx`);
      const prose = existsSync(sidecar) ? readFileSync(sidecar, "utf8").trim() : "";
      const frontmatter = { title: item.title, description: summaries[item.name], piece: item.name, category: item.category, minIOSVersion: item.minIOSVersion, version: item.version, tags: item.tags, registryDependencies: item.registryDependencies };
      const fm = Object.entries(frontmatter).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
      const docs = extractDocs(item.files[0].content ?? "");
      const paramsTable = docs.params.length ? `## Parameters\n\n| Parameter | Description |\n| --- | --- |\n${docs.params.map((p) => `| \`${p.name}\` | ${p.text.replace(/\|/g, "\\|")} |`).join("\n")}\n` : "";
      const usage = docs.preview ? `## Usage\n\n\`\`\`swift\n${docs.preview}\n\`\`\`\n` : "";
      const sources = [item.files[0], ...item.shaders];
      const sourceTabs = sources.map((f) => { const lang = f.target.endsWith(".metal") ? "cpp" : "swift"; return `<Tab value="${basename(f.target)}">\n\n\`\`\`${lang} title="${basename(f.target)}"\n${f.content?.trimEnd()}\n\`\`\`\n\n</Tab>`; }).join("\n");
      const tabNames = sources.map((f) => `"${basename(f.target)}"`).join(", ");
      // The page opens on Preview and Code (components/docs/showcase.tsx), the source highlighted here at build time
      // as the Code tab, then the piece's facts, then its notes, usage and parameters.
      const tone = item.category === "backgrounds" ? ' tone="black"' : "";
      writeFileSync(join(dir, `${item.slug}.mdx`), `---\n${fm}\n---\n\n{/* GENERATED FILE. Edit registry/swift/${item.category}/${item.name}.swift or ${item.name}.mdx instead. */}\n\n<Showcase name="${item.name}"${tone}>\n\n<Tabs items={[${tabNames}]}>\n${sourceTabs}\n</Tabs>\n\n</Showcase>\n\n<PieceFacts name="${item.name}" />\n\n${docs.summary}\n\n${prose}\n\n${usage}\n${paramsTable}`);
    }
  }
  writeFileSync(join(DOCS_DIR, "meta.json"), JSON.stringify({ title: "SwiftPieces", pages: ["introduction", "choosing", "installation", "cli", "mcp", "liquid-glass", "sounds", "guides", "components", "patterns"] }, null, 2));
}

/**
 * content/docs/patterns: the All patterns page, then a folder per category (Pro's) holding its free blocks (notes,
 * usage, parameters and source, like a piece) and its Pro patterns (a locked page: preview, what is inside, and where
 * to get it). Everything under it is generated, so the section is rebuilt from scratch. The old content/docs/blocks
 * goes with it; next.config.ts forwards its URLs.
 */
function writeBlockDocs(blocks: BlockItem[]) {
  rmSync(join(DOCS_DIR, "blocks"), { recursive: true, force: true });
  const root = join(DOCS_DIR, "patterns");
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  const total = blocks.length + proBlocks.length;
  writeFileSync(join(root, "index.mdx"), `---\ntitle: "All SwiftUI patterns"\ndescription: "${blocks.length ? `Whole sections of an iOS screen: ${blocks.length} free and ${proBlocks.length} in Pro, each with its preview and source.` : `Whole sections of an iOS screen, laid out, wired and given their states: ${proBlocks.length} patterns in SwiftPieces Pro.`}"\nblocks: true\n---\n\n{/* GENERATED FILE. Edit scripts/build-registry.ts. */}\n`);
  const cats = (Object.keys(blockCategories) as BlockCategory[]).filter((c) => blocks.some((b) => b.category === c) || proBlocks.some((p) => p.category === c));
  writeFileSync(join(root, "meta.json"), JSON.stringify({ title: "Patterns", pages: ["index", `---Patterns · ${total}---`, ...cats.map((c) => blockCategories[c].slug)] }, null, 2));

  for (const cat of cats) {
    const dir = join(root, blockCategories[cat].slug);
    mkdirSync(dir, { recursive: true });
    const free = blocks.filter((b) => b.category === cat);
    const paid = proBlocks.filter((p) => p.category === cat);
    writeFileSync(join(dir, "meta.json"), JSON.stringify({ title: blockCategories[cat].title, description: blockCategories[cat].description, defaultOpen: false, pages: [...free.map((b) => b.slug), ...paid.map((p) => patternSlug(p))] }, null, 2));
    for (const block of free) {
      const sidecar = join(BLOCKS_DIR, block.category, `${block.name}.mdx`);
      const prose = readFileSync(sidecar, "utf8").trim();
      const frontmatter = { title: block.title, description: summaries[block.name], block: block.name, minIOSVersion: block.minIOSVersion, version: block.version, tags: block.tags, registryDependencies: block.registryDependencies };
      const fm = Object.entries(frontmatter).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
      const docs = extractDocs(block.files[0].content ?? "");
      const paramsTable = docs.params.length ? `## Parameters\n\n| Parameter | Description |\n| --- | --- |\n${docs.params.map((p) => `| \`${p.name}\` | ${p.text.replace(/\|/g, "\\|")} |`).join("\n")}\n` : "";
      const usage = docs.preview ? `## Usage\n\n\`\`\`swift\n${docs.preview}\n\`\`\`\n` : "";
      const file = block.files[0];
      const fileName = basename(file.target);
      // Like a piece's page: Preview and Code first (the block's own file; each piece has its source on its own page),
      // then the block's facts with the pieces it is built from, then its notes, usage and parameters.
      writeFileSync(join(dir, `${block.slug}.mdx`), `---\n${fm}\n---\n\n{/* GENERATED FILE. Edit registry/blocks/${block.category}/${block.name}.swift or ${block.name}.mdx instead. */}\n\n<Showcase name="${block.name}" kind="block">\n\n<Tabs items={["${fileName}"]}>\n<Tab value="${fileName}">\n\n\`\`\`swift title="${fileName}"\n${file.content?.trimEnd()}\n\`\`\`\n\n</Tab>\n</Tabs>\n\n</Showcase>\n\n<BlockFacts name="${block.name}" />\n\n${docs.summary}\n\n${prose}\n\n${usage}\n${paramsTable}`);
    }
    for (const p of paid) {
      const fm = Object.entries({ title: p.title, description: p.summary, proBlock: p.id }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
      writeFileSync(join(dir, `${patternSlug(p)}.mdx`), `---\n${fm}\n---\n\n{/* GENERATED FILE. Edit lib/blocks.ts (proBlocks) instead. */}\n\n<Showcase name="${p.name}" kind="block" still="/pro-blocks/${p.id}.webp" loop="/pro-blocks/${p.id}" proHref="${proBlockUrl(p.id)}" />\n\n<ProBlockFacts id="${p.id}" />\n\n${p.description}\n\nIts SwiftUI source comes with SwiftPieces Pro: [${p.title} in the Pro library](${proBlockUrl(p.id)}).\n`);
    }
  }
}

/**
 * One file per full item, so the Worker reads only the item a request asks for (env.ASSETS) instead
 * of bundling items.json: about 1.5 MB of the 8 MB compressed Worker, parsed whole (5.8 MB) by every
 * isolate that served an install. They become static assets, so wrangler.jsonc routes the folder to
 * the Worker first and middleware.ts answers it with a 404: an advent piece must stay unreadable until
 * its door opens, and only the Route Handlers check that.
 */
const ITEM_ASSETS_DIR = join(ROOT, "public/_registry-items");
function writeItemAssets(all: { name: string }[]) {
  rmSync(ITEM_ASSETS_DIR, { recursive: true, force: true });
  mkdirSync(ITEM_ASSETS_DIR, { recursive: true });
  for (const item of all) writeFileSync(join(ITEM_ASSETS_DIR, `${item.name}.json`), JSON.stringify(item));
}

/**
 * registry/__registry__/docs.json: every docs page's URL, title, description, sidebar breadcrumbs and
 * searchable text, for the search route and the sitemap. They used to import lib/source.ts, the
 * compiled MDX (about 20 MB once every piece's Swift source is highlighted), and every server entry
 * that imports it carries its own copy into the Worker: three copies broke Cloudflare's 64 MiB
 * limit. Only the docs pages import lib/source.ts now. The URLs and breadcrumbs come from fumadocs'
 * loader over the same files, and the text from its structure() with the MDX parser, so search
 * returns what createFromSource(source) did.
 */
function writeDocsIndex() {
  const files: VirtualFile[] = [];
  const bodies = new Map<string, string>();
  // Breadth first, a folder's files before its subfolders, like the glob fumadocs-mdx reads the docs
  // with: equal search scores then rank in the same order.
  const queue = [DOCS_DIR];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const abs = join(dir, entry.name), path = relative(DOCS_DIR, abs);
      if (entry.isDirectory()) queue.push(abs);
      else if (entry.name === "meta.json") files.push({ type: "meta", path, data: JSON.parse(readFileSync(abs, "utf8")) });
      else if (entry.name.endsWith(".mdx")) {
        const raw = readFileSync(abs, "utf8");
        const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
        const fm = (m ? parseYaml(m[1]) : {}) as { title?: string; description?: string };
        bodies.set(path, m ? raw.slice(m[0].length) : raw);
        files.push({ type: "page", path, data: { ...fm, title: fm.title ?? basename(entry.name, ".mdx") } });
      }
    }
  };
  while (queue.length) walk(queue.shift()!);
  const docs = loader({ baseUrl: "/docs", source: { files } });
  const tree = docs.getPageTree();
  const pages = docs.getPages().map((page) => ({
    url: page.url,
    title: page.data.title,
    description: page.data.description,
    breadcrumbs: breadcrumbs(tree, page.url),
    structuredData: structure(bodies.get(page.path) ?? "", [remarkMdx, remarkUnravel]),
  }));
  writeFileSync(join(OUT_DIR, "docs.json"), JSON.stringify(pages, null, 2));
  writeKnownPages(pages.map((p) => p.url));
}

/**
 * registry/__registry__/known-pages.json: the URLs the docs, hub, app, playground and registry routes answer, for middleware.ts (lib/known-pages.ts).
 * The changelog's pages are routes of their own beside the docs catch-all (app/docs/changelog), so they're added here:
 * without them middleware sent /docs/changelog and every update's page to the not-found page.
 */
function writeKnownPages(urls: string[]) {
  const index = JSON.parse(readFileSync(join(OUT_DIR, "index.json"), "utf8")) as { name: string; slug: string }[];
  const blockIndex = JSON.parse(readFileSync(join(OUT_DIR, "blocks.json"), "utf8")) as { name: string; slug: string }[];
  const docSlug = (u: string) => u.replace(/^\/docs\/?/, "");
  const docs = urls.map(docSlug);
  const changelogPages = [changelogPath(), ...changelog.map((e) => changelogPath(e.slug))].map(docSlug);
  const known: KnownPages = {
    docs: [...docs, ...changelogPages],
    // From the catch-all's pages only: an older /docs/<section>/<piece> URL never meant the changelog.
    docsSections: [...new Set(docs.flatMap((d) => d.split("/").slice(0, -1)))],
    registry: [...new Set(["index", ...index.flatMap((i) => [i.name, i.slug]), ...blockIndex.flatMap((b) => [b.name, b.slug])])],
    pieces: [...new Set(index.flatMap((i) => [i.name, i.slug]))],
    hubs: hubs.map((h) => h.slug),
    apps: appSlugs,
  };
  writeFileSync(join(OUT_DIR, "known-pages.json"), JSON.stringify(known));
}

/**
 * MDX's mark-and-unravel step, which its compiler runs before any remark plugin (so before fumadocs'
 * structure at build time): a paragraph holding only JSX, like a line of <Tab>s, becomes those
 * elements. Without it the index would hold text the docs search never had.
 */
type MdNode = { type: string; value?: string; children?: MdNode[] };
function remarkUnravel() {
  const walk = (parent: MdNode) => {
    const kids = parent.children ?? [];
    for (let i = 0; i < kids.length; i++) {
      const node = kids[i];
      const inner = node.children ?? [];
      const onlyJsx = node.type === "paragraph"
        && inner.some((c) => c.type === "mdxJsxTextElement" || c.type === "mdxTextExpression")
        && inner.every((c) => c.type === "mdxJsxTextElement" || c.type === "mdxTextExpression" || (c.type === "text" && !c.value?.trim()));
      if (onlyJsx) {
        const lifted = inner.filter((c) => c.type !== "text").map((c) => ({ ...c, type: c.type === "mdxJsxTextElement" ? "mdxJsxFlowElement" : "mdxFlowExpression" }));
        kids.splice(i, 1, ...lifted);
        i--;
        continue;
      }
      walk(node);
    }
  };
  return (tree: MdNode) => walk(tree);
}

/** fumadocs' own breadcrumbs for search results: the names of the folders above a page in the sidebar tree. */
function breadcrumbs(tree: Root, url: string): string[] | undefined {
  const path = findPath(tree.children, (node) => node.type === "page" && node.url === url);
  if (!path) return undefined;
  path.pop();
  return [tree.name, ...path.map((node) => node.name)].filter((name): name is string => typeof name === "string" && name.length > 0);
}

/** Frontmatter and body of each guide, in the sidebar's order, for llms.txt and llms-full.txt. */
/** Hand-written docs an assistant should read before the component catalog. */
const REFERENCE_DOCS = ["introduction", "choosing", "installation", "cli", "mcp", "liquid-glass", "sounds"] as const;

function readReferenceDocs(): { title: string; description: string; url: string; body: string }[] {
  return REFERENCE_DOCS.flatMap((slug) => {
    const file = join(DOCS_DIR, `${slug}.mdx`);
    if (!existsSync(file)) return [];
    const raw = readFileSync(file, "utf8");
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
    const fm = (m ? parseYaml(m[1]) : {}) as { title?: string; description?: string };
    return [{ title: fm.title ?? slug, description: fm.description ?? "", url: `${SITE_URL}/docs/${slug}`, body: (m ? raw.slice(m[0].length) : raw).trim() }];
  });
}

function readGuides(): { title: string; description: string; url: string; body: string }[] {
  const dir = join(DOCS_DIR, "guides");
  if (!existsSync(dir)) return [];
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as { pages: string[] };
  return meta.pages
    .filter((slug) => slug !== "index" && existsSync(join(dir, `${slug}.mdx`)))
    .map((slug) => {
      const raw = readFileSync(join(dir, `${slug}.mdx`), "utf8");
      const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
      const fm = (m ? parseYaml(m[1]) : {}) as { title?: string; description?: string };
      return { title: fm.title ?? slug, description: fm.description ?? "", url: `${SITE_URL}/docs/guides/${slug}`, body: m ? raw.slice(m[0].length).trim() : raw };
    });
}

function writeLlms(items: RegistryItem[], blocks: BlockItem[]) {
  const byCat = new Map<string, RegistryItem[]>();
  for (const i of items) byCat.set(i.category, [...(byCat.get(i.category) ?? []), i]);
  const guides = readGuides();
  const catCount = new Set(items.map((i) => i.category)).size;
  const lines = [
    "# SwiftPieces",
    "",
    `> SwiftPieces (swiftpieces.com) is a free library of ${items.length} SwiftUI components for iOS in ${catCount} categories: animated, gesture-driven interactions such as a swipeable card stack, Liquid Glass (iOS 26) menus, a floating tab bar, interactive charts, form inputs and AI chat surfaces. Each piece is one self-contained Swift file (plus a .metal file where a shader is involved) on Apple frameworks only, from iOS 17. Install by copy-paste, \`npx swiftpieces add <Name>\`, or the SwiftPieces MCP server. It works like shadcn/ui for SwiftUI: you copy the code into your app instead of adding a Swift package, and then it is yours to edit.`,
    "",
    "Key facts:",
    "",
    "- License: MIT + Commons Clause. Free for personal and commercial apps, including client work. Source-available rather than OSI open source: the pieces themselves may not be sold or redistributed.",
    `- Choosing a library (copy-paste vs a Swift package, commercial use, Liquid Glass, MCP, free vs Pro): ${SITE_URL}/docs/choosing`,
    "- No dependencies and no Swift package: the CLI copies source files into a SwiftPieces folder in the app, and they become the developer's own code.",
    "- iOS 17 baseline. Liquid Glass pieces gate glass with `#available(iOS 26, *)` and fall back to Material.",
    `- One motion language across every piece: five spring tiers with named roles, gesture releases that keep the finger's velocity, rubber-band limits and a Reduce Motion substitute for every movement (${SITE_URL}/docs/guides/swiftui-motion).`,
    "- States and accessibility are built in (Dynamic Type, Reduce Motion, Reduce Transparency), with haptics (sensoryFeedback) where an interaction calls for them.",
    `- Source: ${"https://github.com/Saivion/SwiftPieces"}`,
    "",
    "Rules for Liquid Glass: gate with `#available(iOS 26, *)` and a Material fallback; wrap multiple glass views in one `GlassEffectContainer`; apply `.glassEffect` after layout modifiers; respect `accessibilityReduceTransparency`; never use invented modifiers such as `.liquidGlassUltra`.",
    "",
    // The home page's questions, word for word, so an assistant quotes what a visitor reads.
    "## Common questions",
    "",
    ...homeFaqs(items.length, proCatalog).flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    // How-to questions people ask assistants, answered with the piece or guide that does it.
    "## How do I build...",
    "",
    `- A swipeable card stack (Tinder-style) in SwiftUI: [Swipe Deck](${SITE_URL}/docs/components/cards/swipe-deck), \`npx swiftpieces add SwipeDeck\`. Walkthrough: ${SITE_URL}/docs/guides/swiftui-cards#a-swipeable-card-stack`,
    `- A floating tab bar in SwiftUI: [Floating Dock](${SITE_URL}/docs/components/navigation/floating-dock), \`npx swiftpieces add FloatingDock\`.`,
    `- Liquid Glass with an iOS 17 fallback: gate \`.glassEffect\` with \`#available(iOS 26, *)\` and fall back to Material. Pattern: ${SITE_URL}/docs/liquid-glass#the-fallback-pattern`,
    `- An animated button with haptics: a ButtonStyle with a spring press plus \`sensoryFeedback\`. Guide: ${SITE_URL}/docs/guides/swiftui-buttons#haptics-on-press`,
    "",
    "## Docs",
    "",
    `- [Introduction](${SITE_URL}/docs/introduction)`,
    `- [Choosing a SwiftUI component library](${SITE_URL}/docs/choosing)`,
    `- [Installation](${SITE_URL}/docs/installation)`,
    `- [CLI](${SITE_URL}/docs/cli)`,
    `- [MCP and agents](${SITE_URL}/docs/mcp)`,
    `- [SwiftUI Liquid Glass guide](${SITE_URL}/docs/liquid-glass)`,
    `- [SwiftUI sounds](${SITE_URL}/docs/sounds)`,
    `- [Registry index (JSON)](${SITE_URL}/r/index.json)`,
    `- [Free MCP endpoint](${SITE_URL}/api/mcp): search_pieces, get_piece, install_piece, list_categories, get_liquid_glass_guide`,
    `- [Full text for LLMs](${SITE_URL}/llms-full.txt): every piece's notes and parameters, and every guide`,
    "",
    "## Tools",
    "",
    `- [Playground](${SITE_URL}/apps): App Store apps remixed as original SwiftUI screens to try, take apart and remix in the browser. Five are free; the rest, with 100 saves, AI remix and bigger projects, come with Pro, the Creative Suite or the $${proPlans.tool} Playground add-on.`,
    `- [Create](${SITE_URL}/create): every SwiftPieces browser tool on one page: Screenshot Studio, App Icon Studio, the Playground, Styles and app icons, with Shader Lab and Motion Lab on the way. Pro includes every creative tool; without Pro, each tool is a $${proPlans.tool} lifetime add-on, or $${proPlans.suite} for the Creative Suite (every tool, later ones too): ${PRO_URL}/pro#create.`,
    `- [Screenshot Studio](${SITE_URL}/create/screenshots): an App Store screenshot maker that runs in the browser. Drop in your screens, write a headline, pick a layout and background, preview the set as App Store search shows it, and export at the exact sizes App Store Connect asks for (iPhone 6.9, 6.5, 6.3 and 6.1-inch, iPad 13 and 11-inch) as PNGs without an alpha channel, in folders fastlane deliver reads. Nothing is uploaded. Everything is free to try; exporting comes with Pro, the $${proPlans.tool} Studio add-on or the Creative Suite, and once unlocked every size, language and shot is open.`,
    `- [App Icon Studio](${SITE_URL}/create/app-icons): a Liquid Glass app icon maker that runs in the browser. Add your logo, a letter or a symbol, pick one of twelve finished styles and a colour, and check the icon in Light, Dark, Clear and Tinted, on its own and on a Home Screen. Exports an Icon Composer .icon file for Xcode 26, an AppIcon.appiconset with Default, Dark and Tinted 1024 px PNGs without an alpha channel for earlier Xcode, and every appearance as a PNG. Nothing is uploaded. Free to try with a 1024 px PNG; the Xcode files come with Pro, the $${proPlans.tool} App Icon Studio add-on or the Creative Suite.`,
    `- [Styles](${SITE_URL}/styles): make one style for every screen (accent, light and dark, iOS fonts, corners, cards, buttons, spacing, motion) on live SwiftUI components. A style travels as a short code (SP2-…) that the Playground's Style tab and its \`?style=\` links read, and exports as Theme.swift.`,
    "",
  ];
  if (guides.length) {
    lines.push("## Guides", "");
    for (const g of guides) lines.push(`- [${g.title}](${g.url}): ${g.description}`);
    lines.push("");
  }
  lines.push(
    "## Patterns",
    "",
    blocks.length
      ? `Whole sections of an iOS screen: the fields, buttons and charts laid out, wired and given their states. A free block installs with the pieces it is built from. ${blocks.length} are free; ${proBlocks.length} come with SwiftPieces Pro. All patterns: ${SITE_URL}/patterns`
      : `Whole sections of an iOS screen: chats, composers, nav and tab bars, lists, settings, forms, sheets, sign-in and checkout, laid out, wired and given their states, themed by SwiftPieces Pro's design system. All ${proBlocks.length} come with SwiftPieces Pro and install with a Pro license. All patterns: ${SITE_URL}/patterns`,
    "",
  );
  for (const b of blocks) lines.push(`- [${b.title}](${b.docs}): ${b.description} Built from ${b.registryDependencies.join(", ")}. Install: \`npx swiftpieces add ${b.name}\`. Registry: ${SITE_URL}/r/${b.name}.json`);
  // Pattern pages are Pro's (lib/seo-flags.ts): list Pro's page, not a /docs/patterns URL that redirects there.
  for (const p of proBlocks) lines.push(`- [${p.title}](${SEO_PATTERNS_ON_PRO ? proBlockUrl(p.id) : `${SITE_URL}${blockPath(p)}`}) (Pro): ${p.summary} Inside: ${p.parts.join(", ")}. Install with a Pro license: \`npx swiftpieces add ${p.name}\`.${SEO_PATTERNS_ON_PRO ? "" : ` In SwiftPieces Pro: ${proBlockUrl(p.id)}`}`);
  lines.push("", "## Collections", "");
  for (const h of hubs) lines.push(`- [${h.h1}](${SITE_URL}${hubPath(h.slug)}): ${h.description} (${hubItems(h, items).length} pieces)`);
  lines.push(
    "",
    "## SwiftPieces Pro",
    "",
    `A separate paid library for building whole apps: ${proCountsLabel} (production-ready SwiftUI screens, flows that string them into whole journeys from first run to settings, complete Xcode projects, and agent skills that build the rest in the same design) at ${PRO_URL}/library, plus Pro remixing in the Playground at ${SITE_URL}/apps (all ${proCatalog.remixing.apps} apps, remix any app with AI, keep up to ${proCatalog.remixing.saves} remixes). One plan with lifetime access; plan and pricing: ${PRO_URL}/pro. Pro MCP endpoint: ${PRO_URL}/api/mcp (license key required): search_library, get_item, list_kit, get_kit_item, apply_design_skill, apply_recipe.`,
    "",
  );
  for (const [cat, list] of byCat) {
    lines.push(`## ${categories[cat as Category].title} (${SITE_URL}${hubPath(categories[cat as Category].slug)})`, "");
    for (const i of list) {
      lines.push(
        `- [${i.title}](${i.docs}): ${i.description} (iOS ${i.minIOSVersion}+${i.liquidGlass ? ", Liquid Glass" : ""}${i.metal ? ", Metal" : ""}). Install: \`npx swiftpieces add ${i.name}\`. Registry: ${SITE_URL}/r/${i.name}.json`,
      );
    }
    lines.push("");
  }
  mkdirSync(join(ROOT, "public"), { recursive: true });
  writeFileSync(join(ROOT, "public/llms.txt"), lines.join("\n"));
  writeLlmsFull(items, guides, blocks);
}

/**
 * llms-full.txt: the whole free library as one plain document for assistants that read a site in
 * one request. Each piece's summary, notes and parameters (not its source, which the registry
 * serves), then each guide in full.
 */
function writeLlmsFull(items: RegistryItem[], guides: ReturnType<typeof readGuides>, blocks: BlockItem[]) {
  const out = [
    "# SwiftPieces: full text",
    "",
    `> ${items.length} free SwiftUI components for iOS, one Swift file each, MIT + Commons Clause. Index: ${SITE_URL}/llms.txt. Source for any piece: ${SITE_URL}/r/<Name>.json or its docs page.`,
    "",
    "# Reference",
    "",
  ];
  for (const page of readReferenceDocs()) {
    out.push(`## ${page.title}`, "", `URL: ${page.url}`, "", page.description, "", page.body.replace(/^(#{2,5}) /gm, "#$1 "), "");
  }
  out.push("# Components", "");
  for (const item of items) {
    const docs = extractDocs(item.files[0].content ?? "");
    const sidecar = join(SWIFT_DIR, item.category, `${item.name}.mdx`);
    const prose = existsSync(sidecar) ? readFileSync(sidecar, "utf8").trim() : "";
    out.push(
      `## ${item.title} (\`${item.name}\`)`,
      "",
      `URL: ${item.docs}`,
      `Category: ${categories[item.category].title}. iOS ${item.minIOSVersion}+${item.liquidGlass ? ". Liquid Glass on iOS 26 with a Material fallback" : ""}${item.metal ? ". Metal shader" : ""}.`,
      `Files: ${[...item.files, ...item.shaders].map((f) => basename(f.target)).join(", ")}`,
      `Install: npx swiftpieces add ${item.name}`,
      "",
      item.description,
      "",
      ...(docs.summary ? [docs.summary, ""] : []),
      ...(prose ? [prose.replace(/^## /gm, "### "), ""] : []),
      ...(docs.params.length ? ["### Parameters", "", ...docs.params.map((p) => `- \`${p.name}\`: ${p.text}`), ""] : []),
    );
  }
  if (blocks.length) {
    out.push("# Blocks", "");
    for (const block of blocks) {
      const docs = extractDocs(block.files[0].content ?? "");
      const prose = readFileSync(join(BLOCKS_DIR, block.category, `${block.name}.mdx`), "utf8").trim();
      out.push(
        `## ${block.title} (\`${block.name}\`)`,
        "",
        `URL: ${block.docs}`,
        `Category: ${blockCategories[block.category].title}. iOS ${block.minIOSVersion}+. Built from ${block.registryDependencies.join(", ")}.`,
        `Install: npx swiftpieces add ${block.name} (installs the pieces it is built from too)`,
        "",
        block.description,
        "",
        ...(docs.summary ? [docs.summary, ""] : []),
        ...(prose ? [prose.replace(/^## /gm, "### "), ""] : []),
        ...(docs.params.length ? ["### Parameters", "", ...docs.params.map((p) => `- \`${p.name}\`: ${p.text}`), ""] : []),
      );
    }
  }
  if (guides.length) {
    out.push("# Guides", "");
    for (const g of guides) out.push(`## ${g.title}`, "", `URL: ${g.url}`, "", g.body.replace(/^(#{2,5}) /gm, "#$1 "), "");
  }
  writeFileSync(join(ROOT, "public/llms-full.txt"), out.join("\n"));
}

function writeSchema() {
  mkdirSync(join(ROOT, "public/schema"), { recursive: true });
  const schema = z.toJSONSchema(registryItemSchema, { target: "draft-7" });
  writeFileSync(
    join(ROOT, "public/schema/registry-item.json"),
    JSON.stringify({ $id: `${SITE_URL}/schema/registry-item.json`, title: "SwiftPieces registry item", ...schema }, null, 2),
  );
}

build();
