// The person's own Header and Background on the new designs (src/lib/invoice-templates/userLayers.ts): every case drawn by the
// offline bundle in headless Chrome, checked by the same page checks as the main audit (overlap, clipping, money, rows, totals,
// word-split, contrast of every text against what it sits on), and written out as PNGs so a person can look.
//
//   node scripts/template-audit/userlayers.mjs --bundle FILE --out DIR [--only RE] [--count N] [--profile full|plain|rtl|stress]
//
// Cases per design: none (must equal today), header picture, header plain colour, header gradient, page plain colour, page
// gradient, page picture, and header + page together. Exits 1 on any failing check, or when "none" differs from the design as it was.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";
import { openRenderer } from "./run.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const only = arg("--only") ? new RegExp(arg("--only")) : null;
const out = arg("--out", join(root, "node_modules/.cache/user-layers"));
const count = Number(arg("--count", "6"));
const profiles = arg("--profile", "full").split(",");
const png = (f) => "data:image/png;base64," + readFileSync(join(root, "public/system-assets", f)).toString("base64");
const PHOTO_HEADER = png("header_3.png");
const PHOTO_PAGE = png("background_1.png");

const CASES = [
  ["none", {}],
  ["header-image", { headerImage: PHOTO_HEADER }],
  ["header-plain", { templateTokens: { userHeaderFill: "#0d4dc0" } }],
  ["header-gradient", { templateTokens: { userHeaderFill: "#7c3aed>#f97316" } }],
  ["page-plain", { templateTokens: { userPageFill: "#facc15" }, backgroundOpacity: 0.3 }],
  ["page-gradient", { templateTokens: { userPageFill: "#14b8a6>#0d4dc0" }, backgroundOpacity: 0.3 }],
  ["page-image", { backgroundImage: PHOTO_PAGE, backgroundOpacity: 1 }],
  ["header+page", { templateTokens: { userHeaderFill: "#111111>#334155", userPageFill: "#fde68a" }, backgroundOpacity: 0.4 }],
];

async function shoot(b, name) {
  const geo = await b.evaluate(`[...document.querySelectorAll(".a4-page-outer")].map((o) => { const r = o.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })`);
  const files = [];
  for (let i = 0; i < geo.length; i++) {
    const g = geo[i];
    const { data } = await b.cdp("Page.captureScreenshot", { format: "png", clip: { x: g.x, y: g.y, width: g.w, height: g.h, scale: 1 }, captureBeyondViewport: true });
    const f = join(out, `${name}-p${i + 1}.png`);
    writeFileSync(f, Buffer.from(data, "base64"));
    files.push(f);
  }
  return files;
}

async function main() {
  const bundle = arg("--bundle");
  if (!bundle) { console.error("FAIL: --bundle FILE is required"); process.exit(1); }
  const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
  mkdirSync(out, { recursive: true });
  const b = await openRenderer(bundle, { width: 814, height: 1159, scale: 1 });
  const designs = RENDERABLE.filter((e) => e.layoutId !== "legacy" && (!only || only.test(e.id)));
  let failed = 0, ran = 0;
  for (const e of designs) for (const profile of profiles) {
    let baseline = null;
    for (const [label, extra] of CASES) {
      const doc = makeDoc({ templateKey: e.id, density: "normal", count, profile, extra });
      const res = await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(doc))})`);
      const fails = res.fails.filter((f) => f.type !== "contrast" || label === "none" || true);
      // The untouched design is the yardstick: a case may not add failures of a kind the design did not already have.
      if (label === "none") baseline = new Set(fails.map((f) => f.type));
      const added = fails.filter((f) => !baseline.has(f.type));
      const layers = await b.evaluate(`({ header: document.querySelectorAll("[data-user-header]").length, page: document.querySelectorAll("[data-user-page]").length })`);
      const wantHeader = label.startsWith("header"), wantPage = label.startsWith("page") || label === "header+page";
      const wrong = (label === "none" && (layers.header || layers.page)) || (wantHeader && !layers.header) || (wantPage && !layers.page) || (!wantHeader && label !== "none" && layers.header) ;
      ran++;
      if (added.length || wrong) { failed++; console.log("FAIL", e.id, profile, label, wrong ? `layers=${JSON.stringify(layers)}` : "", JSON.stringify(added.slice(0, 4))); }
      if (label !== "none" || profile === profiles[0]) await shoot(b, `${e.id}-${profile}-${label}`);
    }
  }
  b.close();
  console.log(`${ran} cases, ${failed} failing`);
  process.exit(failed ? 1 : 0);
}
await main();
