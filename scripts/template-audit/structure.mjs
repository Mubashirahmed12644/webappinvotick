// Structural-uniqueness check for the advanced set. Two templates are "the same design in another colour" when
// they share header + body + totals; this prints one row per template and FAILS if
//   - any (header, body, totals) triple repeats,
//   - any art motif repeats,
//   - any pair differs in fewer than 3 of the 4 structure dimensions (header, body, totals, art).
// Colour is not a dimension: every template takes the user's accent, so a recolour can never count as new.
//   node scripts/template-audit/structure.mjs [--md FILE]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const { CATALOGUE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const list = CATALOGUE.filter((e) => e.layoutId === "compose");
const dims = ["header", "body", "totals", "art"];
const problems = [];

const seen = new Map();
for (const e of list) {
  const k = `${e.compose.header}|${e.compose.body}|${e.compose.totals}`;
  if (seen.has(k)) problems.push(`same header+body+totals: ${seen.get(k)} and ${e.id}`);
  seen.set(k, e.id);
}
const arts = new Map();
for (const e of list) {
  if (arts.has(e.compose.art)) problems.push(`same art: ${arts.get(e.compose.art)} and ${e.id}`);
  arts.set(e.compose.art, e.id);
}
let minDiff = 4, minPair = "";
for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
  const d = dims.filter((k) => list[i].compose[k] !== list[j].compose[k]).length;
  if (d < minDiff) { minDiff = d; minPair = `${list[i].id} / ${list[j].id}`; }
  if (d < 3) problems.push(`only ${d} of 4 dimensions differ: ${list[i].id} / ${list[j].id}`);
}

const rows = list.map((e, n) => `| ${n + 1} | ${e.name} | \`${e.id}\` | ${e.compose.header} | ${e.compose.body} | ${e.compose.totals} | ${e.compose.art} | ${e.compose.furniture} | ${e.tier} (${e.score}/9) |`);
const md = ["| # | Name | id | Header | Body grid | Totals | Art | Furniture | Tier (score) |", "|--:|:--|:--|:--|:--|:--|:--|:--|:--|", ...rows].join("\n");
const count = (k) => new Set(list.map((e) => e.compose[k])).size;
console.log(md);
console.log(`\n${list.length} templates · distinct headers ${count("header")}, bodies ${count("body")}, totals ${count("totals")}, art ${count("art")}, triples ${seen.size}`);
console.log(`closest pair: ${minPair} differs in ${minDiff} of 4 dimensions`);
const i = process.argv.indexOf("--md");
if (i > 0) writeFileSync(process.argv[i + 1], md + "\n");
if (problems.length) { console.error("FAIL\n" + problems.join("\n")); process.exit(1); }
console.log("OK: no two templates share a structure");
