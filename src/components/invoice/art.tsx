/**
 * Header and page art for the composed templates: fifty-nine motifs, each drawn as SVG from the template's own
 * colours (`a` strong, `b` second, `c` faint), never from a picture. No stock image, no download, no file in the
 * bundle beyond this code, and every motif takes whatever accent colour the user picks.
 *
 * Rules the audit relies on:
 *  - art is decoration: the wrapper is `data-layer` + `aria-hidden`, it holds no text, and it is never laid over
 *    body text. Where a header puts art behind its own title, `fade` thins the art out under the words.
 *  - a motif is deterministic (seeded), so the same invoice draws the same art on screen, in print and in the
 *    offline bundle.
 */
import type { CSSProperties } from "react";

export type ArtId =
  | "waves" | "topo" | "halftone" | "hexgrid" | "chevrons" | "rings" | "sunburst" | "cubes" | "lowpoly" | "guilloche"
  | "islamic" | "seigaiha" | "decofan" | "skyline" | "mountains" | "vines" | "hatch" | "plaid" | "bauhaus" | "graph"
  | "circuit" | "brush" | "pinstripe" | "zigzag" | "rainbow" | "sparkle" | "spiro" | "mosaic" | "barcode" | "flow"
  | "petals" | "mashrabiya" | "crosshatch" | "confetti" | "capsules" | "scales" | "swirl" | "blueprint" | "bars" | "weave"
  | "truchet" | "starburst" | "risingsun" | "checker" | "bubbles" | "papercut" | "ribbons" | "stipple" | "sphere" | "helix" | "royal"
  | "none" | "lace" | "railarcs" | "sunarch" | "draftsheet" | "tearstripes" | "halftonecorner" | "aurorawaves";

export const ART_IDS: ArtId[] = [
  "waves", "topo", "halftone", "hexgrid", "chevrons", "rings", "sunburst", "cubes", "lowpoly", "guilloche",
  "islamic", "seigaiha", "decofan", "skyline", "mountains", "vines", "hatch", "plaid", "bauhaus", "graph",
  "circuit", "brush", "pinstripe", "zigzag", "rainbow", "sparkle", "spiro", "mosaic", "barcode", "flow",
  "petals", "mashrabiya", "crosshatch", "confetti", "capsules", "scales", "swirl", "blueprint", "bars", "weave",
  "truchet", "starburst", "risingsun", "checker", "bubbles", "papercut", "ribbons", "stipple", "sphere", "helix", "royal",
  "none", "lace", "railarcs", "sunarch", "draftsheet", "tearstripes", "halftonecorner", "aurorawaves",
];

type K = { a: string; b: string; c: string };
type Draw = (w: number, h: number, k: K, r: () => number, uid: string) => string;

const n = (v: number) => (Math.round(v * 10) / 10).toString();
const seeded = (seed: number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};
const line = (x1: number, y1: number, x2: number, y2: number, st: string, w = 1, o = 1) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${st}" stroke-width="${w}" stroke-opacity="${o}"/>`;
const circ = (cx: number, cy: number, r: number, fill: string, o = 1) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" fill-opacity="${o}"/>`;
const ring = (cx: number, cy: number, r: number, st: string, w = 1, o = 1) =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${st}" stroke-width="${w}" stroke-opacity="${o}"/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, o = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" fill-opacity="${o}"/>`;
const path = (d: string, fill: string, st = "none", sw = 1, o = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${st}" stroke-width="${sw}" fill-opacity="${o}" stroke-opacity="${o}" stroke-linejoin="round" stroke-linecap="round"/>`;
const poly = (pts: number[][], fill: string, o = 1) => `<polygon points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(" ")}" fill="${fill}" fill-opacity="${o}"/>`;

const D: Record<ArtId, Draw> = {
  // The motifs of the Premium designs that draw their own page (premium/). Drawn with gain={1}: these opacities are final.
  none: () => "",
  // Two rows of large rings crossing each other behind a masthead. `a` is the gold.
  lace: (w, h, k) => {
    let o = "";
    for (let x = -27; x <= w + 27; x += 53) o += ring(x, -8, 75, k.a, 0.8, 0.22) + ring(x + 27, h + 25, 75, k.a, 0.8, 0.22);
    return o;
  },
  // Quarter rings spreading from the far top corner of a column.
  railarcs: (w, _h, k) => {
    let o = "";
    for (let q = 40; q <= 400; q += 20) o += ring(w, 0, q, k.a, 0.9, 0.22);
    return o;
  },
  // A filled arch with a hairline inside it and a rising sun. `a` arch, `b` hairline, `c` sun.
  sunarch: (w, h, k) => {
    const arch = (x: number, y: number, aw: number, ah: number) => `M${n(x)} ${n(y + ah)}V${n(y + aw / 2)}a${n(aw / 2)} ${n(aw / 2)} 0 0 1 ${n(aw)} 0V${n(y + ah)}z`;
    const cx = w / 2, cy = w * 0.511;
    let o = path(arch(0, 0, w, h), k.a) + path(arch(w * 0.061, w * 0.061, w * 0.878, h - w * 0.061), "none", k.b, 1.4, 0.9);
    o += path(`M${n(cx - w * 0.2)} ${n(cy)}a${n(w * 0.2)} ${n(w * 0.2)} 0 0 1 ${n(w * 0.4)} 0z`, k.c);
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI + (i / 12) * Math.PI;
      o += path(`M${n(cx + w * 0.244 * Math.cos(t))} ${n(cy + w * 0.244 * Math.sin(t))}L${n(cx + w * 0.311 * Math.cos(t))} ${n(cy + w * 0.311 * Math.sin(t))}`, "none", k.c, 3.2);
    }
    return o;
  },
  // A drawing sheet: a fine and a heavy grid, and at the far end an elevation of a house with its dimension lines.
  draftsheet: (w, h, k) => {
    let o = "";
    for (let x = 0; x <= w; x += 16) o += line(x, 0, x, h, k.a, x % 80 ? 0.6 : 1, x % 80 ? 0.12 : 0.22);
    for (let y = 0; y <= h; y += 16) o += line(0, y, w, y, k.a, y % 80 ? 0.6 : 1, y % 80 ? 0.12 : 0.22);
    // Drawn on a 595-wide sheet and set against the far edge.
    const dim = (x1: number, x2: number, y: number) => `M${x1} ${y}H${x2}M${x1} ${y - 5}v10M${x2} ${y - 5}v10M${x1 + 8} ${y - 3}L${x1} ${y}l8 3M${x2 - 8} ${y - 3}L${x2} ${y}l-8 3`;
    const d = "M399 118V62l46-30 46 30v56zM399 62h92M433 118V86h18v32M455 76h24v18h-24zM411 76h18v18h-18zM503 118V80h56v38zM503 92h56M521 92v26M541 92v26M385 118h174M445 39v22M434 50h22" + dim(399, 491, 136) + dim(503, 559, 136);
    o += `<g transform="translate(${n(w - 595 * 1.3345)} 0) scale(1.3345)">${path(d, "none", k.a, 0.8, 0.55)}${ring(445, 50, 7, k.a, 0.8, 0.55)}</g>`;
    return o;
  },
  // Wide slanted stripes, barely there.
  tearstripes: (w, h, k) => {
    let o = "";
    for (let x = -h; x < w + h; x += 38) o += poly([[x, 0], [x + 19, 0], [x + 19 - h, h], [x - h, h]], k.a, 0.06);
    return o;
  },
  // A printer's halftone: dots that grow towards the far bottom corner.
  halftonecorner: (w, h, k) => {
    let o = "";
    const step = 13;
    for (let j = 0; j * step < h; j++) {
      for (let i = 0; i * step < w; i++) {
        const t = Math.min(1, ((i * step) / w + (j * step) / h) / 1.85);
        o += circ(i * step + 6 + (j % 2 ? 6 : 0), j * step + 6, 0.7 + t * 5.3, k.a, 0.92);
      }
    }
    return o;
  },
  // Soft lights and a sheaf of long waves over a dark sky. `a`, `b`, `c` are the three lights.
  aurorawaves: (w, h, k, _r, uid) => {
    const glow = (id: string, col: string, o: number) => `<radialGradient id="${uid}-${id}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
    const ell = (cx: number, cy: number, rx: number, ry: number, id: string) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${uid}-${id})"/>`;
    let waves = "";
    for (let i = 0; i < 9; i++) waves += path(`M-10 ${150 + i * 9}C120 ${70 + i * 9} 250 ${230 + i * 5} 390 ${120 + i * 9}S560 ${40 + i * 11} 610 ${66 + i * 11}`, "none", "#ffffff", 0.8, 0.17);
    // Drawn on a 595 x 206 sheet.
    return `<g transform="scale(${n(w / 595)} ${n(h / 206)})"><defs>${glow("a", k.a, 0.9)}${glow("b", k.b, 0.95)}${glow("c", k.c, 0.7)}${glow("d", k.a, 0.45)}</defs>` +
      ell(330, 205, 270, 140, "a") + ell(540, 20, 240, 190, "b") + ell(600, 196, 150, 100, "c") + ell(190, -10, 200, 95, "d") + waves + "</g>";
  },
  // A night sky: small stars, a few of them four-pointed. `a` is the gold, `b` the white.
  royal: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h * 0.82;
      o += circ(x, y, 0.5 + r() * 0.9, i % 3 ? k.b : k.a, 0.18 + r() * 0.3);
    }
    for (const [fx, fy, q] of [[0.22, 0.14, 5], [0.55, 0.12, 4], [0.68, 0.56, 6], [0.4, 0.66, 3.5], [0.93, 0.62, 4]]) {
      const x = w * fx, y = h * fy;
      o += path(`M${n(x)} ${n(y - q)} Q${n(x)} ${n(y)} ${n(x + q)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y + q)} Q${n(x)} ${n(y)} ${n(x - q)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y - q)} Z`, k.a, "none", 0, 0.4);
    }
    return o;
  },
  waves: (w, h, k) => {
    let o = "";
    for (let i = 0; i < 6; i++) {
      const y = h * (0.25 + i * 0.13), amp = 8 + i * 3;
      let d = `M0 ${n(h)} L0 ${n(y)}`;
      for (let x = 0; x <= w; x += 12) d += ` L${n(x)} ${n(y + Math.sin(x / (46 + i * 9) + i) * amp)}`;
      o += path(d + ` L${n(w)} ${n(h)} Z`, i % 2 ? k.b : k.a, "none", 0, 0.1 + i * 0.05);
    }
    return o;
  },
  topo: (w, h, k, r) => {
    let o = "";
    const cx = w * 0.72, cy = h * 0.5;
    for (let i = 1; i < 15; i++) {
      let d = "";
      for (let t = 0; t <= 64; t++) {
        const a = (t / 64) * Math.PI * 2;
        const rr = i * 11 + Math.sin(a * 3 + i * 0.4) * (3 + i * 0.7) + Math.cos(a * 2 - i * 0.2) * (2 + i * 0.5);
        d += (t ? "L" : "M") + n(cx + Math.cos(a) * rr * 1.5) + " " + n(cy + Math.sin(a) * rr * 0.8);
      }
      o += path(d + "Z", "none", i % 4 === 0 ? k.a : k.b, i % 4 === 0 ? 1.4 : 0.8, 0.5);
    }
    void r;
    return o;
  },
  halftone: (w, h, k) => {
    let o = "";
    for (let y = 6; y < h; y += 11) for (let x = 6; x < w; x += 11) {
      const t = x / w; const rad = Math.max(0, 4.4 * (t * t) * (0.55 + 0.45 * Math.sin(y / 17)));
      if (rad > 0.4) o += circ(x + (Math.round(y / 11) % 2 ? 5.5 : 0), y, rad, t > 0.7 ? k.a : k.b, 0.85);
    }
    return o;
  },
  hexgrid: (w, h, k) => {
    let o = ""; const s = 22, hh = s * 0.866;
    for (let row = 0; row * hh * 1 < h + hh; row++) for (let col = 0; col * s * 1.5 < w + s; col++) {
      const cx = col * s * 1.5, cy = row * hh * 2 + (col % 2 ? hh : 0);
      const pts = Array.from({ length: 6 }, (_, i) => [cx + s * 0.92 * Math.cos((i * Math.PI) / 3), cy + s * 0.92 * Math.sin((i * Math.PI) / 3)]);
      const strong = (col * 7 + row * 3) % 5 === 0;
      o += `<polygon points="${pts.map((p) => n(p[0]) + "," + n(p[1])).join(" ")}" fill="${strong ? k.a : "none"}" fill-opacity="${strong ? 0.35 : 0}" stroke="${k.b}" stroke-width="0.9" stroke-opacity="0.55"/>`;
    }
    return o;
  },
  chevrons: (w, h, k) => {
    let o = "";
    for (let i = 0; i < 12; i++) {
      const x = w * 0.18 + i * 22;
      o += path(`M${n(x)} 0 L${n(x + h * 0.5)} ${n(h / 2)} L${n(x)} ${n(h)} L${n(x + 11)} ${n(h)} L${n(x + 11 + h * 0.5)} ${n(h / 2)} L${n(x + 11)} 0 Z`, i % 3 === 0 ? k.a : k.b, "none", 0, 0.12 + (i % 3) * 0.1);
    }
    return o;
  },
  rings: (w, h, k) => {
    let o = "";
    for (let i = 1; i <= 9; i++) o += ring(w * 0.78, h * 0.42, i * 19, i % 3 ? k.b : k.a, i % 3 ? 1 : 2, 0.55);
    o += circ(w * 0.78, h * 0.42, 9, k.a, 0.8);
    return o;
  },
  sunburst: (w, h, k) => {
    let o = ""; const cx = w * 0.85, cy = h * 1.05;
    for (let i = 0; i < 28; i++) {
      const a1 = Math.PI + (i / 28) * Math.PI * 1.0 - 0.05, a2 = a1 + 0.075, R = w * 1.1;
      o += poly([[cx, cy], [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R], [cx + Math.cos(a2) * R, cy + Math.sin(a2) * R]], i % 2 ? k.a : k.b, i % 2 ? 0.18 : 0.1);
    }
    return o;
  },
  cubes: (w, h, k) => {
    let o = ""; const s = 26, ch = s * 0.866;
    for (let row = -1; row * ch * 1.5 < h + s; row++) for (let col = 0; col * s * 1.732 < w + s; col++) {
      const cx = col * s * 1.732 + (row % 2 ? s * 0.866 : 0), cy = row * ch * 1.75;
      const top = [[cx, cy - s], [cx + s * 0.866, cy - s / 2], [cx, cy], [cx - s * 0.866, cy - s / 2]];
      const left = [[cx - s * 0.866, cy - s / 2], [cx, cy], [cx, cy + s], [cx - s * 0.866, cy + s / 2]];
      const right = [[cx + s * 0.866, cy - s / 2], [cx, cy], [cx, cy + s], [cx + s * 0.866, cy + s / 2]];
      const sh = ((col + row * 2) % 4 + 4) % 4;
      o += poly(top, k.a, 0.2 + sh * 0.04) + poly(left, k.b, 0.12 + sh * 0.03) + poly(right, k.a, 0.08 + sh * 0.03);
    }
    return o;
  },
  lowpoly: (w, h, k, r) => {
    let o = ""; const cols = 11, rows = 4;
    const pts: number[][][] = [];
    for (let j = 0; j <= rows; j++) { pts[j] = []; for (let i = 0; i <= cols; i++) pts[j][i] = [(i / cols) * w + (r() - 0.5) * 22 * (i > 0 && i < cols ? 1 : 0), (j / rows) * h + (r() - 0.5) * 20 * (j > 0 && j < rows ? 1 : 0)]; }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const p = pts[j][i], q = pts[j][i + 1], s = pts[j + 1][i], t = pts[j + 1][i + 1];
      o += poly([p, q, s], r() > 0.5 ? k.a : k.b, 0.05 + r() * 0.22) + poly([q, t, s], r() > 0.5 ? k.a : k.b, 0.05 + r() * 0.22);
    }
    return o;
  },
  guilloche: (w, h, k) => {
    let o = ""; const cx = w * 0.7, cy = h / 2;
    for (let m = 0; m < 4; m++) {
      let d = "";
      for (let t = 0; t <= 360; t += 2) {
        const a = (t * Math.PI) / 180, R = Math.min(h * 0.9, 150), rr = R * (0.55 + 0.4 * Math.sin(a * (9 + m)) * 0.35) + m * 6;
        d += (t ? "L" : "M") + n(cx + Math.cos(a) * rr * 1.25) + " " + n(cy + Math.sin(a) * rr * 0.9);
      }
      o += path(d + "Z", "none", m % 2 ? k.b : k.a, 0.8, 0.55);
    }
    for (let m = 0; m < 5; m++) o += ring(cx, cy, 18 + m * 9, k.b, 0.7, 0.4);
    return o;
  },
  islamic: (w, h, k) => {
    let o = ""; const s = 52;
    const star = (cx: number, cy: number, R: number) => {
      const pts: number[][] = [];
      for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 2, rr = i % 2 ? R * 0.62 : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      return `<polygon points="${pts.map((p) => n(p[0]) + "," + n(p[1])).join(" ")}" fill="none" stroke="${k.a}" stroke-width="1" stroke-opacity="0.6"/>`;
    };
    for (let y = s / 2; y < h + s; y += s) for (let x = s / 2 + (w % s); x < w + s; x += s) {
      o += star(x, y, s * 0.46) + path(`M${n(x - s / 2)} ${n(y)} L${n(x)} ${n(y - s / 2)} L${n(x + s / 2)} ${n(y)} L${n(x)} ${n(y + s / 2)} Z`, "none", k.b, 0.7, 0.45);
    }
    return o;
  },
  seigaiha: (w, h, k) => {
    let o = ""; const R = 20;
    for (let row = 0; row * R * 0.5 < h + R; row++) for (let col = -1; col * R * 2 < w + R * 2; col++) {
      const cx = col * R * 2 + (row % 2 ? R : 0), cy = row * R * 0.5 + R;
      for (let i = 4; i >= 1; i--) o += `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n((R * i) / 4)}" fill="${i % 2 ? k.a : "none"}" fill-opacity="0.07" stroke="${k.b}" stroke-width="0.8" stroke-opacity="0.5"/>`;
    }
    return o;
  },
  decofan: (w, h, k) => {
    let o = ""; const R = 64;
    for (let col = 0; col * R < w + R; col++) for (let row = 0; row * R * 0.5 < h + R; row++) {
      const cx = col * R + (row % 2 ? R / 2 : 0), cy = row * R * 0.5 + R * 0.5;
      for (let i = 1; i <= 5; i++) o += path(`M${n(cx - (R * i) / 5)} ${n(cy)} A${n((R * i) / 5)} ${n((R * i) / 5)} 0 0 1 ${n(cx + (R * i) / 5)} ${n(cy)}`, "none", i % 2 ? k.a : k.b, 1, 0.5);
      for (let i = 1; i < 6; i++) { const a = Math.PI + (i * Math.PI) / 6; o += line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, k.b, 0.6, 0.4); }
    }
    return o;
  },
  skyline: (w, h, k, r) => {
    let o = ""; let x = 0;
    while (x < w) { const bw = 14 + r() * 26, bh = h * (0.25 + r() * 0.65); o += rect(x, h - bh, bw - 2, bh, r() > 0.5 ? k.a : k.b, 0.12 + r() * 0.2);
      for (let wy = h - bh + 6; wy < h - 6; wy += 9) for (let wx = x + 4; wx < x + bw - 8; wx += 7) if (r() > 0.55) o += rect(wx, wy, 3, 4, k.a, 0.5);
      x += bw; }
    return o;
  },
  mountains: (w, h, k, r) => {
    let o = "";
    for (let l = 0; l < 4; l++) {
      let d = `M0 ${n(h)}`; let x = 0; const base = h * (0.45 + l * 0.14);
      while (x <= w) { d += ` L${n(x)} ${n(base - r() * h * (0.32 - l * 0.05))}`; x += 26 + r() * 30; }
      o += path(d + ` L${n(w)} ${n(h)} Z`, l % 2 ? k.b : k.a, "none", 0, 0.1 + l * 0.1);
    }
    return o;
  },
  vines: (w, h, k) => {
    let o = "";
    for (let v = 0; v < 3; v++) {
      let d = `M${n(w * (0.55 + v * 0.17))} ${n(h)}`;
      for (let y = h; y > 0; y -= 18) d += ` L${n(w * (0.6 + v * 0.17) + Math.sin(y / 22 + v) * 16)} ${n(y)}`;
      o += path(d, "none", k.a, 1.4, 0.6);
      for (let y = h - 10; y > 6; y -= 22) {
        const x = w * (0.6 + v * 0.17) + Math.sin(y / 22 + v) * 16, dir = (Math.round(y / 22) % 2) * 2 - 1;
        o += path(`M${n(x)} ${n(y)} q${n(dir * 18)} -10 ${n(dir * 26)} 2 q${n(-dir * 14)} 10 ${n(-dir * 26)} -2 Z`, k.b, "none", 0, 0.4);
      }
    }
    return o;
  },
  hatch: (w, h, k) => {
    let o = ""; for (let x = -h; x < w; x += 9) o += line(x, h, x + h, 0, x % 27 === 0 ? k.a : k.b, x % 27 === 0 ? 1.6 : 0.8, 0.55); return o;
  },
  plaid: (w, h, k) => {
    let o = "";
    for (let x = 0; x < w; x += 34) o += rect(x, 0, 12, h, k.a, 0.14) + rect(x + 17, 0, 3, h, k.b, 0.2);
    for (let y = 0; y < h; y += 34) o += rect(0, y, w, 12, k.a, 0.14) + rect(0, y + 17, w, 3, k.b, 0.2);
    return o;
  },
  bauhaus: (w, h, k) => {
    const u = Math.min(h, 120) * 0.5; const x0 = w - u * 6;
    let o = "";
    o += rect(x0, 0, u, u, k.a, 0.9) + circ(x0 + u * 1.5, u * 0.5, u * 0.5, k.b, 0.9);
    o += path(`M${n(x0 + u * 2)} ${n(u)} A${n(u)} ${n(u)} 0 0 1 ${n(x0 + u * 3)} 0 L${n(x0 + u * 3)} ${n(u)} Z`, k.a, "none", 0, 0.8);
    o += poly([[x0 + u * 3, u], [x0 + u * 4, u], [x0 + u * 3.5, 0]], k.b, 0.85) + rect(x0 + u * 4, 0, u, u, k.c, 0.5) + circ(x0 + u * 5.5, u * 0.5, u * 0.5, k.a, 0.55);
    o += circ(x0 + u * 0.5, u * 1.5, u * 0.5, k.c, 0.6) + rect(x0 + u, u, u, u, k.b, 0.7) + path(`M${n(x0 + u * 2)} ${n(u * 2)} A${n(u)} ${n(u)} 0 0 1 ${n(x0 + u * 3)} ${n(u)} L${n(x0 + u * 2)} ${n(u)} Z`, k.a, "none", 0, 0.7);
    return o;
  },
  graph: (w, h, k) => {
    let o = "";
    for (let x = 0; x <= w; x += 14) o += line(x, 0, x, h, k.b, x % 70 === 0 ? 0.9 : 0.4, 0.4);
    for (let y = 0; y <= h; y += 14) o += line(0, y, w, y, k.b, y % 70 === 0 ? 0.9 : 0.4, 0.4);
    o += path(`M0 ${n(h * 0.8)} L${n(w * 0.2)} ${n(h * 0.62)} L${n(w * 0.4)} ${n(h * 0.7)} L${n(w * 0.62)} ${n(h * 0.3)} L${n(w * 0.82)} ${n(h * 0.42)} L${n(w)} ${n(h * 0.12)}`, "none", k.a, 2.2, 0.85);
    return o;
  },
  circuit: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 12; i++) {
      let x = r() * w, y = r() * h; let d = `M${n(x)} ${n(y)}`;
      for (let s = 0; s < 4; s++) { if (s % 2) y += (r() > 0.5 ? 1 : -1) * (14 + r() * 36); else x += (r() > 0.4 ? 1 : -1) * (24 + r() * 60); d += ` L${n(x)} ${n(y)}`; }
      o += path(d, "none", i % 3 ? k.b : k.a, 1.2, 0.6) + ring(x, y, 3.2, k.a, 1.2, 0.8);
    }
    return o;
  },
  brush: (w, h, k) =>
    path(`M${n(w * 0.05)} ${n(h * 0.8)} C${n(w * 0.3)} ${n(h * 0.1)} ${n(w * 0.55)} ${n(h * 1.0)} ${n(w * 0.95)} ${n(h * 0.25)}`, "none", k.a, h * 0.22, 0.28) +
    path(`M${n(w * 0.12)} ${n(h * 0.92)} C${n(w * 0.4)} ${n(h * 0.35)} ${n(w * 0.6)} ${n(h * 1.0)} ${n(w * 0.98)} ${n(h * 0.5)}`, "none", k.b, h * 0.1, 0.32) +
    path(`M${n(w * 0.2)} ${n(h * 0.55)} C${n(w * 0.4)} ${n(h * 0.2)} ${n(w * 0.7)} ${n(h * 0.8)} ${n(w * 0.9)} ${n(h * 0.1)}`, "none", k.a, 2, 0.5),
  pinstripe: (w, h, k) => {
    let o = ""; for (let x = 0; x < w; x += 8) o += line(x, 0, x, h, x % 40 === 0 ? k.a : k.b, x % 40 === 0 ? 2 : 0.8, x % 40 === 0 ? 0.55 : 0.4); return o;
  },
  zigzag: (w, h, k) => {
    let o = "";
    for (let row = 0; row < 7; row++) { let d = `M0 ${n(row * 16 + 8)}`; for (let x = 0; x <= w; x += 14) d += ` L${n(x + 7)} ${n(row * 16 + (x / 14 % 2 ? 2 : 14))}`; o += path(d, "none", row % 2 ? k.b : k.a, 1.6, 0.55); }
    return o;
  },
  rainbow: (w, h, k) => {
    let o = ""; const cx = w * 0.82, cy = h * 1.1;
    for (let i = 8; i >= 1; i--) o += path(`M${n(cx - i * 16)} ${n(cy)} A${n(i * 16)} ${n(i * 16)} 0 0 1 ${n(cx + i * 16)} ${n(cy)} Z`, i % 2 ? k.a : k.b, "none", 0, 0.12 + (i % 4) * 0.07);
    return o;
  },
  sparkle: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, s = 3 + r() * 11;
      o += path(`M${n(x)} ${n(y - s)} Q${n(x)} ${n(y)} ${n(x + s)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y + s)} Q${n(x)} ${n(y)} ${n(x - s)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y - s)} Z`, i % 3 ? k.a : k.b, "none", 0, 0.25 + r() * 0.5);
    }
    return o;
  },
  spiro: (w, h, k) => {
    let o = ""; const cx = w * 0.72, cy = h / 2;
    for (let m = 0; m < 3; m++) {
      let d = ""; const R = Math.min(h * 0.46, 100), rr = 9 + m * 3, dd = 28 + m * 6;
      for (let t = 0; t <= 720; t += 2) { const a = (t * Math.PI) / 180; const x = (R - rr) * Math.cos(a) + dd * Math.cos(((R - rr) / rr) * a), y = (R - rr) * Math.sin(a) - dd * Math.sin(((R - rr) / rr) * a); d += (t ? "L" : "M") + n(cx + x) + " " + n(cy + y); }
      o += path(d, "none", m % 2 ? k.b : k.a, 0.9, 0.55);
    }
    return o;
  },
  mosaic: (w, h, k, r) => {
    let o = ""; const s = 12;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const t = x / w; if (r() < t * 0.85) o += rect(x + 0.5, y + 0.5, s - 1, s - 1, r() > 0.5 ? k.a : k.b, 0.12 + t * 0.5 * r()); }
    return o;
  },
  barcode: (w, h, k, r) => {
    let o = ""; let x = 0;
    while (x < w) { const bw = 1 + Math.floor(r() * 4); o += rect(x, 0, bw, h, k.a, 0.5 + r() * 0.3); x += bw + 1 + Math.floor(r() * 4); }
    return o;
  },
  flow: (w, h, k) => {
    let o = "";
    for (let i = 0; i < 26; i++) {
      const y0 = (i / 26) * h * 1.3 - h * 0.15; let d = "";
      for (let x = 0; x <= w; x += 10) d += (x ? "L" : "M") + n(x) + " " + n(y0 + Math.sin(x / 70 + i * 0.22) * 22 + (x / w) * 30);
      o += path(d, "none", i % 5 === 0 ? k.a : k.b, i % 5 === 0 ? 1.4 : 0.8, 0.5);
    }
    return o;
  },
  petals: (w, h, k) => {
    let o = ""; const cx = w * 0.8, cy = h / 2;
    for (let ring2 = 0; ring2 < 3; ring2++) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 360 + ring2 * 15;
      o += `<ellipse cx="${n(cx)}" cy="${n(cy - 30 - ring2 * 12)}" rx="${8 + ring2 * 3}" ry="${28 + ring2 * 12}" transform="rotate(${n(a)} ${n(cx)} ${n(cy)})" fill="${ring2 % 2 ? k.b : k.a}" fill-opacity="${0.1 + ring2 * 0.05}" stroke="${k.a}" stroke-opacity="0.4" stroke-width="0.8"/>`;
    }
    return o + circ(cx, cy, 6, k.a, 0.8);
  },
  mashrabiya: (w, h, k) => {
    let o = ""; const s = 30;
    for (let y = 0; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
      o += path(`M${n(x)} ${n(y - s / 2)} L${n(x + s / 2)} ${n(y)} L${n(x)} ${n(y + s / 2)} L${n(x - s / 2)} ${n(y)} Z`, "none", k.a, 1, 0.5) + ring(x, y, s * 0.18, k.b, 0.8, 0.5) + circ(x + s / 2, y + s / 2, 1.6, k.a, 0.6);
    }
    return o;
  },
  crosshatch: (w, h, k) => {
    let o = ""; for (let x = -h; x < w; x += 10) o += line(x, h, x + h, 0, k.b, 0.6, 0.45) + line(x, 0, x + h, h, k.b, 0.6, 0.45);
    o += rect(w * 0.7, 0, w * 0.3, h, k.a, 0.1); return o;
  },
  confetti: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, a = r() * 180, c = [k.a, k.b, k.c][i % 3]; o += `<rect x="${n(x)}" y="${n(y)}" width="${n(4 + r() * 8)}" height="${n(2 + r() * 3)}" rx="1" transform="rotate(${n(a)} ${n(x)} ${n(y)})" fill="${c}" fill-opacity="${n(0.35 + r() * 0.5)}"/>`; }
    return o;
  },
  capsules: (w, h, k) => {
    let o = "";
    for (let row = 0; row < 5; row++) { let x = (row % 2) * 30; while (x < w) { const cw = 34 + ((x * 7 + row * 13) % 5) * 12; o += `<rect x="${n(x)}" y="${n(row * 18 + 4)}" width="${n(cw)}" height="11" rx="5.5" fill="${(x + row) % 3 ? k.b : k.a}" fill-opacity="${n(0.15 + ((x + row * 5) % 4) * 0.1)}"/>`; x += cw + 10; } }
    return o;
  },
  scales: (w, h, k) => {
    let o = ""; const R = 12;
    for (let row = 0; row * R < h + R; row++) for (let col = -1; col * R * 2 < w + R * 2; col++) o += `<circle cx="${n(col * R * 2 + (row % 2 ? R : 0))}" cy="${n(row * R)}" r="${R}" fill="${(row + col) % 3 === 0 ? k.a : "none"}" fill-opacity="0.12" stroke="${k.b}" stroke-width="0.9" stroke-opacity="0.55"/>`;
    return o;
  },
  swirl: (w, h, k) => {
    let o = ""; const cx = w * 0.8, cy = h / 2;
    for (let m = 0; m < 3; m++) { let d = ""; for (let t = 0; t <= 540; t += 4) { const a = ((t + m * 120) * Math.PI) / 180, rr = 4 + t * 0.19; d += (t ? "L" : "M") + n(cx + Math.cos(a) * rr * 1.2) + " " + n(cy + Math.sin(a) * rr * 0.85); } o += path(d, "none", m % 2 ? k.b : k.a, 1.3, 0.55); }
    return o;
  },
  blueprint: (w, h, k) => {
    let o = "";
    for (let x = 0; x <= w; x += 20) o += line(x, 0, x, h, k.b, 0.5, 0.35);
    for (let y = 0; y <= h; y += 20) o += line(0, y, w, y, k.b, 0.5, 0.35);
    o += ring(w * 0.75, h * 0.5, h * 0.36, k.a, 1.2, 0.7) + ring(w * 0.75, h * 0.5, h * 0.2, k.a, 0.8, 0.6) + line(w * 0.75 - h * 0.45, h * 0.5, w * 0.75 + h * 0.45, h * 0.5, k.a, 0.8, 0.6) + line(w * 0.75, 0, w * 0.75, h, k.a, 0.8, 0.6);
    for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) o += line(x - 6, y, x + 6, y, k.a, 1, 0.8) + line(x, y - 6, x, y + 6, k.a, 1, 0.8);
    return o;
  },
  bars: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 18; i++) { const bh = h * (0.15 + r() * 0.8) * (0.4 + i / 30); o += rect(w * 0.3 + i * ((w * 0.7) / 18), h - bh, (w * 0.7) / 18 - 4, bh, i % 4 === 3 ? k.a : k.b, i % 4 === 3 ? 0.65 : 0.3); }
    return o;
  },
  weave: (w, h, k) => {
    let o = ""; const s = 18;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const over = ((x / s) + (y / s)) % 2 === 0; o += over ? rect(x + 1, y + 4, s - 2, s - 8, k.a, 0.3) : rect(x + 4, y + 1, s - 8, s - 2, k.b, 0.3); }
    return o;
  },
  truchet: (w, h, k, r) => {
    let o = ""; const s = 26;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const f = r() > 0.5;
      o += f ? path(`M${n(x)} ${n(y + s / 2)} A${n(s / 2)} ${n(s / 2)} 0 0 0 ${n(x + s / 2)} ${n(y)} M${n(x + s / 2)} ${n(y + s)} A${n(s / 2)} ${n(s / 2)} 0 0 0 ${n(x + s)} ${n(y + s / 2)}`, "none", k.a, 1.6, 0.55)
        : path(`M${n(x + s / 2)} ${n(y)} A${n(s / 2)} ${n(s / 2)} 0 0 0 ${n(x + s)} ${n(y + s / 2)} M${n(x)} ${n(y + s / 2)} A${n(s / 2)} ${n(s / 2)} 0 0 0 ${n(x + s / 2)} ${n(y + s)}`, "none", k.b, 1.6, 0.55);
    }
    return o;
  },
  starburst: (w, h, k) => {
    let o = ""; const cx = w * 0.78, cy = h / 2;
    for (const [pts, R, op] of [[24, h * 0.52, 0.18], [16, h * 0.4, 0.3], [12, h * 0.26, 0.5]] as const) {
      const p: number[][] = [];
      for (let i = 0; i < pts * 2; i++) { const a = (i * Math.PI) / pts, rr = i % 2 ? R * 0.78 : R; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      o += poly(p, k.a, op);
    }
    return o + ring(cx, cy, h * 0.14, k.b, 1.4, 0.8);
  },
  risingsun: (w, h, k) => {
    let o = ""; const cx = w * 0.8, cy = h * 0.92;
    for (let i = 5; i >= 1; i--) o += path(`M${n(cx - i * 24)} ${n(cy)} A${n(i * 24)} ${n(i * 24)} 0 0 1 ${n(cx + i * 24)} ${n(cy)} Z`, i % 2 ? k.a : k.b, "none", 0, 0.1 + (6 - i) * 0.07);
    for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; o += line(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140, cx + Math.cos(a) * 260, cy + Math.sin(a) * 260, k.a, 1.4, 0.35); }
    return o + rect(0, cy, w, h - cy, k.b, 0.2);
  },
  checker: (w, h, k) => {
    let o = ""; const s = 14;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) if ((x / s + y / s) % 2 === 0) o += rect(x, y, s, s, x / w > 0.4 ? k.a : k.b, 0.12 + (x / w) * 0.3);
    return o;
  },
  bubbles: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 22; i++) { const rr = 4 + r() * 22, x = w * (0.3 + r() * 0.7), y = r() * h; o += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr)}" fill="${i % 2 ? k.a : "none"}" fill-opacity="0.14" stroke="${k.b}" stroke-width="1" stroke-opacity="0.55"/>` + circ(x - rr * 0.3, y - rr * 0.3, rr * 0.14, k.c, 0.7); }
    return o;
  },
  papercut: (w, h, k) => {
    let o = "";
    for (let l = 0; l < 5; l++) { let d = `M0 ${n(h)} L0 ${n(h * (0.3 + l * 0.12))}`; for (let x = 0; x <= w; x += 20) d += ` L${n(x)} ${n(h * (0.3 + l * 0.12) + Math.sin(x / (40 + l * 12) + l * 1.7) * (10 + l * 2))}`; o += path(d + ` L${n(w)} ${n(h)} Z`, l % 2 ? k.b : k.a, "none", 0, 0.13 + l * 0.05); }
    return o;
  },
  ribbons: (w, h, k) => {
    let o = "";
    for (let i = 0; i < 4; i++) { const y = h * (0.2 + i * 0.2); o += path(`M0 ${n(y)} C${n(w * 0.3)} ${n(y - 50)} ${n(w * 0.55)} ${n(y + 60)} ${n(w)} ${n(y - 20)} L${n(w)} ${n(y + 14)} C${n(w * 0.55)} ${n(y + 94)} ${n(w * 0.3)} ${n(y - 16)} 0 ${n(y + 14)} Z`, i % 2 ? k.b : k.a, "none", 0, 0.16 + i * 0.07); }
    return o;
  },
  stipple: (w, h, k, r) => {
    let o = "";
    for (let i = 0; i < 380; i++) { const t = Math.pow(r(), 0.6), x = w * (0.2 + 0.8 * t), y = r() * h; o += circ(x, y, 0.6 + r() * 1.4, r() > 0.3 ? k.a : k.b, 0.25 + t * 0.5); }
    return o;
  },
  sphere: (w, h, k) => {
    let o = ""; const cx = w * 0.8, cy = h / 2, R = Math.min(h * 0.46, 110);
    o += ring(cx, cy, R, k.a, 1.4, 0.7);
    for (let i = 1; i < 6; i++) o += `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n((R * i) / 6)}" ry="${n(R)}" fill="none" stroke="${k.b}" stroke-width="0.8" stroke-opacity="0.55"/>` + `<ellipse cx="${n(cx)}" cy="${n(cy + (R * (i - 3)) / 3.4)}" rx="${n(Math.sqrt(Math.max(0, R * R - Math.pow((R * (i - 3)) / 3.4, 2))))}" ry="${n(R * 0.16)}" fill="none" stroke="${k.b}" stroke-width="0.8" stroke-opacity="0.55"/>`;
    return o;
  },
  helix: (w, h, k) => {
    let o = ""; let d1 = "", d2 = "";
    for (let x = 0; x <= w; x += 6) { const y1 = h / 2 + Math.sin(x / 26) * h * 0.32, y2 = h / 2 - Math.sin(x / 26) * h * 0.32; d1 += (x ? "L" : "M") + n(x) + " " + n(y1); d2 += (x ? "L" : "M") + n(x) + " " + n(y2); if (x % 18 === 0) o += line(x, y1, x, y2, k.b, 1, 0.4); }
    return path(d1, "none", k.a, 2, 0.7) + path(d2, "none", k.b, 2, 0.7) + o;
  },
};

export type ArtProps = {
  id: ArtId;
  w: number;
  h: number;
  /** Strong, second and faint colours (already chosen to sit on the zone behind). */
  a: string;
  b: string;
  c?: string;
  /** Thin the art out toward one side so the words beside it stay clean. */
  fade?: "start" | "end" | "bottom" | "top" | "none";
  rtl?: boolean;
  style?: CSSProperties;
  seed?: number;
  gain?: number;
};

let maskSeq = 0;
export function Art({ id, w, h, a, b, c, fade = "none", rtl = false, style, seed = 7, gain = 1.9 }: ArtProps) {
  const r = seeded(seed + id.length * 31);
  // Motifs are drawn at a polite opacity; the gain lifts every stroke and fill together so a zone's art reads.
  // One number a drawing, so the ids of the designs that were here before stay what they were.
  const seq = (maskSeq = (maskSeq + 1) % 100000);
  const uid = `art-u${seq}`;
  const body = D[id](w, h, { a, b, c: c ?? b }, r, uid).replace(/(fill|stroke)-opacity="([\d.]+)"/g, (_m, k: string, v: string) => `${k}-opacity="${Math.min(1, Number(v) * gain).toFixed(2)}"`);
  const mid = `art-m${seq}`;
  // The whole drawing is mirrored for a right-to-left page, so the fade is written for left-to-right.
  const startIsLeft = true;
  const grad =
    fade === "start" ? { x1: startIsLeft ? 0 : 1, x2: startIsLeft ? 1 : 0, y1: 0, y2: 0 } :
    fade === "end" ? { x1: startIsLeft ? 1 : 0, x2: startIsLeft ? 0 : 1, y1: 0, y2: 0 } :
    fade === "bottom" ? { x1: 0, x2: 0, y1: 0, y2: 1 } : fade === "top" ? { x1: 0, x2: 0, y1: 1, y2: 0 } : null;
  const html =
    (grad ? `<defs><linearGradient id="${mid}-g" x1="${grad.x1}" y1="${grad.y1}" x2="${grad.x2}" y2="${grad.y2}"><stop offset="0" stop-color="#000"/><stop offset="0.55" stop-color="#555"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#${mid}-g)"/></mask></defs><g mask="url(#${mid})">` : "<g>") +
    body + "</g>";
  const flip = rtl ? { transform: "scaleX(-1)" } : null;
  return (
    <svg data-layer aria-hidden width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", pointerEvents: "none", ...flip, ...style }} dangerouslySetInnerHTML={{ __html: html }} />
  );
}
