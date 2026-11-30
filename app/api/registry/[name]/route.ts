import { isLocked } from "@/lib/advent";
import {
  getBlock,
  getBlocks,
  getRegistryIndex,
  getRegistryItem,
} from "@/lib/registry";
import { loadFullBlock, loadFullRegistryItem } from "@/lib/registry-items";

// Public registry protocol. /r/[name].json rewrites here. Everything in the free registry is open
// source and unauthenticated. Answered per request (and cached for five minutes) so an advent piece
// stays out of the CLI until its door opens at midnight Pacific (lib/advent.ts), with no deploy.
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ name: string }> },
) {
  const { name } = await ctx.params;
  const clean = name.replace(/\.json$/, "");
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300, s-maxage=300",
    "Access-Control-Allow-Origin": "*",
  };

  // The index lists pieces, then blocks (`type: "registry:block"`), so `npx swiftpieces list` shows both.
  if (clean === "index")
    return new Response(
      JSON.stringify([
        ...getRegistryIndex().filter((i) => !isLocked(i.added)),
        ...getBlocks(),
      ]),
      { headers },
    );

  const found = getRegistryItem(clean);
  const entry = found && !isLocked(found.added) ? found : null;
  // A block installs like a piece; its registryDependencies bring the pieces it is built from.
  const item = entry
    ? await loadFullRegistryItem(entry.name)
    : getBlock(clean)
      ? await loadFullBlock(clean)
      : null;
  if (!item) return new Response("Not found", { status: 404 });
  return new Response(JSON.stringify(item), { headers });
}
