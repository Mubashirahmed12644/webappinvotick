// Run: npm test. The person's own Header and Background on a catalogue design (userLayers.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { RENDERABLE } from "./catalogue.ts";
import { contrast, mix } from "./colors.ts";
import { fillCss, parseFill, userLayersOf, washStrength, USER_PAGE_IMAGE_MAX, USER_HEADER_FILL_H } from "./userLayers.ts";
import type { TemplateTokens } from "./types.ts";

const proxy = (u: string | null | undefined) => (u ? u : null);
// Dark, light, saturated, pale and mid colours a person could pick, and two gradients between them.
const FILLS = ["#000000", "#ffffff", "#0d4dc0", "#facc15", "#dc2626", "#14b8a6", "#7c3aed", "#f97316", "#111111", "#fde68a", "#0d4dc0>#14b8a6", "#000000>#ffffff", "#7c3aed>#f97316"];

test("a plain colour and a gradient parse, anything else draws nothing", () => {
  assert.deepEqual(parseFill("#0D4DC0"), ["#0d4dc0"]);
  assert.deepEqual(parseFill("#0D4DC0>#14B8A6"), ["#0d4dc0", "#14b8a6"]);
  for (const bad of [null, undefined, "", "red", "#fff", "#12345g", "#111111>#222222>#333333", "javascript:alert(1)", "#111111;background:url(x)"]) assert.equal(parseFill(bad), null, String(bad));
  assert.equal(fillCss(["#111111"]), "#111111");
  assert.match(fillCss(["#111111", "#222222"]), /^linear-gradient\(180deg, #111111 0%, #222222 100%\)$/);
});

test("with no header and no background chosen the design is untouched", () => {
  const e = RENDERABLE.find((x) => x.tokens)!;
  assert.equal(userLayersOf({}, e.tokens!, proxy), null);
  assert.equal(userLayersOf({ headerImage: null, backgroundImage: null, backgroundOpacity: 1 }, e.tokens!, proxy), null);
});

test("a header fill wins over a header picture, a page fill over a page picture", () => {
  const tk: TemplateTokens = { ...RENDERABLE.find((x) => x.tokens)!.tokens!, userHeaderFill: "#0d4dc0>#14b8a6", userPageFill: "#facc15" };
  const l = userLayersOf({ headerImage: "h.png", backgroundImage: "b.png", backgroundOpacity: 0.5 }, tk, proxy)!;
  assert.equal(l.header?.kind, "fill");
  assert.equal(l.header?.height, USER_HEADER_FILL_H);
  assert.equal(l.page?.kind, "fill");
});

test("a picture behind the page is held to a gentle opacity", () => {
  const tk = RENDERABLE.find((x) => x.tokens)!.tokens!;
  const l = userLayersOf({ backgroundImage: "b.png", backgroundOpacity: 1 }, tk, proxy)!;
  assert.equal(l.page?.kind, "image");
  assert.ok(l.page!.opacity <= USER_PAGE_IMAGE_MAX);
  assert.equal(l.header, null);
});

test("EVERY design keeps ink and muted text at 4.5:1 on its darkest page wash, for any colour and any strength asked", () => {
  let cases = 0;
  const designs = RENDERABLE.filter((e) => e.tokens);
  assert.ok(designs.length >= 50, "the 50 new designs are renderable");
  for (const e of designs) {
    const tk = e.tokens!;
    for (const fill of FILLS) for (const want of [0.1, 0.18, 0.5, 1]) {
      const stops = parseFill(fill)!;
      const a = washStrength(stops, tk.paper, tk.ink, tk.muted, want);
      assert.ok(a <= Math.min(1, want) + 1e-9, `${e.id} ${fill}: strength above what was asked`);
      for (const c of stops) {
        const under = mix(tk.paper, c, a);
        assert.ok(contrast(tk.ink, under) >= 4.5 - 1e-6, `${e.id} ${fill} @${a}: ink ${contrast(tk.ink, under).toFixed(2)}`);
        assert.ok(contrast(tk.muted, under) >= 4.5 - 1e-6 || contrast(tk.muted, tk.paper) < 4.5, `${e.id} ${fill} @${a}: muted ${contrast(tk.muted, under).toFixed(2)}`);
      }
      cases++;
    }
  }
  assert.ok(cases >= designs.length * FILLS.length);
});

test("the strength is only ever lowered, and a colour already readable keeps what was asked", () => {
  assert.equal(washStrength(["#ffffff"], "#ffffff", "#1c1b1f", "#4b5563", 0.5), 0.5);
  const dark = washStrength(["#000000"], "#ffffff", "#1c1b1f", "#4b5563", 1);
  assert.ok(dark < 0.5 && dark >= 0);
});
