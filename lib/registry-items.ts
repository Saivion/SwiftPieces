// The registry's full items (with file contents), for the Route Handlers that serve sources: the
// registry route, MCP and "Open in Xcode". Each item is its own static asset,
// public/_registry-items/<name>.json (scripts/build-registry.ts), read through the ASSETS binding, so
// a request parses only the item it serves and the Worker carries none of them. Importing
// items.json put about 1.5 MB compressed into the Worker (8 MB limit) and had every isolate that
// served an install parse all 5.8 MB of it.
//
// The folder is private: wrangler.jsonc sends it to the Worker first and middleware.ts answers it
// with a 404, so an advent piece is only ever served by these handlers, after their isLocked check.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { BlockItem, RegistryItem } from "@/lib/registry-schema";
import { getBlock, getRegistryItem } from "@/lib/registry";

const ITEM_ASSETS_PATH = "/_registry-items/";

/** `next dev` and `next start` have no assets binding: read the committed items.json from disk, never through the bundle. */
async function readFromDisk(name: string): Promise<unknown> {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const items = JSON.parse(await readFile(join(process.cwd(), "registry", "__registry__", "items.json"), "utf8"));
  return items[name] ?? null;
}

function assetsBinding() {
  try {
    return getCloudflareContext().env.ASSETS;
  } catch {
    return undefined;
  }
}

/** `name` is always one the registry index knows, never the request's own text. */
async function readItem(name: string): Promise<unknown> {
  const assets = process.env.NODE_ENV === "development" ? undefined : assetsBinding();
  if (!assets) return readFromDisk(name);
  const res = await assets.fetch(new URL(`${ITEM_ASSETS_PATH}${encodeURIComponent(name)}.json`, "https://assets.local"));
  // The index lists the item, so a missing file means the build skipped scripts/build-registry.ts.
  if (!res.ok) throw new Error(`Registry item ${name}: ASSETS answered ${res.status}`);
  return res.json();
}

export async function loadFullRegistryItem(name: string): Promise<RegistryItem | null> {
  const entry = getRegistryItem(name);
  return entry ? ((await readItem(entry.name)) as RegistryItem | null) : null;
}

/** A free block with its source. Blocks sit in the same folder as the pieces, by name. */
export async function loadFullBlock(name: string): Promise<BlockItem | null> {
  const entry = getBlock(name);
  return entry ? ((await readItem(entry.name)) as BlockItem | null) : null;
}
