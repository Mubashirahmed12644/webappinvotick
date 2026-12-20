// Screenshots of rendered templates, page by page, from the offline bundle.
//   node scripts/template-audit/shots.mjs --out DIR [--only RE] [--count 6] [--profile full] [--density normal] [--bundle FILE]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDoc } from "./fixtures.mjs";
import { SETTLE_AND_CHECK } from "./page-checks.mjs";
import { buildBundle, inlineAssets, openRenderer } from "./run.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** Renders `doc`, returns every sheet as a JPEG buffer (sheet px × `scale`). */
export async function shoot(b, doc, { scale = 1, quality = 82, pages = null } = {}) {
  const r = await b.evaluate(`(${SETTLE_AND_CHECK})(${JSON.stringify(JSON.stringify(inlineAssets(doc)))})`);
  const rects = await b.evaluate(`[...document.querySelectorAll(".a4-stack .a4-sheet")].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })`);
  const frameRects = await b.evaluate(`(() => { const f = document.querySelector(".a4-frame"); return { st: f.scrollTop }; })()`);
  void frameRects;
  const shots = [];
  const want = pages ?? rects.map((_, i) => i);
  for (const i of want) {
    const idx = i < 0 ? rects.length + i : i;
    if (idx < 0 || idx >= rects.length) continue;
    // Scroll the frame so the sheet is in view, then clip it.
    await b.evaluate(`(() => { const s = document.querySelectorAll(".a4-stack .a4-sheet")[${idx}]; s.scrollIntoView({ block: "start" }); })()`);
    await b.evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    const rr = await b.evaluate(`(() => { const r = document.querySelectorAll(".a4-stack .a4-sheet")[${idx}].getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
    const { data } = await b.cdp("Page.captureScreenshot", { format: "jpeg", quality, clip: { x: rr.x, y: rr.y, width: rr.w, height: rr.h, scale }, captureBeyondViewport: true });
    shots.push({ page: idx + 1, buf: Buffer.from(data, "base64") });
  }
  return { result: r, shots, pageCount: rects.length };
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  const outDir = arg("--out", join(root, "node_modules/.cache/template-shots"));
  const only = arg("--only") ? new RegExp(arg("--only")) : null;
  const count = Number(arg("--count", "6"));
  const profile = arg("--profile", "full");
  const density = arg("--density", "normal");
  const { RENDERABLE } = await import(pathToFileURL(join(root, "src/lib/invoice-templates/catalogue.ts")).href);
  const bundle = arg("--bundle") ?? (await buildBundle());
  const b = await openRenderer(bundle);
  mkdirSync(outDir, { recursive: true });
  for (const e of RENDERABLE.filter((x) => !only || only.test(x.id))) {
    const { shots, result } = await shoot(b, makeDoc({ templateKey: e.id, density, count, profile }), { scale: 0.8 });
    for (const s of shots) writeFileSync(join(outDir, `${e.id}-${density}-${count}-${profile}-p${s.page}.jpg`), s.buf);
    console.log(e.id, result.pages, "pages", result.fails.length ? result.fails.slice(0, 4).map((f) => f.type + ":" + f.detail).join(" | ") : "ok");
  }
  b.close();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
