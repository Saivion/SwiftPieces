import type { Metadata } from "next";
import { ADVENT, isLocked } from "@/lib/advent";
import { pageMetadata } from "@/lib/seo";

/**
 * Metadata for a page whose advent door is still shut when the site is built: a title and
 * description that don't name the item, kept out of the index. The page body still opens on its
 * own at the door (DoorLock); the real title arrives when the page
 * next refreshes, within the hour (revalidate in the site layouts). Returns null when the page has no door or it is open.
 */
export function doorMetadata(door: number | null | undefined, path: string, now = Date.now()): Metadata | null {
  if (!door) return null;
  const day = `${ADVENT.year}-12-${String(door).padStart(2, "0")}`;
  if (!isLocked(day, now)) return null;
  return {
    ...pageMetadata({
      title: `Advent door ${door}`,
      description: `Door ${door} of the SwiftPieces advent calendar opens on December ${door} at midnight Pacific.`,
      path,
    }),
    robots: { index: false, follow: true },
  };
}
