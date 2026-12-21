// A document that chose no header and no background must draw EXACTLY as before userLayers.ts existed.
//
//   node scripts/template-audit/untouched.mjs --base BUNDLE_BEFORE --bundle BUNDLE_AFTER [--only RE]
//
// Every renderable design (new and legacy) x three content profiles, drawn by both bundles; the laid-out page's HTML must be
// byte-equal. Exits 1 on any difference.
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";
import { openRenderer } from "./run.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const PROFILES = ["plain", "full", "rtl"];

async function digests(bundle, entries) {
  const b = await openRenderer(bundle);
  const out = new Map();
  for (const e of entries) for (const profile of PROFILES) {
    const doc = makeDoc({ templateKey: e.id, density: "normal", count: 6, profile });
    await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(doc))})`);
    const html = await b.evaluate(`document.querySelector(".a4-stack").innerHTML.replace(/\\s+/g, " ")`);
    out.set(`${e.id}/${profile}`, createHash("sha1").update(html).digest("hex"));
  }
  b.close();
  return out;
}

const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const entries = RENDERABLE.filter((e) => !only || only.test(e.id));
const before = await digests(arg("--base"), entries);
const after = await digests(arg("--bundle"), entries);
let diff = 0;
for (const [k, v] of before) if (after.get(k) !== v) { diff++; console.log("DIFFERS", k); }
console.log(`${before.size} documents compared, ${diff} differ`);
process.exit(diff ? 1 : 0);
