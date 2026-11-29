/**
 * The December 2026 advent calendar: 25 doors, one a day, each opening at midnight Pacific
 * (08:00 UTC in December). An item belongs to a door when its `added` day falls between Dec 1 and
 * Dec 25: before that moment it is locked everywhere, so the library hides it (public/advent-boot.js,
 * before paint, no deploy needed) and every route that hands out source or a download answers 404.
 * Anything added on another day is never touched.
 *
 * Client-safe: pages, the boot script's data and the API routes all read the same rule.
 */
export const ADVENT = {
  first: "2026-12-01",
  last: "2026-12-25",
  year: 2026,
} as const;

/** Midnight Pacific in December is 08:00 UTC (PST, no daylight saving). */
const OPEN_HOUR_UTC = 8;

const isDay = (s: string | null | undefined): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** When an advent item opens (ms), or null when `added` isn't an advent day. */
export function unlockAt(added: string | null | undefined): number | null {
  if (!isDay(added) || added < ADVENT.first || added > ADVENT.last) return null;
  return Date.parse(
    `${added}T${String(OPEN_HOUR_UTC).padStart(2, "0")}:00:00Z`,
  );
}

/** Whether an item is still behind its door at `now`. */
export function isLocked(
  added: string | null | undefined,
  now = Date.now(),
): boolean {
  const at = unlockAt(added);
  return at !== null && now < at;
}

/** The door an `added` day belongs to (1 to 25), or null. */
export function doorOf(added: string | null | undefined): number | null {
  return unlockAt(added) === null ? null : Number(added!.slice(8, 10));
}

/** Today's door at `now`: 0 before Dec 1, 1 to 25 during the advent, 25 after it. */
export function adventDay(now = Date.now()): number {
  const first = unlockAt(ADVENT.first)!;
  if (now < first) return 0;
  return Math.min(25, Math.floor((now - first) / 86_400_000) + 1);
}
