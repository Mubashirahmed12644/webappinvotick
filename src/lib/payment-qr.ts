/**
 * "Scan to pay" — the business's own bank / wallet QR, drawn clean from the text the app decoded.
 *
 * The app reads the QR the business imported and keeps only its TEXT; every surface draws a new code from it, so no
 * picture is stored (invariant 7). The page (PaymentQr.tsx) and the "Save QR" PNG on the share page use the one
 * geometry below, so the saved picture is the printed one.
 *
 * Every style: black on white, a 4-module quiet zone, error correction Q, finder patterns solid.
 *  - classic: square modules;
 *  - rounded: rounded modules and eyes;
 *  - dots:    round dots, solid square eyes;
 *  - framed:  classic inside a black rounded frame with the label in white on the frame's bottom band.
 *
 * The text is payment data: it is never logged and never sent with an event.
 */
import { create as createQr } from "qrcode";

export const PAYMENT_QR_STYLES = ["classic", "rounded", "dots", "framed"] as const;
export type PaymentQrStyle = (typeof PAYMENT_QR_STYLES)[number];

/** What a document carries. Absent = not printed (the app omits it: not Premium, no QR, or switched off). */
export type PaymentQr = { data: string; style: string };

/** White margin round the code, in modules. */
const QUIET = 4;

type Matrix = { n: number; dark: (x: number, y: number) => boolean };

function matrixOf(text: string): Matrix | null {
  try {
    const { modules } = createQr(text, { errorCorrectionLevel: "Q" });
    const n = modules.size;
    const cells = modules.data;
    return { n, dark: (x, y) => x >= 0 && y >= 0 && x < n && y < n && !!cells[y * n + x] };
  } catch {
    return null;
  }
}

/**
 * The document's QR as it will be drawn, or null when it has none or the text cannot be encoded. An unknown style (a
 * newer app's) is drawn classic. Null keeps everything as it was, the Invotick footer QR included.
 */
export function paymentQrOf(doc: { paymentQr?: PaymentQr | null } | null | undefined): { data: string; style: PaymentQrStyle } | null {
  const qr = doc?.paymentQr;
  if (!qr || typeof qr.data !== "string" || !qr.data) return null;
  if (!matrixOf(qr.data)) return null;
  const style = (PAYMENT_QR_STYLES as readonly string[]).includes(qr.style) ? (qr.style as PaymentQrStyle) : "classic";
  return { data: qr.data, style };
}

export type QrShape = { d: string; fill: "#000000" | "#ffffff"; evenOdd?: boolean };

export type PaymentQrArt = {
  /** The whole picture, in module units. */
  width: number;
  height: number;
  /** Modules along one side of the code itself. */
  modules: number;
  shapes: QrShape[];
  /** The framed style's words on its bottom band; absent for the others, whose label stands under the picture. */
  label?: { text: string; x: number; y: number; size: number; maxWidth: number; squeeze: boolean };
};

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** A rectangle with its own radius at each corner: top-left, top-right, bottom-right, bottom-left. */
function rrect(x: number, y: number, w: number, h: number, tl: number, tr = tl, br = tl, bl = tl): string {
  const arc = (r: number, ex: number, ey: number) => (r ? `A${r3(r)} ${r3(r)} 0 0 1 ${r3(ex)} ${r3(ey)}` : "");
  return (
    `M${r3(x + tl)} ${r3(y)}H${r3(x + w - tr)}${arc(tr, x + w, y + tr)}` +
    `V${r3(y + h - br)}${arc(br, x + w - br, y + h)}` +
    `H${r3(x + bl)}${arc(bl, x, y + h - bl)}` +
    `V${r3(y + tl)}${arc(tl, x + tl, y)}Z`
  );
}

const inFinder = (n: number, x: number, y: number) =>
  (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);

/** The three eyes, solid: a ring one module thick round a 3 × 3 centre. */
function eyes(n: number, ox: number, oy: number, rounded: boolean): QrShape[] {
  const [outer, inner, core] = rounded ? [2, 1.2, 0.9] : [0, 0, 0];
  let ring = "";
  let centre = "";
  for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    ring += rrect(ox + x, oy + y, 7, 7, outer) + rrect(ox + x + 1, oy + y + 1, 5, 5, inner);
    centre += rrect(ox + x + 2, oy + y + 2, 3, 3, core);
  }
  return [
    { d: ring, fill: "#000000", evenOdd: true },
    { d: centre, fill: "#000000" },
  ];
}

/** Every dark module outside the eyes, with the code's top-left module at (ox, oy). */
function body(m: Matrix, ox: number, oy: number, style: PaymentQrStyle): string {
  const { n } = m;
  const on = (x: number, y: number) => m.dark(x, y) && !inFinder(n, x, y);
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!on(x, y)) continue;
      if (style === "dots") {
        const r = 0.46;
        d += `M${r3(ox + x + 0.5 - r)} ${r3(oy + y + 0.5)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
      } else if (style === "rounded") {
        // A corner is round only where both neighbours that touch it are light, so runs of modules stay joined.
        const up = on(x, y - 1), down = on(x, y + 1), left = on(x - 1, y), right = on(x + 1, y);
        d += rrect(ox + x, oy + y, 1, 1, !up && !left ? 0.5 : 0, !up && !right ? 0.5 : 0, !down && !right ? 0.5 : 0, !down && !left ? 0.5 : 0);
      } else {
        // Classic: one rectangle per run of a row, so no hairline shows between neighbours.
        let w = 1;
        while (on(x + w, y)) w++;
        d += `M${ox + x} ${oy + y}h${w}v1h${-w}Z`;
        x += w;
      }
    }
  }
  return d;
}

/**
 * An advance in em, roughly: joined Arabic-script letters about 0.45, Latin and Cyrillic bold about 0.6, Thai, Lao
 * and Burmese a little more, the other scripts up to one. Vowel marks that sit on a letter take no width.
 */
const emOf = (text: string) =>
  [...text.replace(/\p{Mn}/gu, "")].reduce((sum, ch) => {
    const c = ch.codePointAt(0)!;
    const narrow = c >= 0x0600 && c <= 0x06ff; // Arabic script
    const latinWide = (c >= 0x0e00 && c <= 0x0eff) || (c >= 0x1000 && c <= 0x109f); // Thai, Lao, Burmese
    return sum + (narrow ? 0.45 : latinWide ? 0.65 : c >= 0x0900 ? 0.95 : 0.6);
  }, 0);

/** The picture of a QR in module units. [label] is used by the framed style only. */
export function paymentQrArt(qr: { data: string; style: PaymentQrStyle }, label: string): PaymentQrArt | null {
  const m = matrixOf(qr.data);
  if (!m) return null;
  const box = m.n + 2 * QUIET;
  const framed = qr.style === "framed";
  const border = framed ? r3(box * 0.045) : 0;
  const band = framed ? r3(box * 0.17) : 0;
  const width = r3(box + 2 * border);
  const height = r3(box + border + (framed ? band : 0));
  const ox = border + QUIET;
  const shapes: QrShape[] = [];
  if (framed) {
    shapes.push({ d: rrect(0, 0, width, height, box * 0.09), fill: "#000000" });
    shapes.push({ d: rrect(border, border, box, box, box * 0.05), fill: "#ffffff" });
  } else {
    shapes.push({ d: `M0 0H${width}V${height}H0Z`, fill: "#ffffff" });
  }
  shapes.push({ d: body(m, ox, ox, qr.style), fill: "#000000" });
  shapes.push(...eyes(m.n, ox, ox, qr.style === "rounded"));
  if (!framed) return { width, height, modules: m.n, shapes };
  const maxWidth = r3(width - 2.5 * border);
  const em = Math.max(emOf(label), 1);
  const size = r3(Math.min(band * 0.6, Math.max(band * 0.34, maxWidth / em)));
  return {
    width,
    height,
    modules: m.n,
    shapes,
    label: { text: label, x: r3(width / 2), y: r3(border + box + (band - border) / 2 + border / 2), size, maxWidth, squeeze: em * size > maxWidth },
  };
}

/**
 * How many sheet px one module is drawn at. The code itself (without its white margin) is at least 118 px on the
 * 794 px A4 sheet, which is 3.1 cm on paper; a long text has many modules, so its code grows, up to 200 px.
 */
export function paymentQrModulePx(modules: number): number {
  return Math.min(200, Math.max(118, modules * 1.5)) / modules;
}

/** The saved picture: white, the art on it with a margin, big enough to be read back from a gallery. */
export function drawPaymentQr(canvas: HTMLCanvasElement, art: PaymentQrArt): boolean {
  // The plain styles carry their quiet zone inside the art; the frame needs white round it too.
  const margin = art.label ? QUIET / 2 : 0;
  const unit = Math.max(8, Math.ceil(1080 / (art.width + 2 * margin)));
  canvas.width = Math.ceil((art.width + 2 * margin) * unit);
  canvas.height = Math.ceil((art.height + 2 * margin) * unit);
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(unit, 0, 0, unit, margin * unit, margin * unit);
  for (const s of art.shapes) {
    ctx.fillStyle = s.fill;
    ctx.fill(new Path2D(s.d), s.evenOdd ? "evenodd" : "nonzero");
  }
  if (art.label) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${art.label.size}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(art.label.text, art.label.x, art.label.y, art.label.maxWidth);
  }
  return true;
}
