// A document written in Urdu (decision 0245) writes the SAME figures as the English one (`Rs1,234.50`, Western
// digits), dates day first (`29/09/2026`), and carries a hand-written label set that never transliterates an English
// abbreviation: "Qty" is تعداد, never "QTY" or "کیو ٹی وائی".
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDate, formatFixed2, formatMoney, formatPercent } from "./format.ts";
import { LABELS, ESTIMATE_LABELS } from "./invoice-labels.ts";
import { UR_ESTIMATE_LABELS, UR_LABELS } from "./invoice-labels-ur.ts";
import { ESTIMATE_LABEL_TRANSLATIONS, LABEL_TRANSLATIONS } from "./invoice-labels-i18n.ts";

test("an Urdu figure is the English figure", () => {
  for (const v of [0, 0.01, 1, 99.99, 1234.5, 1234567.89, -5, -1234.5]) {
    for (const cur of ["PKR", "Rs", "USD", "AED", "SAR", "GBP"]) {
      assert.equal(formatMoney(v, cur, "ur"), formatMoney(v, cur, "en"), `ur ${cur} ${v}`);
    }
    assert.equal(formatFixed2(v, "ur"), formatFixed2(v, "en"));
    assert.equal(formatPercent(v, "ur"), formatPercent(v, "en"));
  }
});

test("an Urdu date is day first, all digits", () => {
  assert.equal(formatDate("2026-09-29", "ur"), "29/09/2026");
  assert.equal(formatDate("2026-02-01", "ur"), "01/02/2026");
  assert.equal(formatDate("05/09/2026", "ur"), "05/09/2026"); // day-first, as the app writes it
  assert.equal(formatDate(null, "ur"), "—");
});

test("the Urdu set has every label, in Urdu letters, and the estimate's own words", () => {
  const words = UR_LABELS as Record<string, string>;
  for (const k of Object.keys(LABELS)) {
    if (k === "totalWithTax") continue;
    assert.ok(typeof words[k] === "string" && words[k].trim().length > 0, `ur.${k}`);
    // No Latin letters except our name: no "QTY", no "S#", no "P.O".
    assert.ok(!/[A-Za-z#]/.test(words[k].replaceAll("Invotick", "")), `ur.${k} = "${words[k]}" carries Latin text`);
  }
  for (const k of Object.keys(ESTIMATE_LABELS) as (keyof typeof ESTIMATE_LABELS)[]) {
    if (ESTIMATE_LABELS[k] === LABELS[k]) continue;
    assert.ok(UR_ESTIMATE_LABELS[k]?.trim(), `ur estimate.${k}`);
  }
  for (const k of ["footerGenerated", "footerScan"] as const) assert.ok(UR_LABELS[k].includes("Invotick"), `ur.${k} names Invotick`);
  assert.ok(UR_ESTIMATE_LABELS.footerGenerated!.includes("Invotick"));
  assert.equal(UR_LABELS.colQty, "تعداد");
  assert.equal(UR_ESTIMATE_LABELS.invoice, "کوٹیشن");
  assert.deepEqual(LABEL_TRANSLATIONS.ur, { ...UR_LABELS }, "the generated table's ur row IS the curated set");
  assert.deepEqual(ESTIMATE_LABEL_TRANSLATIONS.ur, { ...UR_ESTIMATE_LABELS });
});
