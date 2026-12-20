// The review sheets for the advanced set: PNGs the owner can open directly, 6 designs per sheet in a 3x2 grid,
// ~1800 px wide. Each design: page 1 at normal density (5 lines, logo, tax, payment) and, where the invoice runs
// on, its second page (a 22-line invoice), with the name, Free/Premium and its structure under it.
//   node scripts/template-audit/adv-gallery.mjs --out DIR [--only RE] [--prefix adv] [--accent #RRGGBB] [--bundle FILE]
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { buildBundle, openRenderer } from "./run.mjs";
import { shoot } from "./shots.mjs";
import { launch } from "./cdp.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = arg("--out");
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const prefix = arg("--prefix", "adv");
const accent = arg("--accent", null);
const rtlSheet = args.includes("--rtl");
if (!out) throw new Error("--out DIR");

const { CATALOGUE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const list = CATALOGUE.filter((e) => e.layoutId === "compose" && (!only || only.test(e.id)));
const bundle = arg("--bundle") ?? (await buildBundle());
const b = await openRenderer(bundle);
const tmp = join(out, "_img");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const extra = { taxBreakdown: null, terms: "Payment is due within 30 days of the invoice date.\nLate payments carry a charge of 1.5% per month." };
const tokens = accent ? { templateTokens: { accent } } : {};
const cards = [];
for (const e of list) {
  const p1 = await shoot(b, makeDoc({ templateKey: e.id, density: "normal", count: 5, profile: rtlSheet ? "rtl" : "full", extra: { ...extra, ...tokens } }), { scale: 1, quality: 88, pages: [0] });
  const f1 = `${e.id}-1.jpg`;
  writeFileSync(join(tmp, f1), p1.shots[0].buf);
  const p2 = await shoot(b, makeDoc({ templateKey: e.id, density: "normal", count: 22, profile: rtlSheet ? "rtl" : "full", extra: { ...extra, ...tokens } }), { scale: 1, quality: 88, pages: [1] });
  let f2 = null;
  if (p2.pageCount >= 2 && p2.shots[0]) { f2 = `${e.id}-2.jpg`; writeFileSync(join(tmp, f2), p2.shots[0].buf); }
  cards.push({ e, f1, f2, fails: p1.result.fails.length + p2.result.fails.length });
  console.error(e.id, p2.pageCount, "pages", p1.result.fails.length + p2.result.fails.length ? "FAILS" : "");
}
b.close();

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cell = ({ e, f1, f2 }) => `<div class="cell">
  <div class="pages"><img class="p1" src="${pathToFileURL(join(tmp, f1)).href}">${f2 ? `<img class="p2" src="${pathToFileURL(join(tmp, f2)).href}">` : `<div class="p2 none">one page</div>`}</div>
  <div class="cap"><span class="n">${esc(e.name)}</span><span class="t ${e.tier}">${e.tier === "free" ? "Free" : "Premium"}</span></div>
  <div class="s">${esc(e.compose.header)} · ${esc(e.compose.body)} · ${esc(e.compose.totals)} · ${esc(e.compose.art)}</div>
</div>`;
const c = await launch({ width: 1800, height: 1400 });
const sheets = Math.ceil(cards.length / 6);
const names = [];
for (let i = 0; i < sheets; i++) {
  const chunk = cards.slice(i * 6, i * 6 + 6);
  const html = `<html><head><meta charset="utf-8"><style>
body{margin:0;width:1800px;background:#eceef2;font:600 17px/1.3 -apple-system,Helvetica,Arial,sans-serif;color:#1b1d22}
h1{margin:0;padding:18px 26px 4px;font-size:22px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:26px;padding:14px 26px 26px}
.cell{background:#fff;border-radius:10px;padding:14px 14px 12px;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.pages{display:flex;gap:10px;align-items:flex-start}
.p1{width:330px;height:auto;border:1px solid #cfd3da;display:block}
.p2{width:176px;height:auto;border:1px solid #cfd3da;display:block}.none{width:176px;color:#999;font-size:13px;padding-top:6px;border:none}
.cap{display:flex;justify-content:space-between;align-items:center;margin-top:10px}
.n{font-size:20px;font-weight:800}.t{font-size:14px;padding:3px 12px;border-radius:12px;border:1px solid #bbb}.t.free{background:#c9f2d9;border-color:#8fd5ab}.t.premium{background:#ffe7a8;border-color:#e3b94d}
.s{font:500 13px/1.3 ui-monospace,Menlo,monospace;color:#555;margin-top:3px}
</style></head><body><h1>Invotick advanced templates — sheet ${i + 1} of ${sheets}${accent ? ` (accent ${accent})` : ""}</h1><div class="grid">${chunk.map(cell).join("")}</div></body></html>`;
  const file = join(out, `${prefix}${String(i + 1).padStart(2, "0")}.html`);
  writeFileSync(file, html);
  await c.cdp("Page.navigate", { url: pathToFileURL(file).href });
  await c.evaluate(`new Promise((r) => { const go = () => [...document.images].every((i) => i.complete) ? r() : setTimeout(go, 50); go(); })`);
  const h = await c.evaluate("document.body.scrollHeight");
  const { data } = await c.cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1800, height: h, scale: 1 }, captureBeyondViewport: true });
  const png = join(out, `${prefix}${String(i + 1).padStart(2, "0")}.png`);
  writeFileSync(png, Buffer.from(data, "base64"));
  names.push(png);
}
c.close();
console.log(names.join("\n"));
console.log("sheet fails:", cards.filter((x) => x.fails).map((x) => x.e.id).join(",") || "none");
