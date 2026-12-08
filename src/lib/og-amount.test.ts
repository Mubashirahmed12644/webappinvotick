// The share card writes the page's sign, except where its font has no glyph, and always two decimals.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CURRENCY_SIGNS } from "./currency-table.generated.ts";
import { ogAmount } from "./og-amount.ts";

/** The characters a TrueType font maps (cmap formats 4 and 12). */
function glyphs(path: string): Set<number> {
  const b = readFileSync(path);
  let cmap = 0;
  for (let i = 0; i < b.readUInt16BE(4); i++) {
    if (b.toString("latin1", 12 + i * 16, 16 + i * 16) === "cmap") cmap = b.readUInt32BE(20 + i * 16);
  }
  const set = new Set<number>();
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) {
    const sub = cmap + b.readUInt32BE(cmap + 8 + i * 8);
    if (b.readUInt16BE(sub) === 4) {
      const segments = b.readUInt16BE(sub + 6) / 2;
      for (let s = 0; s < segments; s++) {
        const end = b.readUInt16BE(sub + 14 + s * 2);
        for (let c = b.readUInt16BE(sub + 16 + segments * 2 + s * 2); c <= end && c !== 0xffff; c++) set.add(c);
      }
    } else if (b.readUInt16BE(sub) === 12) {
      for (let k = 0; k < b.readUInt32BE(sub + 12); k++) {
        const end = b.readUInt32BE(sub + 20 + k * 12);
        for (let c = b.readUInt32BE(sub + 16 + k * 12); c <= end; c++) set.add(c);
      }
    }
  }
  return set;
}

test("every currency of the table is drawable on the card, given as a code or as the app's sign", () => {
  const font = glyphs(fileURLToPath(new URL("../../node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf", import.meta.url)));
  for (const [code, sign] of Object.entries(CURRENCY_SIGNS)) {
    for (const given of [code, sign]) {
      const shown = ogAmount(1234.5, given);
      const boxes = [...shown].filter((c) => !font.has(c.codePointAt(0)!));
      assert.deepEqual(boxes, [], `${code} given as ${given}: ${shown}`);
    }
  }
});

test("the card's amount", () => {
  assert.equal(ogAmount(1234.5, "Rs"), "Rs1,234.50");
  assert.equal(ogAmount(1234.5, "PKR"), "Rs1,234.50");
  assert.equal(ogAmount(1234.5, "₹"), "₹1,234.50");
  assert.equal(ogAmount(1234.5, "AED"), "AED 1,234.50");
  assert.equal(ogAmount(1234.5, "د.إ"), "AED 1,234.50");
  assert.equal(ogAmount(1234.5, "IRR"), "IRR 1,234.50");
  assert.equal(ogAmount(1234.5, "﷼"), "1,234.50");
  assert.equal(ogAmount(1234.5, ""), "1,234.50");
  assert.equal(ogAmount(1234.5, null), "1,234.50");
});
