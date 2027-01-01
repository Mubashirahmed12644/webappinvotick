/**
 * The colours of the Premium designs that draw their own page (src/components/invoice/premium).
 *
 * Each design takes ONE colour, the person's, and derives every other one from it, so any pick gives a finished page;
 * a design's default accent gives the mock-up's own palette. Gold, mint and the papers are the design's and never move.
 * Rule every function here keeps (premium-palettes.test.ts): a colour that carries text reads at 4.5:1 on it.
 */
import { contrast, fromHsl, mix, readableOn, tint, toHsl } from "./colors.ts";

const WHITE = "#ffffff";

/** `c` darkened until white text reads at `min` on it. A colour already that deep is returned as it is. */
export function deep(c: string, min: number): string {
  let x = c;
  for (let i = 0; i < 60 && contrast(WHITE, x) < min; i++) x = mix(x, "#000000", 0.07);
  return x;
}

/** `c` as a fill that carries text: darkened only when neither white nor near-black reads on it (a mid tone). */
export function solid(c: string, dark = "#121212"): string {
  let x = c;
  for (let i = 0; i < 30 && Math.max(contrast(WHITE, x), contrast(dark, x)) < 4.6; i++) x = mix(x, "#000000", 0.07);
  return x;
}

/** Whichever of white and `dark` reads better on `bg`. */
export const on = (bg: string, dark = "#121212") => (contrast(dark, bg) >= contrast(WHITE, bg) ? dark : WHITE);

const GREY = 0.15;
/** The accent's hue and saturation; `second` colours built from a near-grey accent keep a hue of their own. */
const hs = (accent: string) => toHsl(accent);

export function emeraldColors(accent: string, paper: string) {
  const gold = "#C9A24B", goldDeep = "#C49A45", goldLight = "#E2C27D";
  const band = deep(accent, 9);
  return {
    band, gold, goldDeep, goldLight,
    onBand: "#FBF1D4",
    /** Gold as text on the paper. */
    goldInk: readableOn("#8A6516", paper, 4.6),
    rule: tint(goldDeep, 0.5, paper),
    card: mix(paper, WHITE, 0.6),
  };
}

export function posterColors(accent: string) {
  const black = "#0B0B0B";
  const fill = solid(accent, black);
  return { black, fill, onFill: on(fill, black), pop: readableOn(accent, black, 4.6) };
}

export function railColors(accent: string) {
  const rail = deep(accent, 10);
  const [h, s] = hs(accent);
  const second = solid(fromHsl(h + 146, s < GREY ? s : 1, 0.65), rail);
  return {
    rail, second,
    onRail: mix(rail, WHITE, 0.78),
    secondOnRail: readableOn(second, rail, 4.6),
    secondInk: readableOn(second, WHITE, 4.6),
    onSecond: on(second, rail),
    panel: tint(rail, 0.05),
    arcs: mix(rail, WHITE, 0.45),
  };
}

export function terracottaColors(accent: string, paper: string) {
  const arch = deep(accent, 4.6);
  const [h, s] = hs(accent);
  const brown = fromHsl(h, Math.min(s, 0.42), 0.163);
  return {
    arch, brown,
    sun: "#F6B83F",
    peach: tint(arch, 0.16, paper),
    rule: tint(arch, 0.42, paper),
    /** The arch's colour as text on the paper and on its own peach. */
    ink: readableOn(arch, tint(arch, 0.16, paper), 4.6),
    sub: mix(brown, paper, 0.22),
  };
}

export function blueprintColors(accent: string) {
  const blue = deep(accent, 6.5);
  const dark = mix(blue, "#000000", 0.5);
  const [h, s] = hs(accent);
  const orange = solid(fromHsl(h + 168, s < GREY ? s : 1, 0.55), dark);
  return {
    blue, dark, orange,
    onOrange: on(orange, dark),
    grid: tint(blue, 0.06),
    wash: tint(orange, 0.09),
    sub: mix(dark, WHITE, 0.18),
    onBlue: mix(blue, WHITE, 0.82),
  };
}

export function tearoffColors(accent: string) {
  const main = deep(accent, 4.6);
  const stub = mix(main, "#000000", 0.78);
  const head = tint(main, 0.11);
  return {
    main, stub, head,
    pale: tint(main, 0.07),
    mint: "#7CF0B5",
    headInk: readableOn(mix(main, "#000000", 0.2), head, 4.6),
    rule: tint(main, 0.3),
    pinkOnStub: readableOn(tint(main, 0.45), stub, 4.6),
    onMain: readableOn(tint(main, 0.08), main, 4.6),
  };
}

export function frontColors(accent: string, paper: string) {
  const ink = "#141210";
  const red = deep(accent, 4.6);
  return { ink, red, redInk: readableOn(red, paper, 4.6), redOnInk: readableOn(accent, ink, 5), rule: "#D8D0C4", sub: "#3E3934" };
}

export function auroraColors(accent: string) {
  const [h, s] = hs(accent);
  const sat = Math.min(s, 0.82);
  const base = fromHsl(h, sat, 0.11);
  const teal = fromHsl(h - 19, sat, 0.49);
  const blue = fromHsl(h + 28, sat, 0.59);
  const lime = solid(fromHsl(h - 118, s < GREY ? s : 0.9, 0.58), base);
  return {
    base, teal, blue, lime,
    onLime: on(lime, base),
    limeOnBase: readableOn(lime, base, 4.6),
    tealInk: readableOn(teal, tint(teal, 0.13), 4.6),
    blueInk: readableOn(blue, WHITE, 4.6),
    stripe: tint(teal, 0.09),
    cardFrom: tint(teal, 0.13),
    cardTo: tint(blue, 0.12),
    rule: tint(teal, 0.25),
    onBase: mix(base, WHITE, 0.84),
  };
}
