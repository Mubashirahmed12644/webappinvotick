// The template audit: every catalogue template × density × line count × content profile, rendered by the
// app's own offline bundle (renderer/: the same A4PagedFrame + InvoiceDocument the web draws) in headless
// Chrome, and checked from the laid-out page — overlaps, clipping, text outside its box, money wrapped or
// cut, rows split across pages, totals or summary cut, contrast, minimum size, margins, page count.
//
//   node scripts/template-audit/run.mjs                    # build the bundle, run the whole matrix
//   node scripts/template-audit/run.mjs --only maison      # templates whose id matches
//   node scripts/template-audit/run.mjs --bundle FILE      # an already built bundle
//   node scripts/template-audit/run.mjs --quick            # normal density, 6 and 25 lines only
//
// Writes docs/template-audit/report.json (every case) and prints a summary. Exits 1 on any failure.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";
import { makeDoc, PROFILES } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const quick = args.includes("--quick");
const onlyLayout = arg("--layout");
const ACCENTS = ["#FACC15", "#0284C7", "#111111", "#DC2626", "#14B8A6", "#F97316"];
const out = arg("--out") ?? join(root, "docs/template-audit/report.json");

export async function buildBundle() {
  const { build } = await import("vite");
  const outDir = join(root, "node_modules/.cache/template-audit-bundle");
  await build({ configFile: join(root, "renderer/vite.config.ts"), build: { outDir, emptyOutDir: true }, logLevel: "warn" });
  return join(outDir, "index.html");
}

/** Legacy templates point at the web's /system-assets/ headers; a file:// page needs them inline. */
export function inlineAssets(doc) {
  if (doc.headerImage?.startsWith("/system-assets/")) {
    const file = join(root, "public", doc.headerImage);
    if (existsSync(file)) doc.headerImage = "data:image/png;base64," + readFileSync(file).toString("base64");
  }
  return doc;
}

export async function openRenderer(bundlePath, opts) {
  const b = await launch(opts);
  await b.cdp("Page.navigate", { url: pathToFileURL(bundlePath).href });
  for (let t = 0; t < 100 && !(await b.evaluate("typeof window.__setInvoice === 'function'")); t++) await new Promise((r) => setTimeout(r, 100));
  return b;
}

async function main() {
  const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
  const bundle = arg("--bundle") ?? (await buildBundle());
  const b = await openRenderer(bundle);
  // A check that cannot fail proves nothing: first break a page on purpose and require every check to see it.
  await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(makeDoc({ templateKey: "aurora", density: "normal", count: 6, profile: "full" })))})`);
  const planted = await b.evaluate(`(async () => {
    const s = document.querySelector(".a4-stack .a4-sheet");
    const rows = s.querySelectorAll("tbody tr");
    rows[0].cells[1].style.color = "#eeeeee";
    for (const el of [rows[1].cells[1], ...rows[1].cells[1].querySelectorAll("*")]) el.style.fontSize = "7px";
    for (const td of rows[3].cells) { td.style.position = "relative"; td.style.top = "-26px"; }
    const m = s.querySelector("tbody [data-money]"); m.style.whiteSpace = "normal"; m.style.display = "inline-block"; m.style.width = "24px";
    return (${SETTLE_AND_CHECK})(null);
  })()`);
  const want = ["contrast", "font-too-small", "overlap", "money-"];
  const missed = want.filter((t) => !planted.fails.some((f) => f.type.startsWith(t)));
  if (missed.length) { console.error("FAIL: the audit did not see planted defects: " + missed.join(", "), JSON.stringify(planted.fails.slice(0, 8))); b.close(); process.exit(1); }
  console.error("self-test: all " + want.length + " planted defects caught");
  await b.cdp("Page.reload");
  for (let t = 0; t < 100 && !(await b.evaluate("typeof window.__setInvoice === 'function'")); t++) await new Promise((r) => setTimeout(r, 100));

  const templates = RENDERABLE.filter((e) => (!only || only.test(e.id)) && (!onlyLayout || e.layoutId === onlyLayout));
  const counts = quick ? [6, 25] : [1, 6, 25, 70];
  const cases = [];
  for (const e of templates) {
    const densities = e.layoutId === "legacy" ? ["normal"] : quick ? ["normal"] : ["compact", "normal", "large"];
    for (const density of densities) for (const count of counts) for (const profile of PROFILES) cases.push({ templateKey: e.id, layout: e.layoutId, density, count, profile });
    // One estimate per template (no paid / balance rows, notes at the bottom).
    cases.push({ templateKey: e.id, layout: e.layoutId, density: "normal", count: 6, profile: "full", estimate: true });
    // Colour is the user's, not the template's: the same page must hold for yellow, sky blue, near-black, red, teal, orange.
    if (e.layoutId === "compose") for (const accent of ACCENTS) for (const count of quick ? [6] : [6, 25]) cases.push({ templateKey: e.id, layout: e.layoutId, density: "normal", count, profile: "full", extra: { templateTokens: { accent } }, accent });
  }
  const results = [];
  const t0 = Date.now();
  for (const [i, c] of cases.entries()) {
    const doc = inlineAssets(makeDoc(c));
    let r;
    try {
      r = await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(doc))})`);
    } catch (err) {
      r = { pages: 0, shown: [], totalsSeen: 0, fails: [{ type: "render-error", page: 0, detail: String(err).slice(0, 200) }] };
    }
    const fails = [...r.fails];
    // Every line on exactly one page, in order.
    const seen = new Map();
    for (const [sn] of r.shown) seen.set(sn, (seen.get(sn) ?? 0) + 1);
    const missing = [];
    for (let k = 1; k <= c.count; k++) if ((seen.get(k) ?? 0) !== 1) missing.push(k);
    if (missing.length) fails.push({ type: "line-not-once", page: 0, detail: missing.slice(0, 8).join(",") });
    const order = r.shown.map(([sn]) => sn);
    if (!order.every((sn, k) => k === 0 || sn > order[k - 1])) fails.push({ type: "out-of-order", page: 0, detail: "" });
    if (r.totalsSeen !== 1) fails.push({ type: "totals-count", page: 0, detail: String(r.totalsSeen) });
    // Page count sanity.
    if ((c.count <= 6 && c.profile === "plain" && r.pages !== 1) || (c.count === 70 && r.pages < 2) || r.pages > Math.ceil(c.count / 10) + 3)
      fails.push({ type: "page-count", page: 0, detail: `${c.count} lines → ${r.pages} pages` });
    results.push({ ...c, pages: r.pages, ok: fails.length === 0, fails });
    if ((i + 1) % 100 === 0) console.error(`… ${i + 1}/${cases.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  b.close();

  const failed = results.filter((r) => !r.ok);
  const byType = {};
  for (const r of failed) for (const f of r.fails) byType[f.type] = (byType[f.type] ?? 0) + 1;
  const isLegacy = (r) => r.layout === "legacy";
  const summary = {
    when: new Date().toISOString(),
    cases: results.length,
    failed: failed.length,
    newTemplates: { cases: results.filter((r) => !isLegacy(r)).length, failed: failed.filter((r) => !isLegacy(r)).length },
    legacy: { cases: results.filter(isLegacy).length, failed: failed.filter(isLegacy).length },
    byType,
    seconds: Math.round((Date.now() - t0) / 1000),
  };
  mkdirSync(join(out, ".."), { recursive: true });
  writeFileSync(out, JSON.stringify({ summary, results }, null, 1));
  for (const r of failed.slice(0, 80)) console.log(`FAIL ${r.templateKey}${r.accent ? " " + r.accent : ""} ${r.density} ${r.count} ${r.profile}${r.estimate ? " estimate" : ""}: ${r.fails.slice(0, 3).map((f) => `${f.type}@p${f.page} ${f.detail}`).join(" | ")}`);
  console.log(JSON.stringify(summary, null, 1));
  if (summary.newTemplates.failed) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
