import { test } from "node:test";
import assert from "node:assert/strict";
import { LAST_WATCH_MS } from "../scripts/release/release.mjs";
import { CHECK_MS, isSettled, LONG_OUT_MS, SETTLE_MS, track, type Seen } from "./new-version";

const MINE = 1_800_000_000;
const NEXT = MINE + 3600;
const MINUTE = 60_000;
/** The moment everyone starts getting NEXT, a few minutes after it was built. */
const T0 = (NEXT + 600) * 1000;
const BUILT = NEXT + 300;

/** What /version.json answered, a minute apart from the release on; the release on offer after the last one, or null. */
function after(...answers: number[]): number | null {
  let seen: Seen = null;
  let now = T0;
  for (const release of answers) {
    now += CHECK_MS;
    seen = track(MINE, seen, { release, built: BUILT }, now);
  }
  return isSettled(seen, now) ? seen.release : null;
}
const times = (n: number, release: number): number[] => Array(n).fill(release);

test("a new release is offered five minutes after it was first seen, and no sooner", () => {
  assert.equal(after(...times(5, NEXT)), null);
  assert.equal(after(...times(6, NEXT)), NEXT);
});

test("the wait outlasts the time in which a release can take itself back", () => {
  // Spreading (90 seconds), the last watch, and a last round of checks with its pause.
  assert.equal(SETTLE_MS >= 1.5 * MINUTE + LAST_WATCH_MS + MINUTE, true);
});

test("a release that is taken back during its last watch is never offered, and one taken back later is withdrawn", () => {
  assert.equal(after(...times(4, NEXT), ...times(10, MINE)), null);
  assert.equal(after(...times(6, NEXT), MINE), null);
});

test("the wait starts over when the answers flip between versions", () => {
  assert.equal(after(...times(4, NEXT), MINE, ...times(5, NEXT)), null);
});

test("a page from a release that was rolled back is not offered the older one as new", () => {
  const seen = track(NEXT, null, { release: MINE, built: MINE }, T0);
  assert.equal(seen, null);
  assert.equal(isSettled(seen, T0 + SETTLE_MS * 10), false);
});

test("a second release starts its own wait", () => {
  assert.equal(after(...times(5, NEXT), NEXT + 60), null);
});

test("coming back to an old tab long after a release, the first answer is enough", () => {
  const now = BUILT * 1000 + LONG_OUT_MS;
  assert.equal(isSettled(track(MINE, null, { release: NEXT, built: BUILT }, now), now), true);
});

test("an old commit that is only being released now waits like any other", () => {
  const now = NEXT * 1000 + 24 * 60 * MINUTE;
  assert.equal(isSettled(track(MINE, null, { release: NEXT, built: now / 1000 - 300 }, now), now), false);
  assert.equal(isSettled(track(MINE, null, { release: NEXT, built: 0 }, now), now), false);
});

test("a build that doesn't know its time never offers and is never offered", () => {
  assert.equal(track(0, null, { release: NEXT, built: BUILT }, T0), null);
  assert.equal(track(MINE, null, { release: 0, built: BUILT }, T0), null);
});
