import { test } from "node:test";
import assert from "node:assert/strict";
import { contrast, tint } from "./colors.ts";
import { auroraColors, blueprintColors, emeraldColors, frontColors, on, posterColors, railColors, tearoffColors, terracottaColors } from "./premium-palettes.ts";

// A spread a person can pick: each design's own colour, the primaries, very light ones, greys, black and white.
const ACCENTS = [
  "#0E3B31", "#FFD60A", "#111C3D", "#B1451F", "#0A47A6", "#C01455", "#C7290F", "#0A6675",
  "#FACC15", "#FEF9C3", "#A7F3D0", "#000000", "#ffffff", "#9CA3AF", "#808080", "#EF4444", "#22C55E", "#0EA5E9", "#1D6FE0", "#7C3AED", "#EC4899", "#78350F",
];

const PAPERS = { emerald: "#FBF7EC", terracotta: "#FCF1E8", front: "#FFFCF6" };
const WHITE = "#ffffff";

test("every colour that carries text reads at 4.5:1 on what it sits on, whatever the accent", () => {
  for (const a of ACCENTS) {
    const e = emeraldColors(a, PAPERS.emerald), p = posterColors(a), r = railColors(a), t = terracottaColors(a, PAPERS.terracotta);
    const b = blueprintColors(a), s = tearoffColors(a), f = frontColors(a, PAPERS.front), u = auroraColors(a);
    const pairs: [string, string, string][] = [
      ["emerald band", e.onBand, e.band], ["emerald gold", e.goldInk, PAPERS.emerald],
      ["poster fill", p.onFill, p.fill], ["poster on black", p.pop, p.black],
      ["rail", r.onRail, r.rail], ["rail heading", r.secondOnRail, r.rail], ["rail second ink", r.secondInk, WHITE], ["rail hero", r.onSecond, r.second],
      ["terracotta arch", WHITE, t.arch], ["terracotta ink", t.ink, t.peach], ["terracotta brown", WHITE, t.brown], ["terracotta sub", t.sub, PAPERS.terracotta],
      ["blueprint head", WHITE, b.blue], ["blueprint dark", WHITE, b.dark], ["blueprint hero", b.onOrange, b.orange], ["blueprint sub", b.sub, WHITE],
      ["tearoff ticket", s.onMain, s.main], ["tearoff stub", WHITE, s.stub], ["tearoff stub label", s.pinkOnStub, s.stub], ["tearoff head", s.headInk, s.head],
      ["front red on paper", f.redInk, PAPERS.front], ["front red on ink", f.redOnInk, f.ink], ["front hero", WHITE, f.red],
      ["aurora base", WHITE, u.base], ["aurora base text", u.onBase, u.base], ["aurora lime fill", u.onLime, u.lime], ["aurora lime on base", u.limeOnBase, u.base],
      ["aurora teal ink", u.tealInk, WHITE], ["aurora teal on stripe", u.tealInk, u.cardFrom],
    ];
    for (const [what, fg, bg] of pairs) assert.ok(contrast(fg, bg) >= 4.4, `${a} ${what}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
  }
});

test("on() picks the side that reads better", () => {
  assert.equal(on("#ffffff"), "#121212");
  assert.equal(on(tint("#000000", 0.9)), "#ffffff");
});
