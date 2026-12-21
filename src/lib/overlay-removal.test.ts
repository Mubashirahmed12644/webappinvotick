import { test } from "node:test";
import assert from "node:assert/strict";
import { latchOnRemove, latchOnUrl, startLatch } from "./overlay-removal.ts";

// Owner, 2026-12-21: a stamp removed with the cross on the invoice, then ANOTHER stamp applied: the new one never showed.
// The renderer held "removed" in a flag that nothing ever cleared, so every later stamp was hidden until the page reloaded.

test("a stamp the person removed stays hidden while the app still sends the same picture", () => {
  let l = startLatch("data:stamp-a");
  l = latchOnRemove(l);
  assert.equal(latchOnUrl(l, "data:stamp-a").removed, true);
});

test("a DIFFERENT stamp after a removal is shown", () => {
  let l = startLatch("data:stamp-a");
  l = latchOnRemove(l);
  assert.equal(latchOnUrl(l, "data:stamp-b").removed, false);
});

test("after the app takes the stamp away, the same stamp coming back (Undo) is shown", () => {
  let l = startLatch("data:stamp-a");
  l = latchOnRemove(l);
  l = latchOnUrl(l, undefined); // the app removed it
  assert.equal(l.removed, false);
  assert.equal(latchOnUrl(l, "data:stamp-a").removed, false);
});

test("an unchanged picture keeps the very same latch object (no state churn on render)", () => {
  const l = startLatch("data:stamp-a");
  assert.equal(latchOnUrl(l, "data:stamp-a"), l);
});
