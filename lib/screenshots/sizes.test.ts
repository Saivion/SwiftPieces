// Screenshot Studio's export sizes against App Store Connect's screenshot specifications and the
// size table fastlane deliver uses to tell devices apart (checked 2026-12). Every size must be one
// Apple accepts, and no two may land in the same slot, or a set would upload twice to one device.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SIZES, turned } from "./model";

/** fastlane deliver's slots (app_screenshot.rb), portrait sizes only; landscape is each one turned. */
const SLOTS: Record<string, Array<[number, number]>> = {
  "6.9″ (APP_IPHONE_67)": [[1260, 2736], [1290, 2796], [1320, 2868]],
  "6.5″ (APP_IPHONE_65)": [[1242, 2688], [1284, 2778]],
  "6.3″ (APP_IPHONE_61)": [[1179, 2556], [1206, 2622]],
  "6.1″ (APP_IPHONE_58)": [[1170, 2532], [1125, 2436], [1080, 2340]],
  "13″ (APP_IPAD_PRO_3GEN_129)": [[2064, 2752], [2048, 2732]],
  "11″ (APP_IPAD_PRO_3GEN_11)": [[1488, 2266], [1668, 2420], [1668, 2388], [1640, 2360]],
};
const slotOf = (w: number, h: number) => Object.keys(SLOTS).find((k) => SLOTS[k].some(([a, b]) => (a === w && b === h) || (a === h && b === w)));

test("every export size is one App Store Connect accepts, either way round", () => {
  for (const s of SIZES) {
    assert.ok(slotOf(s.w, s.h), `${s.label} ${s.w}×${s.h}`);
    const l = turned(s, "landscape");
    assert.equal(slotOf(l.w, l.h), slotOf(s.w, s.h));
    assert.ok(l.w > l.h);
  }
});

test("no two sizes share a slot", () => {
  const slots = SIZES.map((s) => slotOf(s.w, s.h));
  assert.equal(new Set(slots).size, slots.length);
});

test("the required sets are 6.9″ iPhone and 13″ iPad", () => {
  assert.deepEqual(SIZES.filter((s) => s.required).map((s) => [s.w, s.h]), [[1320, 2868], [2064, 2752]]);
});
