import { blendOnWhite, relativeLuminance } from "../format.ts";

export function parse(hex: string): [number, number, number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0];
}
export function hex(rgb: number[]): string {
  return "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

export function contrast(a: string, b: string): number {
  const x = relativeLuminance(a);
  const y = relativeLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `fg` kept in hue but darkened (or lightened, on a dark background) until it reads at `min` on `bg`. */
export function readableOn(fg: string, bg: string, min = 4.5): string {
  if (contrast(fg, bg) >= min) return fg;
  const darkBg = relativeLuminance(bg) < 0.18;
  let c = parse(fg);
  for (let i = 0; i < 40; i++) {
    c = darkBg ? c.map((v) => v + (255 - v) * 0.12) as [number, number, number] : c.map((v) => v * 0.9) as [number, number, number];
    const h = hex(c);
    if (contrast(h, bg) >= min) return h;
  }
  return darkBg ? "#ffffff" : "#111111";
}

/** Ink or white on `bg`, whichever reads better. */
export function inkOn(bg: string, ink = "#1c1b1f"): string {
  return contrast(ink, bg) >= contrast("#ffffff", bg) ? ink : "#ffffff";
}

/** `hex` laid over `paper` at `alpha`, as an opaque colour (so contrast can be computed on it). */
export function tint(color: string, alpha: number, paper = "#ffffff"): string {
  if (paper.toLowerCase() === "#ffffff") return blendOnWhite(color, alpha);
  const a = parse(color);
  const p = parse(paper);
  return hex(a.map((v, i) => alpha * v + (1 - alpha) * p[i]));
}

export function isLight(bg: string): boolean {
  return relativeLuminance(bg) > 0.45;
}

// ── Hue tools for the composed templates (an accent the user picks must give every template a full palette) ──
export function toHsl(color: string): [number, number, number] {
  const [r, g, b] = parse(color).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function fromHsl(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = (t + 1) % 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return hex([f(hh + 1 / 3) * 255, f(hh) * 255, f(hh - 1 / 3) * 255]);
}
/** `color` turned `deg` degrees round the hue wheel, saturation and lightness scaled. */
export function rotate(color: string, deg: number, sat = 1, light = 1): string {
  const [h, s, l] = toHsl(color);
  return fromHsl(h + deg, Math.min(1, s * sat), Math.min(0.95, Math.max(0.05, l * light)));
}
/** `a` mixed with `b` (t = share of b). */
export function mix(a: string, b: string, t: number): string {
  const x = parse(a), y = parse(b);
  return hex(x.map((v, i) => v * (1 - t) + y[i] * t));
}

/**
 * A template's accent as the page draws it: one that carries text (a band, a table head) must clear 4.6:1 with the ink
 * or with white. A mid-tone (sky blue, orange) clears neither, so it is deepened until white does; light colours keep
 * the ink. One place, so the footer's logo is the header's colour.
 */
export function deepenAccent(c: string, ink: string): string {
  return inkOn(c, ink) === "#ffffff" || contrast(ink, c) < 4.6 ? readableOn(c, "#ffffff", 4.6) : c;
}
