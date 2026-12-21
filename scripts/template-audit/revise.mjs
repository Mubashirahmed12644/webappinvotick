// The revision harness: for every advanced template, render
//   S  = 3 lines, a typical business (short name, logo), stamp + signature + terms + notes + payment + tax
//   M  = 12 lines, same business (spills to page 2)
//   L  = 12 lines, the audit's long-name "full" profile
// and measure, in sheet px (794 x 1123): the header block's height, text covered by the stamp / signature, whether
// the totals stayed on the page the table ended on, and how much of the first page is left empty.
//   node scripts/template-audit/revise.mjs --out DIR [--only RE] [--bundle FILE] [--shots] [--json FILE]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc, LOGO } from "./fixtures.mjs";
import { buildBundle, openRenderer } from "./run.mjs";
import { shoot } from "./shots.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = arg("--out");
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const shots = args.includes("--shots");
if (!out) throw new Error("--out DIR");
mkdirSync(out, { recursive: true });

const { CATALOGUE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const list = CATALOGUE.filter((e) => e.layoutId === "compose" && (!only || only.test(e.id)));
const bundle = arg("--bundle") ?? (await buildBundle());
const b = await openRenderer(bundle);

const TYPICAL = {
  business: { name: "Giftat Engineering", addressLine1: "Plot 14-B, Industrial Estate", city: "Lahore", country: "Pakistan", phone: "+92 42 3587 1100", emailAddress: "accounts@giftat.pk", taxId: "NTN 4528193-7", logo: LOGO },
  client: { id: "c2", name: "Muhammad Abdullah", companyName: "Niazi Textile Mills", addressLine1: "34-C Canal Road", city: "Faisalabad", country: "Pakistan", phone: "+92 41 8765432", emailAddress: "procurement@niazitextile.com" },
  terms: "1. Payment is due within 30 days of the invoice date.\n2. Late payments carry a charge of 1.5% per month.\n3. Goods remain the property of the seller until paid in full.",
  notes: "Work carried out at the client's Gulberg site. Please keep this invoice for the warranty.",
};

const MEASURE = String.raw`(() => {
  const sheets = [...document.querySelectorAll(".a4-stack .a4-sheet")];
  return sheets.map((sheet, p) => {
    const sr = sheet.getBoundingClientRect(), k = sr.width / 794;
    const R = (r) => ({ l: (r.left - sr.left) / k, r: (r.right - sr.left) / k, t: (r.top - sr.top) / k, b: (r.bottom - sr.top) / k });
    const hdr = sheet.querySelector("[data-header]");
    const header = hdr ? R(hdr.getBoundingClientRect()) : null;
    const texts = [];
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const n = walker.currentNode; if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (el.closest("[data-layer], [aria-hidden='true'], svg, button")) continue;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width > 0.5 && r.height > 0.5) texts.push({ ...R(r), s: n.textContent.trim().slice(0, 28) });
    }
    const hit = (box) => {
      const out = [];
      for (const t of texts) {
        const dx = Math.min(t.r, box.r) - Math.max(t.l, box.l), dy = Math.min(t.b, box.b) - Math.max(t.t, box.t);
        if (dx > 2 && dy > 2) out.push(t.s);
      }
      return out;
    };
    const mark = (alt) => { const i = [...sheet.querySelectorAll("img")].find((x) => x.alt === alt); return i ? R(i.parentElement && i.parentElement.getBoundingClientRect().width > 0 ? i.getBoundingClientRect() : i.getBoundingClientRect()) : null; };
    const stamp = mark("Stamp"), sig = mark("Signature");
    const totals = sheet.querySelector("[data-totals]");
    const rows = sheet.querySelectorAll("tbody tr").length;
    const bottoms = texts.filter((t) => t.t < 1070).map((t) => t.b);
    return { page: p + 1, header, rows, hasTotals: !!totals, stamp, sig,
      stampHits: stamp ? hit(stamp) : [], sigHits: sig ? hit(sig) : [], contentBottom: bottoms.length ? Math.max(...bottoms) : 0 };
  });
})()`;

const SCEN = [
  ["S", { count: 3, profile: "full", extra: TYPICAL }],
  ["M", { count: 12, profile: "full", extra: TYPICAL }],
  ["L", { count: 12, profile: "full", extra: {} }],
];
const res = {};
for (const e of list) {
  res[e.id] = {};
  for (const [tag, sc] of SCEN) {
    const doc = makeDoc({ templateKey: e.id, density: "normal", ...sc, extra: { ...sc.extra } });
    const r = await shoot(b, doc, { scale: 1, quality: 90 });
    const m = await b.evaluate(MEASURE);
    res[e.id][tag] = { pages: r.pageCount, fails: r.result.fails.map((f) => f.type + ":" + f.detail).slice(0, 4), sheets: m };
    if (shots) for (const s of r.shots) writeFileSync(join(out, `${e.id}-${tag}-p${s.page}.jpg`), s.buf);
  }
  const S = res[e.id].S.sheets[0];
  console.error(e.id.padEnd(12), "hdr", Math.round(S.header?.b ?? 0), `(${Math.round(((S.header?.b ?? 0) / 1123) * 100)}%)`, "S pages", res[e.id].S.pages, "M pages", res[e.id].M.pages, "stampHits", S.stampHits.length, "sigHits", S.sigHits.length);
}
b.close();
writeFileSync(arg("--json", join(out, "measure.json")), JSON.stringify(res, null, 1));
