/**
 * Knows when a page that is still open has been overtaken by a release (components/layout/new-version.tsx).
 *
 * Every build carries one number, the time of its commit, twice: in its pages (app/layout.tsx) and in
 * /version.json (scripts/release/version.mjs), which also says when it was built. Cloudflare answers /version.json from the version it would give
 * this visitor, without running the Worker, so the file says which release a reload would bring:
 *
 *   - A release still being tested at 0% isn't in the file, because no visitor would get it.
 *   - After a rollback the file names an older release than the page's own, and nothing is offered.
 *
 * Same file in the Free and Pro repos: keep them in step.
 */

/** How often an open, visible tab asks. Nothing is asked while the page loads. */
export const CHECK_MS = 60_000;
/**
 * How long a new release must keep answering before it is offered. Once everyone gets a release, it can still be taken
 * back by itself while it spreads (up to a minute and a half) and during its last watch (scripts/release/release.mjs).
 */
export const SETTLE_MS = 5 * 60_000;
/**
 * A build this old is past its release: Cloudflare stops a build, the release included, after 20 minutes. So a visitor
 * coming back to an old tab isn't made to wait. The commit's age can't say this, because a retried build has an old one.
 */
export const LONG_OUT_MS = 20 * 60_000;

/** What /version.json says: the commit's time and the build's, in seconds. `built` is 0 when it isn't known. */
export type Version = { release: number; built: number };

/** The newer release seen last, and since when it has been the answer without a break. */
export type Seen = (Version & { since: number }) | null;

/** `mine` is this page's own release. 0 means the build didn't know its time, and nothing is ever offered. */
export function track(mine: number, seen: Seen, answer: Version, now: number): Seen {
  if (!mine || !(answer.release > mine)) return null;
  return { ...answer, since: seen?.release === answer.release ? seen.since : now };
}

export function isSettled(seen: Seen, now: number): seen is NonNullable<Seen> {
  return seen !== null && (now - seen.since >= SETTLE_MS || (seen.built > 0 && now - seen.built * 1000 >= LONG_OUT_MS));
}

/** The release a reload would bring, or null when there is no telling (offline, blocked, a broken answer). */
export async function askRelease(): Promise<Version | null> {
  try {
    const res = await fetch("/version.json", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const { release, built } = (await res.json()) as Partial<Record<keyof Version, unknown>>;
    return res.ok && typeof release === "number" ? { release, built: typeof built === "number" ? built : 0 } : null;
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
