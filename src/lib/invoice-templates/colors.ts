import { blendOnWhite, relativeLuminance } from "@/lib/format";

function parse(hex: string): [number, number, number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0];
}
function hex(rgb: number[]): string {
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
