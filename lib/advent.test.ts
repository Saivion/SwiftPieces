import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { adventDay, doorOf, isLocked, unlockAt } from "./advent";

const at = (iso: string) => Date.parse(iso);

describe("advent", () => {
  it("opens each door at midnight Pacific", () => {
    assert.equal(unlockAt("2026-12-01"), at("2026-12-01T08:00:00Z"));
    assert.equal(isLocked("2026-12-01", at("2026-12-01T07:59:59Z")), true);
    assert.equal(isLocked("2026-12-01", at("2026-12-01T08:00:00Z")), false);
    assert.equal(isLocked("2026-12-25", at("2026-12-24T23:00:00Z")), true);
  });
  it("leaves anything added outside Dec 1 to 25 alone", () => {
    for (const d of [
      "2026-11-30",
      "2026-12-26",
      "2025-12-05",
      undefined,
      null,
      "soon",
    ]) {
      assert.equal(unlockAt(d as string), null);
      assert.equal(isLocked(d as string, at("2026-11-29T00:00:00Z")), false);
    }
  });
  it("numbers doors and days", () => {
    assert.equal(doorOf("2026-12-13"), 13);
    assert.equal(doorOf("2026-11-13"), null);
    assert.equal(adventDay(at("2026-11-30T12:00:00Z")), 0);
    assert.equal(adventDay(at("2026-12-01T08:00:00Z")), 1);
    assert.equal(adventDay(at("2026-12-13T07:59:00Z")), 12);
    assert.equal(adventDay(at("2027-01-02T00:00:00Z")), 25);
  });
});
