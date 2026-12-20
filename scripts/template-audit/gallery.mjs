// The review gallery: every catalogue template rendered by the offline bundle — normal density on one page,
// then compact, large, and the first and last page of a long (25-line) invoice — plus right-to-left samples.
//   node scripts/template-audit/gallery.mjs --out DIR [--bundle FILE]
// Writes DIR/index.html and DIR/img/*.jpg (a static page; open it directly or publish the folder).
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { buildBundle, openRenderer } from "./run.mjs";
import { shoot } from "./shots.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const outDir = arg("--out", join(root, "node_modules/.cache/template-gallery"));
const RTL = ["noor", "bilingual-duo", "harbour", "maison", "slate-rail", "amount-first"];

const { CATALOGUE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const bundle = arg("--bundle") ?? (await buildBundle());
const b = await openRenderer(bundle);
mkdirSync(join(outDir, "img"), { recursive: true });

const cards = [];
for (const e of CATALOGUE) {
  if (e.reserved) { cards.push({ e, shots: null }); continue; }
  const one = async (name, doc, opts) => {
    const r = await shoot(b, doc, opts);
    const files = r.shots.map((s) => { const f = `img/${e.id}-${name}-p${s.page}.jpg`; writeFileSync(join(outDir, f), s.buf); return f; });
    return { files, pages: r.pageCount };
  };
  const legacy = e.layoutId === "legacy";
  const main = await one("normal", makeDoc({ templateKey: e.id, density: "normal", count: 5, profile: "full", extra: { taxBreakdown: null, terms: "Payment is due within 30 days of the invoice date." } }), { scale: 0.62, quality: 80, pages: [0] });
  const row = [];
  if (!legacy) {
    row.push({ label: "Compact", ...(await one("compact", makeDoc({ templateKey: e.id, density: "compact", count: 8, profile: "plain" }), { scale: 0.34, quality: 76, pages: [0] })) });
    row.push({ label: "Large", ...(await one("large", makeDoc({ templateKey: e.id, density: "large", count: 4, profile: "plain" }), { scale: 0.34, quality: 76, pages: [0] })) });
  }
  const multi = await one("multi", makeDoc({ templateKey: e.id, density: "normal", count: 25, profile: "full" }), { scale: 0.34, quality: 76, pages: [0, -1] });
  row.push({ label: `25 lines, page 1 of ${multi.pages}`, files: [multi.files[0]] });
  row.push({ label: `Page ${multi.pages} of ${multi.pages}`, files: [multi.files[multi.files.length - 1]] });
  if (RTL.includes(e.id)) row.push({ label: "Arabic, right to left", ...(await one("rtl", makeDoc({ templateKey: e.id, density: "normal", count: 6, profile: "rtl" }), { scale: 0.34, quality: 76, pages: [0] })) });
  cards.push({ e, main: main.files[0], row });
  console.error(e.id);
}
b.close();

// One picture per template (the page large, its variants beside it), so a published gallery is ~60 files, not ~270.
if (args.includes("--composite")) {
  const { launch } = await import("./cdp.mjs");
  const c = await launch({ width: 1000, height: 900 });
  for (const card of cards) {
    if (!card.main) continue;
    const small = card.row.map((r) => `<figure><img src="${pathToFileURL(join(outDir, r.files[0])).href}"><figcaption>${r.label}</figcaption></figure>`).join("");
    const page = `<html><body style="margin:0;width:1000px;background:#fff;font:600 15px system-ui,sans-serif;color:#333">
<div style="display:flex;gap:16px;padding:12px;align-items:flex-start">
<img src="${pathToFileURL(join(outDir, card.main)).href}" style="width:560px;border:1px solid #ddd">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1">${small}</div></div>
<style>figure{margin:0}figure img{width:100%;border:1px solid #ddd;display:block}figcaption{margin-top:4px}</style></body></html>`;
    writeFileSync(join(outDir, "compose.html"), page);
    await c.cdp("Page.navigate", { url: pathToFileURL(join(outDir, "compose.html")).href });
    await c.evaluate(`new Promise((r) => { const go = () => [...document.images].every((i) => i.complete) ? r() : setTimeout(go, 50); go(); })`);
    const h = await c.evaluate("document.body.scrollHeight");
    const { data } = await c.cdp("Page.captureScreenshot", { format: "jpeg", quality: 80, clip: { x: 0, y: 0, width: 1000, height: h, scale: 1 }, captureBeyondViewport: true });
    card.composite = `card/${card.e.id}.jpg`;
    mkdirSync(join(outDir, "card"), { recursive: true });
    writeFileSync(join(outDir, card.composite), Buffer.from(data, "base64"));
  }
  c.close();
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const FAMILY = { classic: "Classic", modern: "Modern minimal", bold: "Bold", trades: "Trades and services", elegant: "Elegant", receipt: "Receipt", creative: "Creative", tax: "Tax ready", bilingual: "Bilingual", logo: "Logo first", dark: "Dark header", "two-column": "Cards", sidebar: "Sidebar", legacy: "Today's ten" };
const fam = (e) => (e.legacy ? "legacy" : e.family);
const card = ({ e, main, row, composite }) => `<article class="card" data-family="${esc(fam(e))}" data-tier="${esc(e.tier)}">
  ${composite ? `<img class="comp" loading="lazy" src="${esc(composite)}" alt="${esc(e.name)}: one page at normal density, then compact, large, the first and last page of a 25-line invoice">` : main ? `<img class="main" loading="lazy" src="${esc(main)}" alt="${esc(e.name)}, normal density">` : `<div class="slot">Reserved for the customer's logo invoice</div>`}
  <div class="meta"><h3>${esc(e.name)}</h3><span class="tier ${esc(e.tier)}">${e.tier === "free" ? "Free" : "Premium"}</span></div>
  <p class="fam">${esc(FAMILY[fam(e)] ?? e.family)} · layout <b>${esc(e.layoutId)}</b> · <code>${esc(e.id)}</code></p>
  <p class="who"><b>For:</b> ${esc(e.forWho)}</p>
  <p class="why">${esc(e.reason)}</p>
  ${row && !composite ? `<div class="row">${row.map((r) => `<figure><img loading="lazy" src="${esc(r.files[0])}" alt="${esc(e.name)}: ${esc(r.label)}"><figcaption>${esc(r.label)}</figcaption></figure>`).join("")}</div>` : ""}
</article>`;
const best = cards.filter((c) => c.e.best).sort((a, b) => a.e.best - b.e.best);
const families = [...new Set(cards.map((c) => fam(c.e)))];
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Invotick 50 templates: review gallery</title>
<meta name="claude:search" content="A review gallery of invoice templates for an invoicing app. Each card shows a template on one A4 page, with compact, large and multi-page versions underneath, and who it is for. Filter by family and by free or premium. Like a template picker or a design catalogue.">
<style>
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121212);--ink:light-dark(#111111,#f2f2f2);--mut:light-dark(#555,#aaa);--line:light-dark(#e4e4e4,#2c2c2c);--acc:#0d4dc0;--mint:#b8f5d0}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Inter",system-ui,sans-serif;overflow-x:clip}
header{background:var(--mint);color:#0b2a1a;padding:40px 20px 28px}
header div,main{max-width:1240px;margin:0 auto}
h1{font:700 clamp(32px,5vw,52px)/1.05 "Space Grotesk","Inter",sans-serif;margin:0 0 10px}
header p{margin:0;max-width:70ch}
.stats{display:flex;flex-wrap:wrap;gap:28px;margin-top:20px}.stats b{display:block;font:700 32px/1 "Space Grotesk",sans-serif}
main{padding:24px 16px 60px}
h2{font:700 26px/1.2 "Space Grotesk",sans-serif;margin:34px 0 14px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.bar button{font:inherit;font-size:14px;min-height:44px;padding:0 14px;border-radius:22px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer}
.bar button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.bar button:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,560px),1fr));gap:22px}
.card{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--bg)}
.card[hidden]{display:none}
.comp{width:100%;height:auto;display:block;border-radius:6px;border:1px solid var(--line)}
.main{width:100%;height:auto;aspect-ratio:794/1123;display:block;border:1px solid var(--line);border-radius:6px;background:#fff}
.slot{aspect-ratio:794/1123;display:grid;place-items:center;border:2px dashed var(--line);border-radius:6px;color:var(--mut);padding:20px;text-align:center}
.meta{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px}
h3{margin:0;font:700 20px/1.2 "Space Grotesk",sans-serif}
.tier{font-size:13px;padding:3px 10px;border-radius:12px;border:1px solid var(--line)}.tier.free{background:var(--mint);color:#0b2a1a;border-color:transparent}
.fam,.why{color:var(--mut);font-size:14px;margin:4px 0}.who{margin:6px 0 2px;font-size:15px}
code{font-size:13px}
.row{display:flex;gap:8px;overflow-x:auto;padding-top:10px}
figure{margin:0;flex:0 0 120px}figure img{width:120px;height:auto;aspect-ratio:794/1123;border:1px solid var(--line);border-radius:4px;background:#fff;display:block}
figcaption{font-size:13px;color:var(--mut);line-height:1.3;margin-top:4px}
@media(prefers-reduced-motion:no-preference){.card{transition:opacity .2s}}
</style></head><body>
<header><div><h1>Invotick: ${cards.length - 1} invoice templates</h1>
<p>Every page here was drawn by the app's own offline renderer from sample data (an electrical contractor in Lahore; Arabic samples for a Riyadh trader). Under each template: compact and large density, and the first and last page of a 25-line invoice.</p>
<div class="stats"><span><b>${cards.filter((c) => !c.e.reserved).length}</b>templates</span><span><b>${new Set(cards.map((c) => c.e.layoutId)).size - 1}</b>layout engines</span><span><b>${cards.filter((c) => c.e.tier === "free").length}</b>free</span><span><b>${cards.filter((c) => c.e.tier === "premium").length}</b>premium</span></div></div></header>
<main>
<h2>The ten best</h2>
<div class="grid">${best.map(card).join("")}</div>
<h2>All templates</h2>
<div class="bar" id="fam"><button aria-pressed="true" data-v="">All families</button>${families.map((f) => `<button aria-pressed="false" data-v="${esc(f)}">${esc(FAMILY[f] ?? f)}</button>`).join("")}</div>
<div class="bar" id="tier"><button aria-pressed="true" data-v="">Free and premium</button><button aria-pressed="false" data-v="free">Free</button><button aria-pressed="false" data-v="premium">Premium</button></div>
<div class="grid" id="all">${cards.map(card).join("")}</div>
</main>
<script>{
const st={fam:"",tier:""};
const apply=()=>{for(const c of document.querySelectorAll("#all .card"))c.hidden=(st.fam&&c.dataset.family!==st.fam)||(st.tier&&c.dataset.tier!==st.tier);};
for(const k of ["fam","tier"])document.getElementById(k).addEventListener("click",(e)=>{const b=e.target.closest("button");if(!b)return;st[k]=b.dataset.v;for(const x of b.parentElement.children)x.setAttribute("aria-pressed",String(x===b));apply();});
}</script>
</body></html>`;
writeFileSync(join(outDir, "index.html"), html);
console.log(join(outDir, "index.html"));
void readFileSync;
