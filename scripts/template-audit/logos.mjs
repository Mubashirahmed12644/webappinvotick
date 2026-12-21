// What shape does each design draw the logo in? One line per design: the generated logo (the app's own initials mark) and an
// uploaded picture, as the laid-out page has them — circle, square tile or unclipped box — and the logo's box in sheet px.
//   node scripts/template-audit/logos.mjs --bundle FILE [--json OUT] [--legacy]   (--legacy: the ten legacy looks instead of the 50)
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";
import { inlineAssets, openRenderer } from "./run.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);

const PROBE = String.raw`(() => {
  const s = document.querySelector(".a4-stack .a4-sheet");
  const g = s.querySelector("[data-generated-logo]");
  if (g) {
    const kids = [...g.children];
    const r = g.getBoundingClientRect();
    const tile = kids[0];
    return { kind: "generated", shape: tile && tile.tagName.toLowerCase() === "circle" ? "circle" : tile && tile.tagName.toLowerCase() === "rect" ? "square tile" : "?", w: Math.round(r.width), h: Math.round(r.height) };
  }
  const plate = s.querySelector("[data-logo-plate]");
  const im = s.querySelector("img[data-logo]");
  if (plate) { const r = plate.getBoundingClientRect(); return { kind: "uploaded", shape: getComputedStyle(plate).borderRadius.includes("50%") ? "circle" : "box", w: Math.round(r.width), h: Math.round(r.height) }; }
  if (im) { const r = im.getBoundingClientRect(); return { kind: "uploaded", shape: "unclipped box", w: Math.round(r.width), h: Math.round(r.height) }; }
  return { kind: "none", shape: "-", w: 0, h: 0 };
})()`;

const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const b = await openRenderer(arg("--bundle"));
const out = [];
for (const e of RENDERABLE.filter((x) => (args.includes("--legacy") ? x.layoutId === "legacy" : x.layoutId !== "legacy"))) {
  const row = { id: e.id, header: e.compose?.header ?? e.layoutId };
  for (const [label, profile] of [["generated", "stress"], ["uploaded", "full"]]) {
    await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(inlineAssets(makeDoc({ templateKey: e.id, density: "normal", count: 6, profile }))))})`);
    row[label] = await b.evaluate(PROBE);
  }
  out.push(row);
  console.log(e.id.padEnd(12), String(row.header).padEnd(10), "generated:", `${row.generated.shape} ${row.generated.w}x${row.generated.h}`.padEnd(22), "uploaded:", `${row.uploaded.shape} ${row.uploaded.w}x${row.uploaded.h}`);
}
b.close();
if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify(out, null, 1));
