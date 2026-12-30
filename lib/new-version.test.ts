import { test } from "node:test";
import assert from "node:assert/strict";
import { isSettled, LONG_OUT_MS, SETTLE_MS, track, type Seen } from "./new-version";

const MINE = 1_800_000_000;
const NEXT = MINE + 3600;
/** Just after NEXT was committed, so only the settling time counts. */
const T0 = NEXT * 1000 + 60_000;

/** Each answer /version.json gave, five minutes apart; the release on offer after the last one, or null. */
function after(...answers: number[]): number | null {
  let seen: Seen = null;
  let now = T0;
  for (const answer of answers) {
    now += 5 * 60_000;
    seen = track(MINE, seen, answer, now);
  }
  return isSettled(seen, now) ? seen.release : null;
}

test("a new release is offered once it has stayed out for the settling time", () => {
  assert.equal(after(MINE, NEXT), null);
  assert.equal(after(MINE, NEXT, NEXT), null);
  assert.equal(after(MINE, NEXT, NEXT, NEXT), NEXT);
});

test("a release taken back at 10% is never offered, and one taken back later is withdrawn", () => {
  assert.equal(after(MINE, NEXT, MINE, MINE, MINE), null);
  assert.equal(after(NEXT, NEXT, NEXT, MINE), null);
});

test("the wait starts over when the answers flip between versions", () => {
  assert.equal(after(NEXT, NEXT, MINE, NEXT), null);
});

test("a page from a release that was rolled back is not offered the older one as new", () => {
  const seen = track(NEXT, null, MINE, T0);
  assert.equal(seen, null);
  assert.equal(isSettled(seen, T0 + SETTLE_MS * 10), false);
});

test("a second release starts its own wait", () => {
  assert.equal(after(NEXT, NEXT, NEXT, NEXT + 60), null);
});

test("coming back to an old tab long after a release, the first answer is enough", () => {
  const now = NEXT * 1000 + LONG_OUT_MS;
  assert.equal(isSettled(track(MINE, null, NEXT, now), now), true);
});

test("a build that doesn't know its time never offers and is never offered", () => {
  assert.equal(track(0, null, NEXT, T0), null);
  assert.equal(track(MINE, null, 0, T0), null);
});
