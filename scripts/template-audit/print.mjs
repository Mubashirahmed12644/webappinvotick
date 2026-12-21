// What a PRINTER gets: every design drawn in print media at A4, then asked, from the laid-out page, whether any
// colour that reaches the edge of the SHEET (a header band, a hero fill, a rail, a frame, a footer band) also reaches
// the edge of the PAPER — where a printer's unprintable 4–6 mm would slice it. Also writes PNGs of the print output.
//
//   node scripts/template-audit/print.mjs --out DIR [--only RE] [--count 6] [--profile full] [--bundle FILE] [--pdf]
//
// --pdf also writes the real Page.printToPDF file next to each PNG (the PNG is the print-media screenshot at A4).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";
import { makeDoc } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";
import { inlineAssets } from "./run.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const A4_W = 794, A4_H = 1123; // CSS px of an A4 sheet
const MM = A4_W / 210;          // px per mm on that sheet

/** Runs in the page, print media on: how far from each PAPER edge the nearest painted pixel of each sheet starts. */
const EDGE_PROBE = String.raw`(() => {
  const outers = [...document.querySelectorAll(".a4-page-outer")];
  return outers.map((o) => {
    const r = o.getBoundingClientRect();
    const sheet = o.querySelector(".a4-sheet");
    const s = sheet.getBoundingClientRect();
    return { page: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }, sheet: { x: s.left + scrollX, y: s.top + scrollY, w: s.width, h: s.height } };
  });
})()`;

export async function printOne(b, doc, { wantPdf = false } = {}) {
  await b.cdp("Emulation.setEmulatedMedia", { media: "screen" });
  await b.setViewport(814, 1159, 1);
  await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(inlineAssets(doc)))})`);
  await b.cdp("Emulation.setEmulatedMedia", { media: "print" });
  await b.setViewport(A4_W, A4_H, 2);
  await b.evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))`);
  const geo = await b.evaluate(EDGE_PROBE);
  const pngs = [];
  for (let i = 0; i < geo.length; i++) {
    const g = geo[i];
    const { data } = await b.cdp("Page.captureScreenshot", { format: "png", clip: { x: g.page.x, y: g.page.y, width: g.page.w, height: g.page.h, scale: 1 }, captureBeyondViewport: true });
    pngs.push(Buffer.from(data, "base64"));
  }
  let pdf = null;
  if (wantPdf) {
    const r = await b.cdp("Page.printToPDF", { paperWidth: 8.27, paperHeight: 11.69, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, printBackground: true, preferCSSPageSize: true });
    pdf = Buffer.from(r.data, "base64");
  }
  await b.cdp("Emulation.setEmulatedMedia", { media: "screen" });
  return { geo, pngs, pdf };
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  const outDir = arg("--out", join(root, "node_modules/.cache/template-print"));
  const only = arg("--only") ? new RegExp(arg("--only")) : null;
  const count = Number(arg("--count", "6"));
  const profile = arg("--profile", "full");
  const bundle = arg("--bundle");
  const wantPdf = args.includes("--pdf");
  const accent = arg("--accent");
  const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
  const b = await launch({ width: 814, height: 1159, scale: 1 });
  await b.cdp("Page.navigate", { url: pathToFileURL(bundle).href });
  for (let t = 0; t < 100 && !(await b.evaluate("typeof window.__setInvoice === 'function'")); t++) await new Promise((r) => setTimeout(r, 100));
  mkdirSync(outDir, { recursive: true });
  const rows = [];
  for (const e of RENDERABLE.filter((x) => !only || only.test(x.id))) {
    const doc = makeDoc({ templateKey: e.id, density: "normal", count, profile, extra: accent ? { color: accent } : {} });
    const { geo, pngs, pdf } = await printOne(b, doc, { wantPdf });
    pngs.forEach((buf, i) => writeFileSync(join(outDir, `${e.id}-${count}-${profile}-p${i + 1}.png`), buf));
    if (pdf) writeFileSync(join(outDir, `${e.id}-${count}-${profile}.pdf`), pdf);
    const g = geo[0];
    const insetMm = { left: (g.sheet.x - g.page.x) / MM, top: (g.sheet.y - g.page.y) / MM, right: (g.page.x + g.page.w - g.sheet.x - g.sheet.w) / MM, bottom: (g.page.y + g.page.h - g.sheet.y - g.sheet.h) / MM };
    rows.push({ id: e.id, pages: geo.length, insetMm });
    console.log(e.id.padEnd(12), geo.length + "p", "inset mm L/T/R/B", ...Object.values(insetMm).map((v) => v.toFixed(1)));
  }
  b.close();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
