import assert from "node:assert/strict";
import { test } from "node:test";
import { isPremiumStamp, withheldStamp } from "./stamp-premium.ts";

test("only a known design that is not free is Premium", () => {
  assert.equal(isPremiumStamp("design:roundThin"), true);
  assert.equal(isPremiumStamp("design:boldFullyPaid"), true);
  for (const free of ["paid", "boldApprovedRing", "boldOctagon", "boldOutline"]) {
    assert.equal(isPremiumStamp(`design:${free}`), false, free);
  }
  assert.equal(isPremiumStamp(null), false);
  assert.equal(isPremiumStamp("roundThin"), false);
  assert.equal(isPremiumStamp("design:from_a_newer_app"), false);
});

test("it is left off a free account only", () => {
  assert.equal(withheldStamp("design:roundThin", false), true);
  assert.equal(withheldStamp("design:roundThin", true), false);
  assert.equal(withheldStamp("design:roundThin", null), false);
  assert.equal(withheldStamp("design:paid", false), false);
});
