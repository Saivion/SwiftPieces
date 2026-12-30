/**
 * Knows when a page that is still open has been overtaken by a release (components/layout/new-version.tsx).
 *
 * Every build carries one number, the time of its commit, twice: in its pages (app/layout.tsx) and in
 * /version.json (scripts/release/version.mjs). Cloudflare answers /version.json from the version it would give
 * this visitor, without running the Worker, so the file says which release a reload would bring:
 *
 *   - At 10%, only the visitors who would get the new version are told of it.
 *   - After a rollback the file names an older release than the page's own, and nothing is offered.
 *
 * Same file in the Free and Pro repos: keep them in step.
 */

/** How often an open, visible tab asks. Nothing is asked while the page loads. */
export const CHECK_MS = 5 * 60_000;
/**
 * How long a new release must keep answering before it is offered. A release spends about 6 minutes at 10% and under
 * its last watch, and can still be taken back until then (scripts/release/release.mjs). A little under two checks, so
 * the second one after it was first seen offers it.
 */
export const SETTLE_MS = 9 * 60_000;
/** A commit this old is long past its release, so a visitor coming back to an old tab isn't made to wait. */
export const LONG_OUT_MS = 60 * 60_000;

/** The newer release seen last, and since when it has been the answer without a break. */
export type Seen = { release: number; since: number } | null;

/** `mine` and `answer` are commit times in seconds; 0 means the build didn't know, and nothing is ever offered. */
export function track(mine: number, seen: Seen, answer: number, now: number): Seen {
  if (!mine || !(answer > mine)) return null;
  return seen?.release === answer ? seen : { release: answer, since: now };
}

export function isSettled(seen: Seen, now: number): seen is NonNullable<Seen> {
  return seen !== null && (now - seen.since >= SETTLE_MS || now - seen.release * 1000 >= LONG_OUT_MS);
}

/** The release a reload would bring, or null when there is no telling (offline, blocked, a broken answer). */
export async function askRelease(): Promise<number | null> {
  try {
    const res = await fetch("/version.json", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const { release } = (await res.json()) as { release?: unknown };
    return res.ok && typeof release === "number" ? release : null;
  } catch {
    return null;
  }
}

const ANSWERED_KEY = "sp:update";

/**
 * The release this tab already said yes or no to. It is remembered past the reload, so a visitor whose reload
 * somehow brings the old version again isn't asked in circles.
 */
export function answeredRelease(): number {
  try {
    return Number(sessionStorage.getItem(ANSWERED_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function rememberAnswer(release: number): void {
  try {
    sessionStorage.setItem(ANSWERED_KEY, String(release));
  } catch {
    // Storage blocked: the popup's own state still remembers until the page goes.
  }
}
