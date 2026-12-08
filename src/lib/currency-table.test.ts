// The web's sign table is the app's (Currency.kt). This fails when the two have drifted: run
// `node scripts/gen-currency-table.mjs`, then rebuild the offline bundle too (AGENTS.md invariant 1).
// It reads the app repo beside this one, and fails — never skips — when it cannot.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCurrencyKt, readAppCurrencySource, renderTable, TABLE_PATH } from "../../scripts/gen-currency-table.mjs";

test("the generated table is exactly what the app's Currency.kt says", () => {
  const rows = parseCurrencyKt(readAppCurrencySource());
  assert.ok(rows.length > 100, `only ${rows.length} currencies were read from Currency.kt`);
  assert.equal(readFileSync(TABLE_PATH, "utf8"), renderTable(rows));
});
