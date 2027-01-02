// Materialize the reviewed library files from the Git index. Never copy a whole checkout
// or walk ignored files. This command does not commit, fetch, push or overwrite a directory.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { strict as assert } from "node:assert";

const root = resolve(import.meta.dirname, "..");
const [arg, folder, extra] = process.argv.slice(2);
if (!["--create", "--check"].includes(arg) || !folder || extra) {
  throw Error("Usage: node scripts/export-public.mjs (--create|--check) <directory>");
}
const target = resolve(folder);
const git = (cwd, ...args) => execFileSync("git", args, { cwd, maxBuffer: 16 * 1024 * 1024 });
function files(cwd) {
  const result = new Map();
  for (const line of git(cwd, "ls-files", "-s", "-z").toString().split("\0").filter(Boolean)) {
    const [spec, path] = line.split("\t");
    const [mode, oid, stage] = spec.split(" ");
    if (stage !== "0") throw Error("Unmerged path " + path);
    result.set(path, { mode, oid });
  }
  return result;
}

const source = files(root);
const prefix = "scripts/public-core/";
const manifest = git(root, "show", ":scripts/public-files.txt").toString().trim().split("\n");
const exported = new Map();
for (const file of manifest) {
  const entry = source.get(file);
  if (!entry || !["100644", "100755"].includes(entry.mode)) throw Error("Expected a tracked, regular file: " + file);
  const path = file.startsWith(prefix) ? file.slice(prefix.length) : file;
  const name = path === "gitignore" ? ".gitignore" : path;
  if (!/^[a-z0-9_.\/-]+$/i.test(name) || name.split("/").some(part => !part || [".", "..", ".git"].includes(part.toLowerCase()))) throw Error("Invalid path " + name);
  if (!/^(?:registry\/(swift|foundation)\/|registry\/summaries\.ts$|packages\/(cli|brand)\/|skills\/swiftpieces-tool-app-design\/|scripts\/(registry\.mjs|sync-motion\.ts|typecheck-swift\.sh)$|test\/registry\.test\.mjs$|\.github\/|\.gitignore$|\.gitattributes$|\.nvmrc$|LICENSE$|(?:README|SECURITY|CONTRIBUTING|CODE_OF_CONDUCT)\.md$|package(?:-lock)?\.json$)/.test(name)) throw Error("Non-library path " + name);
  if (exported.has(name)) throw Error("Duplicate " + name);
  exported.set(name, entry);
}
if (arg === "--create") {
  mkdirSync(target);
  for (const [name, { mode, oid }] of exported) {
    const path = join(target, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, git(root, "cat-file", "blob", oid), { flag: "wx", mode: parseInt(mode, 8) });
  }
} else {
  assert.equal(git(target, "rev-parse", "--show-toplevel").toString().trim(), target);
  assert.deepEqual(files(target), exported, "Public index differs from the approved export");
  git(target, "diff", "--exit-code", "--quiet");
  assert.equal(git(target, "ls-files", "--others", "--exclude-standard").length, 0, "Unexpected untracked files");
}
console.log(exported.size + " approved library files " + (arg === "--create" ? "exported" : "verified"));
