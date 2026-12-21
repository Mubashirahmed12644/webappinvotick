// No word breaks inside itself — in a column title or a label — whatever the design, accent, density or language.
// "PRIC / E" and "AMO / UNT" reached the owner's phone on Mihrab (2026-12-21) because nothing measured it: the main audit
// judged cells that overflow and money that wraps, not a title that wrapped inside its own word and stayed in its box.
//
//   node scripts/template-audit/words.mjs --bundle FILE [--only RE] [--quick]
//
// Every renderable new design × (every interface language the labels exist in, at normal density) + (the three densities and
// six accents in English), each with a stressing invoice: every column present (discount and tax), the widest figures the
// product takes, a 12-digit price. Reads the `word-split` check of page-checks.mjs and fails on any. Exits 1 on a failure.
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";
import { inlineAssets, openRenderer } from "./run.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const quick = args.includes("--quick");
const LANGS = ["en", "fr", "ar", "fa", "es", "pt", "id", "km", "th", "hi", "am", "my", "sw", "de", "ja", "lo", "ru", "sv", "et", "bn", "nl", "gu", "ms", "ne", "pl", "tr", "zh", "ur"];
const ACCENTS = ["#FACC15", "#0284C7", "#111111", "#DC2626", "#14B8A6", "#F97316"];

function stressDoc(templateKey, { density = "normal", language = null, accent = null }) {
  const doc = makeDoc({ templateKey, density, count: 6, profile: "full" });
  doc.language = language === "en" ? null : language;
  doc.items = doc.items.map((it, k) => ({ ...it, discountValue: 5, discountType: "PERCENTAGE", taxRate: 17, unitPrice: k === 0 ? 987654321098.76 : it.unitPrice * 1000, amount: k === 0 ? 987654321098.76 : it.amount * 1000 }));
  if (accent) doc.templateTokens = { accent };
  return doc;
}

async function main() {
  const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
  const bundle = arg("--bundle");
  if (!bundle) { console.error("FAIL: --bundle FILE is required"); process.exit(1); }
  const b = await openRenderer(bundle);
  const designs = RENDERABLE.filter((e) => e.layoutId !== "legacy" && (!only || only.test(e.id)));
  const cases = [];
  for (const e of designs) {
    for (const language of quick ? ["en", "de", "fr", "ur"] : LANGS) cases.push({ id: e.id, density: "normal", language, accent: null });
    for (const density of ["compact", "large"]) cases.push({ id: e.id, density, language: "en", accent: null });
    for (const accent of quick ? [] : ACCENTS) cases.push({ id: e.id, density: "normal", language: "en", accent });
  }
  const fails = [];
  const t0 = Date.now();
  for (const [i, c] of cases.entries()) {
    const doc = inlineAssets(stressDoc(c.id, c));
    const r = await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(doc))})`);
    for (const f of r.fails) if (f.type === "word-split") fails.push({ ...c, detail: f.detail });
    if ((i + 1) % 200 === 0) console.error(`… ${i + 1}/${cases.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  b.close();
  const byDesign = {};
  for (const f of fails) (byDesign[f.id] ??= new Set()).add(`${f.language}/${f.density}${f.accent ? "/" + f.accent : ""}: ${f.detail}`);
  for (const [id, set] of Object.entries(byDesign)) console.log("FAIL", id, [...set].slice(0, 4).join(" | "));
  console.log(JSON.stringify({ designs: designs.length, cases: cases.length, wordSplits: fails.length, designsWithSplit: Object.keys(byDesign).length, seconds: Math.round((Date.now() - t0) / 1000) }));
  if (fails.length) process.exit(1);
}

await main();
