import test from "node:test";
import assert from "node:assert/strict";
import { paginateText, type FlowSection } from "./paginate-text.ts";

/** `n` lines of "Lk\n", each 20 px below the last. */
function section(key: "payment" | "terms", n: number, height = 20): FlowSection<"payment" | "terms"> {
  let text = "";
  const lines = [];
  for (let i = 1; i <= n; i++) {
    lines.push({ start: text.length, top: (i - 1) * height });
    text += `L${i}${i < n ? "\n" : ""}`;
  }
  return { key, text, lines };
}
const opts = { room: 224, lineHeight: 20, headingHeight: 24, sectionGap: 16 };
const rejoin = (pages: { key: string; text: string }[][], key: string) =>
  pages.flat().filter((p) => p.key === key).map((p) => p.text).join("\n");

test("every line is on exactly one page, in order", () => {
  for (const n of [1, 9, 10, 11, 21, 95, 400]) {
    const s = section("terms", n);
    const pages = paginateText({ sections: [s], ...opts });
    assert.equal(rejoin(pages, "terms"), s.text, `n=${n}`);
    // 224 - 24 for the heading = 10 lines a page.
    assert.equal(pages.length, Math.ceil(n / 10), `n=${n}`);
  }
});

test("a second section follows the first, and its heading is never left without a line", () => {
  const pages = paginateText({ sections: [section("payment", 9), section("terms", 5)], ...opts });
  // Page 1: 24 + 180 = 204 used; 224 - 204 - 16 - 24 < 0, so the terms start page 2, heading and all.
  assert.deepEqual(pages.map((p) => p.map((x) => x.key)), [["payment"], ["terms"]]);
});

test("lines taller than the line height are counted as they were laid out", () => {
  const s = section("terms", 20, 30);
  const pages = paginateText({ sections: [s], ...opts });
  assert.equal(rejoin(pages, "terms"), s.text);
  for (const p of pages) assert.ok(p[0].text.split("\n").length <= 7);
});

test("a page with no room still takes one line rather than loop", () => {
  const pages = paginateText({ sections: [section("terms", 3)], ...opts, room: 10 });
  assert.equal(pages.length, 3);
});
