import { ADVENT, doorOf, unlockAt } from "@/lib/advent";
import { getRegistryIndex } from "@/lib/registry";
import { piecePath } from "@/lib/registry-paths";

/** Each advent door's piece pages, so the boot script hides every link to one still shut. */
function lockedPaths(): Record<number, string[]> {
  const out: Record<number, string[]> = {};
  for (const item of getRegistryIndex()) {
    const door = doorOf(item.added);
    if (door) (out[door] ??= []).push(piecePath(item));
  }
  return out;
}

/** Loads public/advent-boot.js as a blocking script, so shut doors never flash (lib/advent.ts). */
export function AdventBoot() {
  return (
    <script
      src="/advent-boot.js"
      data-first={unlockAt(ADVENT.first)!}
      data-paths={JSON.stringify(lockedPaths())}
    />
  );
}
