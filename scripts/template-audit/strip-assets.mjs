// The strip assets for the app: strip-manifest.json (the 59 advanced designs, best first by scoreOf) and one small
// WebP thumbnail per design (page 1 of a 3-line invoice, A4 portrait, 240x340).
//   node scripts/template-audit/strip-assets.mjs [--only RE] [--bundle FILE]
// Writes docs/template-audit/strip-manifest.json and docs/template-audit/thumbs/<id>.webp, then the marker
// docs/template-audit/STRIP-MANIFEST-READY when the manifest and all 59 thumbs exist. `hold` ids (docs listed in HOLD
// below) are marked "hold": true so the app leaves them out of the strip.
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, rmSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { buildBundle, openRenderer } from "./run.mjs";
import { shoot } from "./shots.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const HOLD = new Set((arg("--hold", "") || "").split(",").filter(Boolean));
const docs = join(root, "docs/template-audit");
const thumbs = join(docs, "thumbs");
mkdirSync(thumbs, { recursive: true });
const tmp = join(root, "node_modules/.cache/strip-thumbs");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

const { CATALOGUE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
const all = CATALOGUE.filter((e) => e.layoutId === "compose");
if (all.length !== 59) throw new Error("expected 59 advanced templates, found " + all.length);
// Best first: score descending, catalogue order breaks ties (the sort is stable).
const ranked = all.map((e, i) => ({ e, i })).sort((a, b) => b.e.score - a.e.score || a.i - b.i).map((x) => x.e);

const list = ranked.filter((e) => !only || only.test(e.id));
if (list.length) {
  const bundle = arg("--bundle") ?? (await buildBundle());
  const b = await openRenderer(bundle);
  // A Premium design is previewed with its own footer, never the Invotick one (owner, 2027-01-02).
  const ownFooter = { showLogo: true, initials: "GE", message: "GIFTAT Engineering", businessLine: "Lahore, Pakistan", contactLine: "accounts@giftat-engineering.com", qrText: "https://giftat-engineering.com" };
  const extra = { taxBreakdown: null, terms: "Payment is due within 30 days of the invoice date.\nLate payments carry a charge of 1.5% per month.", hideInvotickFooter: true, ownFooter };
  for (const e of list) {
    const p = await shoot(b, makeDoc({ templateKey: e.id, density: "normal", count: 3, profile: "full", extra }), { scale: 1, quality: 90, pages: [0] });
    const jpg = join(tmp, e.id + ".jpg");
    writeFileSync(jpg, p.shots[0].buf);
    let q = 75;
    const out = join(thumbs, e.id + ".webp");
    for (;;) {
      execFileSync("cwebp", ["-quiet", "-q", String(q), "-resize", "240", "340", jpg, "-o", out]);
      if (statSync(out).size <= 15 * 1024 || q <= 40) break;
      q -= 8;
    }
    console.error(e.id, statSync(out).size + " B", "q" + q);
  }
  b.close();
}

const manifest = ranked.map((e, i) => ({
  id: e.id, name: e.name, premium: true, order: i + 1, group: e.family, score: e.score,
  ...(HOLD.has(e.id) ? { hold: true } : {}),
}));
writeFileSync(join(docs, "strip-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const have = existsSync(thumbs) ? readdirSync(thumbs).filter((f) => f.endsWith(".webp")).length : 0;
const missing = ranked.filter((e) => !existsSync(join(thumbs, e.id + ".webp"))).map((e) => e.id);
if (missing.length) { console.error("missing thumbs:", missing.join(",")); process.exit(1); }
writeFileSync(join(docs, "STRIP-MANIFEST-READY"), "");
console.error("manifest:", manifest.length, "designs,", have, "thumbs, held:", [...HOLD].join(",") || "none");
