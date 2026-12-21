// Review sheets from revise.mjs --shots output: `per` designs per PNG, each as S p1 | M p1 | M p2 (| L p1 with --long).
//   node scripts/template-audit/review.mjs --dir DIR --out DIR2 [--per 2] [--prefix rev] [--long] [--w 300]
import { readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const dir = arg("--dir"), out = arg("--out", dir), per = Number(arg("--per", "2")), prefix = arg("--prefix", "rev"), W = Number(arg("--w", "300"));
const long = args.includes("--long");
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const { CATALOGUE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const list = CATALOGUE.filter((e) => e.layoutId === "compose" && (!only || only.test(e.id)));
const img = (f, label) => existsSync(join(dir, f)) ? `<figure><img src="${pathToFileURL(join(dir, f)).href}" style="width:${W}px;border:1px solid #bbb;display:block"><figcaption>${label}</figcaption></figure>` : "";
const cell = (e, i) => `<div class="d"><div class="h">${i + 1}. ${e.name} <span>${e.tier} · ${e.compose.header}/${e.compose.body}/${e.compose.totals}/${e.compose.art}</span></div><div class="r">${img(`${e.id}-S-p1.jpg`, "3 lines")}${img(`${e.id}-M-p1.jpg`, "12 lines p1")}${img(`${e.id}-M-p2.jpg`, "12 lines p2")}${long ? img(`${e.id}-L-p1.jpg`, "long names p1") : ""}</div></div>`;
const c = await launch({ width: 1400, height: 1000 });
const names = [];
for (let i = 0; i * per < list.length; i++) {
  const chunk = list.slice(i * per, i * per + per);
  const html = `<html><head><meta charset="utf-8"><style>body{margin:0;background:#e9ebef;font:600 15px -apple-system,Helvetica,sans-serif;color:#222;width:${(long ? 4 : 3) * (W + 14) + 20}px}.d{padding:8px 10px}.h{font-size:19px;font-weight:800;margin-bottom:4px}.h span{font:500 12px ui-monospace,monospace;color:#555;margin-left:10px}.r{display:flex;gap:10px;align-items:flex-start}figure{margin:0}figcaption{font:500 11px sans-serif;color:#666}</style></head><body>${chunk.map((e, k) => cell(e, i * per + k)).join("")}</body></html>`;
  const f = join(out, `${prefix}${String(i + 1).padStart(2, "0")}.html`);
  writeFileSync(f, html);
  await c.cdp("Page.navigate", { url: pathToFileURL(f).href });
  await c.evaluate(`new Promise((r) => { const go = () => [...document.images].every((i) => i.complete) ? r() : setTimeout(go, 50); go(); })`);
  const h = await c.evaluate("document.body.scrollHeight");
  const w = await c.evaluate("document.body.scrollWidth");
  const { data } = await c.cdp("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: true });
  const png = join(out, `${prefix}${String(i + 1).padStart(2, "0")}.png`);
  writeFileSync(png, Buffer.from(data, "base64"));
  names.push(png);
}
c.close();
console.log(names.join("\n"));
