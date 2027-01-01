/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from "react";
import type { InvoiceRenderData, RenderItem } from "@/lib/data";
import { discountTypeOf } from "@/lib/discount-type";
import { formatBalanceDue, formatMoney, formatDate, formatFixed2, formatPercent } from "@/lib/format";
import { documentDir, documentLabelsFor, documentLanguage, labelSeparator, type DocumentLanguage } from "@/lib/document-language";
import { imageProxyUrl } from "@/lib/image";
import { LABELS, type InvoiceLabels } from "@/lib/invoice-labels";
import { footerMode } from "@/lib/invotick-footer";
import type { FooterSkin } from "./InvoiceDocument";
import type { FlowPiece } from "@/lib/paginate-text";
import { DENSITY } from "@/lib/invoice-templates/resolve";
import type { FontKey, ResolvedTemplate, TemplateTokens } from "@/lib/invoice-templates/types";
import { contrast, deepenAccent, inkOn, isLight, mix, readableOn, tint } from "@/lib/invoice-templates/colors";
import { SummaryLeftFitted, type MovedText } from "./SummaryLeftFitted";
import { PREMIUM_MIN_FIT, PREMIUM_SPACE, TYPE } from "@/lib/invoice-templates/type-scale";
import { GeneratedLogo } from "./GeneratedLogo";
import { UploadedLogo } from "./UploadedLogo";
import { RAIL_W, SPINE_W, renderCompose, secondColor } from "./ComposeLayout";
import { userLayersOf } from "@/lib/invoice-templates/userLayers";
import { paymentQrOf } from "@/lib/payment-qr";
import { GOLD, regalColors } from "@/lib/invoice-templates/regal";
import { PREMIUM } from "./premium";

/**
 * The catalogue's layout engines (src/lib/invoice-templates). One component, eleven arrangements of the same
 * sections — header, parties, items, totals — driven by a template's tokens and a density.
 *
 * It keeps every contract the paging frame (A4PagedFrame) relies on, so pagination, the moved-text pages, the
 * stamp/signature overlays and printing work for every template exactly as they do for today's look:
 *  - one `tbody tr` per line (`data-sn` = its number) plus blank padding rows only where the template asks;
 *  - `hideSummary` leaves out everything after the table; `data-totals` marks the totals box and
 *    `data-total-row` / `data-total-label` its rows; the payment/terms text is SummaryLeftFitted, beside it;
 *  - `continuation` draws the moved text on fixed `FLOW` lines; `continued` (page 2+) draws a compact header
 *    instead of the full masthead — the frame measures that page shape separately.
 *
 * Rules every engine keeps (the audit in scripts/template-audit checks them):
 *  - no fixed height on anything holding text; a long name wraps, it never runs into its neighbour;
 *  - money and identifiers never wrap and never cut: they keep one line and shrink to fit their column;
 *  - column widths come from the WHOLE document's lines (`allItems`), so every page has the same columns;
 *  - only logical start/end, so a right-to-left page mirrors; no letter-spacing on joined scripts;
 *  - every text colour is checked against what it sits on (readableOn), whatever colour the template has.
 */

export const T_FLOW = { lineHeight: 20, headingHeight: 24, sectionGap: 16 } as const;
const BLANK_ROW_H = 28; // = ITEM_ROW_MIN_H: the frame pads with this height, so a blank row is exactly it
const SHEET_W = 794;

const FONTS: Record<FontKey, string> = {
  sans: 'var(--font-nunito), "Nunito", ui-sans-serif, system-ui, "Noto Sans", "Noto Sans Arabic", "Noto Naskh Arabic", "Noto Sans Devanagari", "Noto Sans Myanmar", "Noto Sans Thai", "Noto Sans SC", sans-serif',
  geist: '"Geist", var(--font-nunito), "Nunito", ui-sans-serif, system-ui, "Noto Sans", "Noto Sans Arabic", "Noto Naskh Arabic", "Noto Sans Devanagari", "Noto Sans Myanmar", "Noto Sans Thai", "Noto Sans SC", sans-serif',
  serif: '"Noto Serif", Georgia, "Times New Roman", "Noto Naskh Arabic", "Noto Serif Devanagari", "Noto Serif Myanmar", "Noto Serif Thai", "Noto Serif SC", serif',
  mono: '"Geist Mono", ui-monospace, "SF Mono", Menlo, "Roboto Mono", "Noto Sans Mono", "Noto Sans Arabic", "Noto Sans Devanagari", "Noto Sans Myanmar", "Noto Sans Thai", "Noto Sans SC", monospace',
  book: '"Invotick Serif", Georgia, "Times New Roman", "Noto Naskh Arabic", "Noto Serif Devanagari", "Noto Serif Myanmar", "Noto Serif Thai", "Noto Serif SC", serif',
  poster: '"Invotick Poster", "Roboto Condensed", "Arial Narrow", "Noto Sans", "Noto Sans Arabic", "Noto Sans Devanagari", "Noto Sans Myanmar", "Noto Sans Thai", "Noto Sans SC", sans-serif',
};
/** Average advance of a bold figure, in em: wide enough that an estimate never comes out narrower than the text. */
const CHAR_EM = 0.62;
/** Languages whose letters join or carry marks: letter-spacing breaks them, so they get none. */
const NO_TRACKING: ReadonlySet<DocumentLanguage> = new Set(["ar", "fa", "ur", "hi", "my", "th", "zh"]);

/** A catalogue design's side margin. Regalia keeps one margin for everything, and it is the footer's. */
const marginOf = (tpl: ResolvedTemplate): number =>
  PREMIUM[tpl.entry.compose?.header ?? ""]?.padX ?? (tpl.entry.compose?.header === "regal" ? 32 : tpl.density === "compact" ? 34 : 40);

/** The footer band stands this far in from the sheet's edges before a design says otherwise. */
const FOOTER_SIDE = 32;

/** A closing line of thanks, in the languages the app and its documents speak. */
const THANKS = /thank|merci|obrigad|gracias|شكر|شکریہ|धन्यवाद|ধন্যবাদ|terima kasih|asante|谢谢|ขอบคุณ|ကျေးဇူး/i;

/** True where the business's own footer already says thank you, so the design's sign-off does not say it again. */
export function footerSaysThanks(data: Props["data"]): boolean {
  return footerMode(data) === "own" && THANKS.test(data.ownFooter?.message ?? "");
}

/**
 * The business's own footer as this design draws it: the design's colours and faces, standing on the design's margins.
 * The designs with a page of their own name their colours (premium/); the rest follow the zone their header is in.
 */
export function designFooterSkin(tpl: ResolvedTemplate, data: Props["data"]): FooterSkin | null {
  const cs = tpl.entry.layoutId === "compose" ? tpl.entry.compose : null;
  if (!cs) return null;
  const tk = tpl.tokens;
  const premium = PREMIUM[cs.header];
  const padX = marginOf(tpl);
  const start = Math.max(0, padX + (cs.header === "spine" ? SPINE_W : 0) - FOOTER_SIDE);
  const end = Math.max(0, padX - FOOTER_SIDE);
  const rtl = documentDir(data.language) === "rtl";
  // Mono is a Latin face: a right-to-left footer is headed in the page's own.
  const place = { font: FONTS[tk.font], headFont: FONTS[rtl && tk.headingFont === "mono" ? tk.font : tk.headingFont ?? tk.font], left: rtl ? end : start, right: rtl ? start : end };
  const dark = "linear-gradient(to right, transparent, rgba(255,255,255,0.3) 20%, rgba(255,255,255,0.3) 80%, transparent)";
  const accent = deepenAccent(tk.accent, tk.ink);
  const light = (line: string) => `linear-gradient(to right, transparent, ${tint(line, 0.35, tk.paper)} 20%, ${tint(line, 0.35, tk.paper)} 80%, transparent)`;

  if (premium) {
    const skin = premium.footerSkin(tk);
    return { ...place, sep: skin.kind === "rule" ? light(skin.line) : dark, ...skin };
  }
  if (cs.header === "regal") {
    return { ...place, sep: dark, band: regalColors(accent).footer, line: GOLD.mid, title: GOLD.light, text: "#D8D4EE", link: "#FFFFFF" };
  }

  const second = secondColor(cs.palette, accent);
  const radius = Math.min(tk.radius, 14);
  const muted = readableOn(tk.muted, tk.paper, 4.6);
  if (cs.zone === "accent") {
    const on = inkOn(accent, tk.ink);
    const line = contrast(second, accent) >= 1.5 ? second : mix(accent, "#ffffff", 0.55);
    return { ...place, radius, sep: dark, band: accent, line, title: on, text: on, link: on };
  }
  if (cs.zone === "deep") {
    const band = mix(accent, "#06080f", 0.8);
    const hi = readableOn(cs.palette === "gold" ? "#D9B65C" : mix(accent, "#ffffff", 0.45), band, 4.6);
    return { ...place, radius, sep: dark, band, line: contrast(second, band) >= 2 ? second : hi, title: "#ffffff", text: readableOn("#cfd5e0", band, 4.6), link: hi };
  }
  if (cs.zone === "soft") {
    const band = tint(accent, 0.1, tk.paper);
    return { ...place, radius, sep: light(accent), band, line: accent, title: readableOn(accent, band, 4.6), text: readableOn(muted, band, 4.6), link: readableOn(tk.ink, band, 4.6) };
  }
  return { ...place, kind: "rule", sep: light(accent), band: "transparent", line: accent, title: readableOn(accent, tk.paper, 4.6), text: muted, link: readableOn(tk.ink, tk.paper, 4.6) };
}

type Props = {
  data: InvoiceRenderData;
  tpl: ResolvedTemplate;
  qrDataUrl?: string | null;
  hideFooter?: boolean;
  hideSummary?: boolean;
  hideStamp?: boolean;
  hideSignature?: boolean;
  padRows?: number;
  labels?: InvoiceLabels;
  dir?: "ltr" | "rtl";
  movedText?: MovedText;
  onMovedText?: (m: MovedText) => void;
  continuation?: FlowPiece<keyof MovedText>[];
  continued?: boolean;
  allItems?: RenderItem[];
  footer?: ReactNode;
};

/** The size at which `text` fits `width` px, never above `base`. Money and ids shrink; they never wrap or cut. */
/** Nothing on the page is drawn smaller than this (sheet px): the audit's floor for print legibility. */
const MIN_PX = TYPE.floor;
function fit(text: string, width: number, base: number): number {
  const need = Math.max(1, text.length) * base * CHAR_EM;
  return need <= width ? base : Math.max(Math.min(base, MIN_PX), base * 0.55, Math.floor((width / (text.length * CHAR_EM)) * 10) / 10);
}

/**
 * The catalogue design, plus the person's own Header and Background when they chose any (userLayers.ts). With neither chosen this is
 * the design itself, untouched. With one, the design keeps its paper colour on THIS wrapper and draws transparent, so the page
 * wash can sit between the paper and the content; the header strip is an ordinary block above the masthead of page 1, so the
 * paging frame measures it with everything else. Neither layer has text on it.
 */
export function TemplateDocument(p: Props) {
  const layers = userLayersOf(p.data, p.tpl.tokens, imageProxyUrl);
  if (!layers) return <TemplateDocumentBody {...p} />;
  const page1 = !p.continued && !p.continuation;
  return (
    <div data-user-layers style={{ background: p.tpl.tokens.paper, position: "relative", display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0, isolation: "isolate" }}>
      {layers.page && (
        <div aria-hidden data-layer data-user-page={layers.page.kind} style={{ position: "absolute", top: 0, insetInline: 0, bottom: -400, zIndex: -1, pointerEvents: "none", opacity: layers.page.opacity,
          ...(layers.page.kind === "fill" ? { background: layers.page.css } : { backgroundImage: `url("${layers.page.url}")`, backgroundSize: "cover", backgroundPosition: "center" }) }} />
      )}
      {page1 && layers.header && (
        <div aria-hidden data-layer data-user-header={layers.header.kind} style={{ flex: "none", height: layers.header.height, width: "100%",
          ...(layers.header.kind === "fill" ? { background: layers.header.css } : { backgroundImage: `url("${layers.header.url}")`, backgroundSize: "cover", backgroundPosition: "center 30%" }) }} />
      )}
      <TemplateDocumentBody {...p} paperless />
    </div>
  );
}

function TemplateDocumentBody(p: Props & { paperless?: boolean }) {
  const { data, tpl, hideSummary, hideStamp, hideSignature, continuation, continued } = p;
  const tk: TemplateTokens = tpl.tokens;
  const layout = tpl.entry.layoutId;
  const D = DENSITY[tpl.density];
  const f = (n: number) => Math.max(TYPE.floor, Math.round(n * D.font * 10) / 10);
  // The gaps give back the height the type floor takes, so a normal invoice stays on its one page.
  const s = (n: number) => Math.round(n * D.space * PREMIUM_SPACE * 10) / 10;

  const isEstimate = data.documentType === "ESTIMATE";
  const lang = documentLanguage(data.language);
  const labels = p.labels ?? documentLabelsFor(data);
  const sep = labelSeparator(lang);
  const dir = p.dir ?? documentDir(data.language);
  const rtl = dir === "rtl";
  const iso = (v: string) => (rtl ? `⁨${v}⁩` : v);
  const tracking = (em: number) => (NO_TRACKING.has(lang) || rtl ? 0 : em);
  const upper = (on: boolean): CSSProperties["textTransform"] => (on ? "uppercase" : "none");
  const cur = data.currency;
  const money = (n: number) => formatMoney(n, cur, lang);
  const t = data.toggles;
  const hasTax = data.taxAmount !== 0 || data.items.some((it) => it.taxRate !== 0);
  const totalLabel = hasTax && labels.totalWithTax ? labels.totalWithTax : labels.total;

  // ── Colour ──
  const paper = tk.paper;
  const ink = tk.ink;
  // A colour that carries white text must carry it at 4.5:1 — a bright brand colour is deepened just enough.
  // See deepenAccent.
  const deepen = (c: string) => deepenAccent(c, ink);
  const accent = deepen(tk.accent);
  const accent2 = tk.accent2 ?? accent;
  // Accent text also sits on the accent's own tints (cards, totals), so it is judged against the deepest one.
  const accentText = readableOn(accent, tint(accent, 0.14, paper), 4.6);
  const muted = readableOn(tk.muted, paper, 4.6);
  const headerBg = tk.headerBg ? deepen(tk.headerBg) : accent;
  const headerInk = inkOn(headerBg, ink);
  const headerMuted = readableOn(headerInk === "#ffffff" ? "#dfe3ea" : tk.muted, headerBg, 4.6);
  const headerAccent = contrast(accent, headerBg) >= 3 ? accent : headerInk;
  const soft = tint(accent, 0.07, paper);
  const softer = tint(accent, 0.04, paper);
  const line = tint(ink, 0.14, paper);
  const font = FONTS[tk.font];
  // A Premium design headed in mono: mono is a Latin face, and its fallback spaces other scripts' words apart,
  // so a right-to-left or non-Latin invoice takes the page's own face for its headings.
  const latinMono = layout === "compose" && !!PREMIUM[tpl.entry.compose?.header ?? ""] && tk.headingFont === "mono" && (rtl || !/^[\u0000-\u024f]*$/.test(labels.invoiceNo ?? ""));
  const headingFont = FONTS[latinMono ? tk.font : tk.headingFont ?? tk.font];
  const numberFont = FONTS[tk.numberFont ?? tk.font];
  // A Premium design of its own (premium/): its margin, its column, its table and its whole page.
  const premium = layout === "compose" ? PREMIUM[tpl.entry.compose?.header ?? ""] ?? null : null;
  const padX = marginOf(tpl);

  // ── Logo ──
  const logoUrl = t.logo ? imageProxyUrl(data.business?.logo) : null;
  const generatedLogo = t.logo && data.business?.logoGenerated && data.business.name ? data.business.name : null;
  // The logo is a CIRCLE in every design, by default (owner, 2026-12-21: "if a user wants a square he will apply it himself").
  // The app's own drawing is round (`round`), and an uploaded picture is held in a round box, whole (`contain`, never cropped
  // to fill): its corners go, its content stays, so no square tinted box ever sits behind the mark or pokes out of an arch,
  // a seal or a medallion. There is no square option in the presentation JSON yet, so nothing here can honour one.
  // `plate` also lays a paper-coloured disc behind an uploaded picture, for a frame that is only art (the arch), so a dark
  // wordmark is not lost on a dark zone; a frame that is already a disc passes none.
  const logo = (size: number, behind: string, opts?: { plate?: boolean }) =>
    generatedLogo ? (
      <GeneratedLogo name={generatedLogo} accent={accent} headerLight={isLight(behind)} size={size} round />
    ) : logoUrl ? (
      <UploadedLogo url={logoUrl} size={size} plate={opts?.plate && !data.business?.logoSquare} paper={paper} square={!!data.business?.logoSquare} />
    ) : null;
  const hasLogo = !!(generatedLogo || logoUrl);

  // ── Text pieces ──
  const labelStyle = (color = muted): CSSProperties => ({
    fontSize: f(10), fontWeight: 700, color, letterSpacing: `${tracking(tk.labelTracking)}em`,
    textTransform: upper(tk.labelCase === "upper"), lineHeight: 1.35,
  });
  const wrap: CSSProperties = { overflowWrap: "anywhere", minWidth: 0 };
  const titleText = labels.invoice;
  const title = (color: string, avail: number, align: "start" | "end" | "center" = "start", size = tk.titleSize) => {
    const base = Math.min(f(size), TYPE.titleMax);
    const px = fit(titleText, avail, base);
    return (
      <p data-title style={{ fontFamily: headingFont, fontSize: px, fontWeight: tk.titleWeight, lineHeight: 1.05, color, textAlign: align,
        letterSpacing: `${tracking(tk.titleTracking)}em`, textTransform: upper(tk.titleCase === "upper"), whiteSpace: "nowrap" }}>
        {titleText}
      </p>
    );
  };

  const b = data.business;
  const c = data.client;
  const bAddr = [b?.addressLine1, b?.addressLine2, b?.city, b?.country].filter(Boolean).join(", ");
  const cAddr = [c?.addressLine1, c?.city, c?.country].filter(Boolean).join(", ");
  const remarks = !(isEstimate || data.notesAtBottom === true) && data.notes?.trim() ? data.notes : null;
  const bottomNotes = (isEstimate || data.notesAtBottom === true) && t.notes ? data.notes : null;
  const remarksInBillTo = data.remarksPosition === "below_bill_to" && t.receiver;

  const contactLines = (who: "b" | "c", color: string, size: number = TYPE.party, inline = false) => {
    const phone = who === "b" ? b?.phone : c?.phone;
    const email = who === "b" ? b?.emailAddress : c?.emailAddress;
    const addr = who === "b" ? bAddr : cAddr;
    const st: CSSProperties = { fontSize: f(size), color, lineHeight: 1.45, ...wrap };
    if (inline) {
      // A masthead: address on one line, then phone · e-mail on the next — short, centred, mirror-safe.
      const second = [phone && iso(phone), email && iso(email)].filter(Boolean).join("  ·  ");
      return (
        <>
          {addr && <p style={st}>{addr}</p>}
          {second && <p style={st}>{second}</p>}
          {who === "b" && b?.taxId && <p data-taxid style={{ ...st, fontWeight: 700 }}>{labels.tax}{sep}{iso(b.taxId)}</p>}
        </>
      );
    }
    return (
      <>
        {who === "c" && c?.companyName && <p style={st}>{c.companyName}</p>}
        {addr && <p style={st}>{addr}</p>}
        {phone && <p style={st}>{labels.phone}{sep}{iso(phone)}</p>}
        {email && <p style={st}>{labels.email}{sep}{iso(email)}</p>}
        {who === "b" && b?.taxId && <p data-taxid style={{ ...st, fontWeight: 700 }}>{labels.tax}{sep}{iso(b.taxId)}</p>}
      </>
    );
  };

  const party = (who: "b" | "c", opts: { color?: string; label?: string; nameSize?: number; labelColor?: string } = {}) => {
    const color = opts.color ?? ink;
    const sub = opts.color && opts.color !== ink ? opts.color : muted;
    const name = who === "b" ? b?.name ?? "—" : c?.name ?? "—";
    const show = who === "b" ? t.sender : t.receiver;
    if (!show) return null;
    return (
      <div data-party={who} style={{ minWidth: 0 }}>
        <p style={labelStyle(opts.labelColor ?? accentText)}>{opts.label ?? (who === "b" ? labels.from : labels.billTo)}</p>
        <p style={{ fontSize: Math.min(f(opts.nameSize ?? 14), TYPE.nameMax), fontWeight: 800, color, marginTop: s(4), lineHeight: 1.3, fontFamily: headingFont, ...wrap }}>{name}</p>
        <div style={{ marginTop: s(2) }}>{contactLines(who, sub)}</div>
        {who === "c" && remarksInBillTo && remarksBlock(true)}
      </div>
    );
  };

  type MetaRow = [string, string];
  const metaRows: MetaRow[] = [
    [labels.invoiceNo, data.invoiceNumber],
    [labels.issueDate, formatDate(data.invoiceDate, lang)],
    ...(data.dueDate ? [[labels.dueDate, formatDate(data.dueDate, lang)] as MetaRow] : []),
    ...(data.poNumber ? [[labels.poNo, data.poNumber] as MetaRow] : []),
  ];
  /** Label / value pairs; values never wrap and shrink when long (an invoice number is an identifier). */
  const meta = (opts: { color?: string; labelColor?: string; headingColor?: string; width?: number; align?: "start" | "end"; heading?: boolean } = {}) => {
    const w = opts.width ?? 230;
    const valW = w * 0.56;
    return (
      <div data-meta style={{ minWidth: 0 }}>
        {opts.heading && <p style={{ ...labelStyle(opts.headingColor ?? accentText), marginBottom: s(4) }}>{labels.invoiceDetails}</p>}
        <div style={{ display: "grid", gridTemplateColumns: "auto auto", columnGap: s(14), rowGap: s(3), justifyContent: opts.align === "end" ? "end" : "start" }}>
          {metaRows.map(([k, v]) => (
            <MetaPair key={k} k={k} v={iso(v)} size={fit(v, valW, f(12.5))} labelSize={f(11.5)} color={opts.color ?? ink} labelColor={opts.labelColor ?? muted} />
          ))}
        </div>
      </div>
    );
  };

  function remarksBlock(inParty = false) {
    if (!remarks) return null;
    return (
      <p data-remarks style={{ marginTop: inParty ? s(8) : s(16), fontSize: f(12), color: ink, lineHeight: 1.5, whiteSpace: "pre-line", ...wrap }}>
        <span style={{ fontWeight: 800, color: accentText }}>{labels.remarks || LABELS.remarks}{sep}</span>
        <bdi>{remarks}</bdi>
      </p>
    );
  }

  // ── The items table ──
  const compose = layout === "compose" ? tpl.entry.compose ?? null : null;
  const regal = compose?.header === "regal" ? regalColors(accent, paper) : null;
  const composeInset = premium?.inset ?? (compose?.header === "spine" ? SPINE_W : 0);
  const contentW = SHEET_W - padX * 2 - composeInset;
  const sidebarW = 226;
  const railed = compose && !premium && (compose.body === "railstart" || compose.body === "railend") && !continued;
  const tableW = layout === "sidebar" && !continued ? SHEET_W - sidebarW - 30 * 2 : railed ? contentW - RAIL_W - 22 : contentW;
  const all = p.allItems ?? data.items;
  const showDisc = all.some((it) => it.discountValue > 0);
  const showTax = layout === "tax" || all.some((it) => it.taxRate !== 0);
  const discCell = (it: RenderItem) =>
    discountTypeOf(it.discountType) === "PERCENTAGE" ? formatPercent(it.discountValue, lang) : it.discountValue > 0 ? money(it.discountValue) : formatFixed2(it.discountValue, lang);
  type Col = { key: string; head: string; num: boolean; get: (it: RenderItem) => string };
  const cols: Col[] = [
    ...(tk.showSn ? [{ key: "sn", head: labels.colSn, num: false, get: (it: RenderItem) => String(it.sn) }] : []),
    { key: "desc", head: labels.colDescription, num: false, get: (it: RenderItem) => it.name },
    { key: "qty", head: labels.colQty, num: true, get: (it: RenderItem) => formatFixed2(it.quantity, lang) },
    { key: "price", head: labels.colPrice, num: true, get: (it: RenderItem) => money(it.unitPrice) },
    ...(showDisc ? [{ key: "disc", head: labels.colDisc, num: true, get: discCell }] : []),
    ...(showTax ? [{ key: "tax", head: labels.colTax, num: true, get: (it: RenderItem) => formatPercent(it.taxRate, lang) }] : []),
    { key: "amount", head: labels.colAmount, num: true, get: (it: RenderItem) => money(it.amount) },
  ];
  const skin = premium?.table({ accent: tk.accent, paper, ink, muted, line, s, f, rtl, tk }) ?? null;
  let cellPx = s(8);
  const headPx = f(10);
  let numPx = f(layout === "receipt" ? 12 : 12.5);
  const est = (txt: string, px: number) => txt.length * px * CHAR_EM;
  const headEst = (txt: string) => txt.length * headPx * (tk.labelCase === "upper" ? 0.74 : 0.62) + 2;
  // The longest WORD of a column title, at the width its capitals and letter-spacing really take (800 weight, 0.06em
  // tracking: about 0.84 em a capital, the widest of the fonts the designs use). A title may wrap between words, never
  // inside one: "PRIC / E" and "AMO / UNT" came out of a column sized for half the title's width (owner, 2026-12-21).
  const headWordEst = (txt: string, px: number) =>
    Math.max(1, ...txt.split(/\s+/).map((w) => [...w].length)) * px * (tk.labelCase === "upper" ? 0.84 : 0.7) + 2;
  const widthsAt = (px: number) =>
    cols.map((col) => {
      if (col.key === "desc") return 0;
      const content = Math.max(0, ...all.map((it) => est(col.get(it), px)), col.key === "sn" ? Math.max(est("00", px), skin?.snWidth ?? 0) : 0);
      // A header may wrap onto two lines, so it asks for at most half its one-line width beyond the content.
      const head = headEst(col.head);
      return Math.ceil(Math.max(content, headWordEst(col.head, headPx), Math.min(head, Math.max(content, head / 2 + 8))) + cellPx * 2 + 2);
    });
  let widths = widthsAt(numPx);
  const budget = tableW * 0.64;
  const sum = (ws: number[]) => ws.reduce((a, v) => a + v, 0);
  // Figures shrink first (never below MIN_PX), then the cells' padding, then the description gives up room.
  for (let i = 0; i < 14 && sum(widths) > budget && numPx > Math.max(MIN_PX, f(12.5) * 0.62); i++) {
    numPx = Math.max(MIN_PX, Math.round(numPx * 0.93 * 10) / 10);
    widths = widthsAt(numPx);
  }
  if (sum(widths) > budget) { cellPx = Math.max(4, s(5)); widths = widthsAt(numPx); }
  // Only where amounts this long would leave the description no room do the figures go under the floor: they shrink,
  // they are never cut.
  while (sum(widths) > tableW - 150 && numPx > 9) { numPx = Math.max(9, Math.round(numPx * 0.95 * 10) / 10); widths = widthsAt(numPx); }
  const descW = Math.max(60, tableW - sum(widths));
  widths = widths.map((w, i) => (cols[i].key === "desc" ? descW : w));

  // Safety net behind the sizing above: a title whose longest word still does not fit its column (a long translated
  // word, a column squeezed by the budget) is set smaller, never broken, hyphenated or cut.
  const headFont = (ci: number) => {
    const need = headWordEst(cols[ci].head, headPx);
    const avail = widths[ci] - cellPx * 2 - 2;
    return need > avail && avail > 0 ? Math.max(9, Math.round((headPx * avail / need) * 10) / 10) : headPx;
  };
  const headBg = tk.tableHead === "filled" ? (layout === "grid" ? headerBg : accent) : tk.tableHead === "tint" ? tint(accent, 0.12, paper) : "transparent";
  const headColor = tk.tableHead === "filled" ? inkOn(headBg, ink) : tk.tableHead === "tint" ? readableOn(accent, headBg, 4.6) : tk.tableHead === "ink" ? ink : muted;
  const gridLine = tint(layout === "grid" ? headerBg : accent, 0.35, paper);
  const rowBorder = tk.table === "grid" ? `1px solid ${gridLine}` : undefined;
  const cellBase: CSSProperties = { paddingInline: cellPx, paddingBlock: s(layout === "receipt" ? 4 : 7), verticalAlign: "top", border: rowBorder };
  const descHead = (data.itemTableHeaderAlignment ?? "").toLowerCase();
  const descBody = (data.itemTableBodyAlignment ?? "").toLowerCase();
  const align = (v: string): CSSProperties["textAlign"] => (v === "right" ? "end" : v === "center" ? "center" : "start");
  const rowCount = Math.max(tk.padRows ? p.padRows ?? 9 : 0, data.items.length);

  // Regalia's head is one gradient across the whole table, drawn cell by cell: each cell runs from the colour at its
  // start to the colour at its end, because a gradient on the row itself starts again in every cell in some engines.
  const gradientCell = (ci: number): CSSProperties => {
    if (!regal) return {};
    const before = widths.slice(0, ci).reduce((a, v) => a + v, 0);
    const at = (x: number) => mix(regal.tableFrom, accent, Math.min(1, x / tableW));
    return { backgroundImage: `linear-gradient(${rtl ? 270 : 90}deg,${at(before)},${at(before + widths[ci])})` };
  };
  const table = t.items && !continuation && (
    <div data-items style={{ marginTop: s(continued ? 10 : 22), border: tk.table === "boxed" || tk.table === "grid" ? `1px solid ${tk.table === "grid" ? gridLine : accent}` : undefined, borderRadius: regal ? s(tk.radius) : tk.table === "boxed" ? tk.radius : 0, overflow: regal || (tk.table === "boxed" && tk.radius) ? "hidden" : undefined, ...skin?.wrap }}>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", fontFamily: font, ...skin?.table }}>
        <colgroup>{widths.map((w, i) => <col key={cols[i].key} style={{ width: w }} />)}</colgroup>
        <thead>
          <tr style={{ background: headBg, color: headColor, borderBottom: tk.tableHead === "underline" ? `2px solid ${accent}` : tk.tableHead === "ink" ? `1px dashed ${ink}` : undefined, borderTop: tk.tableHead === "ink" ? `1px dashed ${ink}` : undefined, ...skin?.headRow }}>
            {cols.map((col, ci) => (
              <th key={col.key} style={{ ...cellBase, ...(tk.table === "pills" ? (ci === 0 ? { borderStartStartRadius: 999, borderEndStartRadius: 999 } : ci === cols.length - 1 ? { borderStartEndRadius: 999, borderEndEndRadius: 999 } : {}) : {}), paddingBlock: s(layout === "receipt" ? 5 : 8), fontSize: headFont(ci), fontWeight: 800, letterSpacing: `${tracking(0.06)}em`, textTransform: upper(tk.labelCase === "upper"),
                textAlign: col.key === "desc" ? align(descHead) : col.key === "sn" ? "center" : "end", lineHeight: 1.25, overflowWrap: "normal", wordBreak: "normal", hyphens: "none", border: tk.table === "grid" ? `1px solid ${gridLine}` : undefined, ...gradientCell(ci), ...skin?.head?.(ci, cols.length) }}>
                {col.head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rowCount }).map((_, i) => {
            const it = data.items[i];
            const zebra = tk.table === "zebra" && i % 2 === 1 ? regal?.stripe ?? softer : undefined;
            const border = tk.table === "lines" || tk.table === "boxed" || tk.table === "pills" || tk.table === "ticks" ? `1px solid ${line}` : tk.table === "dotted" ? `1px dotted ${tint(ink, 0.5, paper)}` : undefined;
            const extra = (idx: number): CSSProperties => (tk.table === "ticks" && idx === 0 ? { boxShadow: `inset ${rtl ? -3 : 3}px 0 0 ${accent}` } : tk.table === "cols" && idx > 0 ? { borderInlineStart: `1px solid ${line}` } : {});
            if (!it) {
              return (
                <tr key={`blank-${i}`} style={{ height: BLANK_ROW_H, background: zebra, borderBottom: border, ...skin?.row?.(i) }}>
                  {cols.map((col, ci) => <td key={col.key} style={{ ...cellBase, paddingBlock: 0, ...skin?.cell?.(ci, cols.length, i) }} />)}
                </tr>
              );
            }
            return (
              <tr key={i} data-sn={it.sn} style={{ background: zebra, borderBottom: border, breakInside: "avoid", ...skin?.row?.(i) }}>
                {cols.map((col) => {
                  if (col.key === "desc") {
                    return (
                      <td key="desc" style={{ ...cellBase, ...extra(cols.findIndex((x) => x.key === "desc")), textAlign: align(descBody), color: ink, ...wrap, ...skin?.cell?.(cols.findIndex((x) => x.key === "desc"), cols.length, i) }}>
                        <span style={{ display: "block", fontSize: f(12.5), fontWeight: 600, lineHeight: 1.35 }}>{it.name}</span>
                        {it.description && <span style={{ display: "block", fontSize: f(11), color: muted, lineHeight: 1.4, marginTop: 1, whiteSpace: "pre-line" }}>{it.description}</span>}
                      </td>
                    );
                  }
                  const v = col.get(it);
                  return (
                    <td key={col.key} data-money={col.num && col.key !== "qty" && col.key !== "tax" ? "" : undefined} style={{ ...cellBase, ...extra(cols.findIndex((x) => x.key === col.key)), textAlign: col.key === "sn" ? "center" : "end", fontSize: col.key === "sn" ? f(11) : numPx, fontWeight: col.key === "amount" ? 700 : 400, color: col.key === "sn" ? muted : ink, fontFamily: col.num ? numberFont : font, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", lineHeight: 1.35, ...skin?.cell?.(cols.findIndex((x) => x.key === col.key), cols.length, i) }}>
                      {col.key === "sn" && skin?.sn ? skin.sn(it.sn) : iso(v)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {layout === "receipt" && <div aria-hidden style={{ borderBottom: `1px dashed ${ink}` }} />}
    </div>
  );

  // ── Totals ──
  const paid = data.amountPaid ?? 0;
  const balance = data.balanceDue ?? data.total;
  // Printed balances (owner, 2026-12-22): a previous balance adds one row between TOTAL and AMOUNT PAID; money received over what was
  // owed replaces BALANCE DUE with ADVANCE (CREDIT). Absent or not more than zero = the rows and the header figure as ever.
  const previousBalance = !isEstimate && data.previousBalance != null && data.previousBalance > 0 ? data.previousBalance : 0;
  const advanceCredit = !isEstimate && data.advanceCredit != null && data.advanceCredit > 0 ? data.advanceCredit : 0;
  const advanceUsed = !isEstimate && data.advanceUsed != null && data.advanceUsed > 0 ? data.advanceUsed : 0;
  const showPaid = !isEstimate && (paid !== 0 || balance !== data.total || previousBalance > 0 || advanceCredit > 0 || advanceUsed > 0);
  // The one figure a design's header shows where it names what is due: BALANCE DUE, or ADVANCE (CREDIT) when the client has paid ahead.
  const dueLabelText = advanceCredit > 0 ? labels.advanceCredit || LABELS.advanceCredit : labels.balanceDue;
  const dueAmountText = advanceCredit > 0 ? money(advanceCredit) : formatBalanceDue(balance, cur, lang);
  type TRow = { key: string; label: string; value: string; kind: "row" | "total" | "hero" | "paid"; note?: string };
  // The receipt number beside RECEIVED and FROM ADVANCE, isolated so it reads left to right in a right-to-left invoice.
  const slip = (v?: string | null) => (v ? `\u2068${v}\u2069` : undefined);
  const rows: TRow[] = [
    { key: "subtotal", label: labels.subTotal, value: money(data.subtotal), kind: "row" },
    ...(data.discountAmount ? [{ key: "discount", label: labels.discount, value: money(data.discountAmount), kind: "row" as const }] : []),
    ...(data.taxAmount || layout === "tax" ? [{ key: "tax", label: labels.tax, value: money(data.taxAmount), kind: "row" as const }] : []),
    ...(data.shippingCost ? [{ key: "shipping", label: labels.shipping, value: money(data.shippingCost), kind: "row" as const }] : []),
    { key: "total", label: totalLabel, value: money(data.total), kind: showPaid ? "total" : "hero" },
    ...(previousBalance > 0 ? [{ key: "previous", label: labels.previousBalance || LABELS.previousBalance, value: money(previousBalance), kind: "row" as const }] : []),
    ...(showPaid
      ? [
          ...(advanceUsed > 0 ? [{ key: "from-advance", label: labels.advanceUsed || LABELS.advanceUsed, value: money(advanceUsed), kind: "paid" as const, note: slip(data.advanceReference) }] : []),
          ...(advanceUsed === 0 || paid > 0 ? [{ key: "paid", label: labels.amountPaid, value: money(paid), kind: "paid" as const, note: slip(data.paidReference) }] : []),
          advanceCredit > 0
            ? { key: "advance", label: dueLabelText, value: dueAmountText, kind: "hero" as const }
            : { key: "balance", label: labels.balanceDue, value: formatBalanceDue(balance, cur, lang), kind: "hero" as const },
        ]
      : []),
  ];
  const totalsW = Math.min(layout === "sidebar" ? 290 : 330, tableW * 0.5);
  const heroBg = tk.totals === "lines" ? "transparent" : layout === "grid" ? headerBg : accent;
  const heroInk = heroBg === "transparent" ? accentText : inkOn(heroBg, ink);
  const totalsBox = t.total ? (
    <div data-totals style={{ width: totalsW, flex: "none", position: "relative", fontFamily: font,
      border: tk.totals === "box" ? `1px solid ${layout === "grid" ? gridLine : accent}` : undefined,
      borderRadius: tk.totals === "box" ? tk.radius : 0, overflow: tk.totals === "box" && tk.radius ? "hidden" : undefined,
      borderTop: tk.totals === "lines" || tk.totals === "band" ? `${layout === "receipt" ? 1 : 2}px ${layout === "receipt" ? "dashed" : "solid"} ${layout === "receipt" ? ink : accent}` : undefined }}>
      {rows.map((r, i) => {
        const hero = r.kind === "hero";
        const total = r.kind === "total";
        let bg: string | undefined;
        let color = ink;
        if (tk.totals === "ladder") {
          bg = hero ? accent : total ? tint(accent, 0.16, paper) : r.kind === "paid" ? tint(accent, 0.3, paper) : softer;
          color = hero ? inkOn(accent, ink) : readableOn(total ? accent : ink, bg, 4.6);
        } else if (tk.totals === "box") {
          bg = hero ? heroBg : total ? soft : undefined;
          color = hero ? heroInk : total ? readableOn(accent, soft, 4.6) : ink;
        } else if (tk.totals === "band") {
          bg = hero ? accent : undefined;
          color = hero ? inkOn(accent, ink) : ink;
        } else {
          color = hero ? accentText : ink;
        }
        const big = hero ? f(layout === "receipt" ? 15 : 17) : total ? f(14) : f(12.5);
        const labelW = Math.min(totalsW * 0.5, r.label.length * big * 0.62 + 4);
        const valuePx = Math.min(fit(r.value, totalsW - labelW - s(14) * 2 - 8, big), TYPE.totalMax);
        const leader = layout === "receipt" && !hero;
        return (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: s(10),
            paddingInline: tk.totals === "lines" ? 0 : s(14), paddingBlock: hero ? s(9) : s(4), background: bg, color,
            borderTop: tk.totals === "lines" && hero ? `2px solid ${accent}` : tk.totals === "lines" && i > 0 && layout !== "receipt" ? `1px solid ${line}` : undefined,
            marginTop: tk.totals === "lines" && hero ? s(4) : undefined }}>
            <span data-total-label data-stamp-anchor={r.key === "subtotal" ? "" : undefined} style={{ fontSize: hero ? f(12) : f(11), fontWeight: hero || total ? 800 : 700, letterSpacing: `${tracking(0.06)}em`, textTransform: upper(tk.labelCase === "upper"), flex: "none", maxWidth: "52%", overflowWrap: "anywhere", lineHeight: 1.3 }}>{r.label}{r.note ? <span data-receipt-ref style={{ display: "block", fontSize: f(9.5), fontWeight: 700, letterSpacing: 0, textTransform: "none" }}>{r.note}</span> : null}</span>
            {leader && <span aria-hidden data-layer style={{ flex: 1, borderBottom: `1px dotted ${tint(ink, 0.5, paper)}`, transform: "translateY(-3px)" }} />}
            <span data-money style={{ fontSize: valuePx, fontWeight: hero || total ? 800 : 600, fontFamily: numberFont, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", lineHeight: 1.2 }}>{iso(r.value)}</span>
          </div>
        );
      })}
    </div>
  ) : null;

  // Tax summary (tax engine): by rate. Amounts only when the app computed them (taxBreakdown) — never here.
  const rates = [...new Set(data.items.map((it) => it.taxRate))].sort((a, b2) => a - b2);
  const taxSummary = layout === "tax" && !hideSummary && (
    <div data-block data-tax-summary style={{ marginTop: s(16), border: `1px solid ${accent}`, borderRadius: tk.radius, overflow: "hidden" }}>
      <div style={{ background: tint(accent, 0.1, paper), paddingInline: s(12), paddingBlock: s(6), display: "flex", justifyContent: "space-between", gap: s(12) }}>
        <span style={{ ...labelStyle(readableOn(accent, tint(accent, 0.1, paper), 4.6)), fontSize: f(10.5) }}>{labels.tax}</span>
        <span data-money style={{ fontSize: f(12), fontWeight: 800, color: readableOn(accent, tint(accent, 0.1, paper), 4.6), whiteSpace: "nowrap", fontFamily: numberFont }}>{iso(money(data.taxAmount))}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: s(6), paddingInline: s(12), paddingBlock: s(8) }}>
        {(data.taxBreakdown?.length ? data.taxBreakdown : rates.map((r) => ({ rate: r, taxable: NaN, tax: NaN, name: null }))).map((r, i) => (
          <span key={i} style={{ fontSize: f(11), color: ink, border: `1px solid ${line}`, borderRadius: 4, paddingInline: s(8), paddingBlock: s(3), whiteSpace: "nowrap" }}>
            <b style={{ color: accentText }}>{r.name ? `${r.name} ` : ""}{iso(formatPercent(r.rate, lang))}</b>
            {Number.isFinite(r.taxable) && <> · {iso(money(r.taxable))} → {iso(money(r.tax))}</>}
          </span>
        ))}
      </div>
    </div>
  );

  const summary = (t.total || (t.payment && data.paymentInstructions) || (t.terms && data.terms) || paymentQrOf(data)) && !hideSummary && (
    <div data-block style={{ marginTop: s(layout === "receipt" ? 10 : 18), display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: s(24) }}>
      <SummaryLeftFitted data={data} labels={labels} moved={p.movedText} onMoved={p.onMovedText} headingColor={accentText} textColor={ink} headingFont={headingFont} room={Math.round(230 * D.space)} minFit={PREMIUM_MIN_FIT} stackQr={layout === "sidebar"} />
      {totalsBox}
    </div>
  );

  const notesBlock = bottomNotes && !hideSummary && (
    <div data-block style={{ marginTop: s(22), borderTop: `1px solid ${line}`, paddingTop: s(10) }}>
      <p style={labelStyle(accentText)}>{labels.notes}</p>
      <p style={{ marginTop: s(4), fontSize: f(12), color: ink, lineHeight: 1.5, whiteSpace: "pre-line", ...wrap }}>{bottomNotes}</p>
    </div>
  );

  const signatureUrl = imageProxyUrl(data.signatureImage);
  const stampUrl = imageProxyUrl(data.stampImage);
  const inlineMarks = ((signatureUrl && !hideSignature) || (stampUrl && !hideStamp)) && !hideSummary && (
    <div data-block style={{ marginTop: s(28), display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
      <div>
        {signatureUrl && !hideSignature && (
          <>
            <img src={signatureUrl} alt="Signature" draggable={false} style={{ height: 64, objectFit: "contain", pointerEvents: "none" }} />
            <p style={{ marginTop: 4, borderTop: `1px solid ${line}`, paddingTop: 4, fontSize: f(10.5), color: muted }}>{labels.authorizedSignature}</p>
          </>
        )}
      </div>
      {stampUrl && !hideStamp && <img src={stampUrl} alt="Stamp" draggable={false} style={{ height: 96, width: 96, objectFit: "contain", pointerEvents: "none" }} />}
    </div>
  );

  const flowBlock = continuation && (
    <div data-flow style={{ marginTop: s(18) }}>
      {continuation.map((pc, i) => (
        <div key={pc.key} data-block style={{ marginTop: i ? T_FLOW.sectionGap : 0 }}>
          <p style={{ fontWeight: 800, color: accentText, fontFamily: headingFont, fontSize: 15, lineHeight: `${T_FLOW.lineHeight}px`, marginBottom: T_FLOW.headingHeight - T_FLOW.lineHeight }}>
            {pc.key === "payment" ? (regal || premium ? labels.paymentMethod || LABELS.paymentMethod : labels.paymentInstructions) : labels.terms}
          </p>
          <p data-flow-text={pc.key} style={{ whiteSpace: "pre-line", overflowWrap: "break-word", fontSize: 13.5, lineHeight: `${T_FLOW.lineHeight}px`, color: ink }}>{pc.text}</p>
        </div>
      ))}
    </div>
  );

  // ── Headers ─────────────────────────────────────────────────────────────────────────────────────────
  const numberLine = (color: string, size = 12) => {
    const v = `${labels.invoiceNo}${sep}${data.invoiceNumber}`;
    return <p data-docno style={{ fontSize: fit(v, 260, f(size)), color, fontWeight: 700, whiteSpace: "nowrap", marginTop: s(6) }}>{iso(v)}</p>;
  };

  /** Page 2 onward: business name and the document number, on one rule. The table head repeats under it. */
  const compactHeader = (
    <div data-continued style={{ paddingInline: padX, paddingTop: s(26), }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: s(16), paddingBottom: s(8), borderBottom: `2px solid ${layout === "grid" || layout === "sidebar" ? headerBg : accent}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: s(10), minWidth: 0 }}>
          {hasLogo && logo(Math.round(28 * D.font), paper)}
          <p style={{ fontSize: f(14), fontWeight: 800, color: ink, fontFamily: headingFont, ...wrap }}>{b?.name ?? ""}</p>
        </div>
        <div style={{ textAlign: "end", flex: "none" }}>
          <p style={{ ...labelStyle(accentText), fontSize: f(11) }}>{titleText}</p>
          <p data-docno style={{ fontSize: fit(data.invoiceNumber, 220, f(12)), fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>{iso(data.invoiceNumber)}</p>
        </div>
      </div>
    </div>
  );

  const threeCols = (first: ReactNode, second: ReactNode, third: ReactNode) => (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) auto", columnGap: s(22), alignItems: "start" }}>
      <div style={{ minWidth: 0 }}>{first}</div>
      <div style={{ minWidth: 0 }}>{second}</div>
      <div style={{ minWidth: 0 }}>{third}</div>
    </div>
  );
  const twoCols = (first: ReactNode, second: ReactNode, gap = 22) => (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", columnGap: s(gap), alignItems: "start" }}>
      <div style={{ minWidth: 0 }}>{first}</div>
      <div style={{ minWidth: 0 }}>{second}</div>
    </div>
  );

  let header: ReactNode = null;
  let bodyPadTop = s(20);
  switch (layout) {
    case "banner": {
      const stage = tk.logoSize >= 90 && isLight(headerBg);
      header = stage ? (
        <div data-header>
          <div style={{ background: headerBg, paddingInline: padX, paddingBlock: s(22), display: "flex", flexDirection: "column", alignItems: "center", gap: s(8), borderBottom: `3px solid ${accent}` }}>
            {hasLogo ? logo(Math.round(tk.logoSize * D.font), headerBg) : <p style={{ fontSize: f(26), fontWeight: 900, color: headerInk, fontFamily: headingFont, textAlign: "center", ...wrap }}>{b?.name}</p>}
            {t.title && title(accentText, contentW, "center", tk.titleSize * 0.62)}
          </div>
        </div>
      ) : (
        <div data-header style={{ background: headerBg, paddingInline: padX, paddingBlock: s(26), display: "flex", alignItems: "center", justifyContent: "space-between", gap: s(20) }}>
          <div style={{ display: "flex", alignItems: "center", gap: s(14), minWidth: 0 }}>
            {hasLogo && logo(Math.round(tk.logoSize * D.font), headerBg)}
            {!hasLogo && <p style={{ fontSize: f(20), fontWeight: 900, color: headerInk, fontFamily: headingFont, lineHeight: 1.2, ...wrap }}>{b?.name}</p>}
          </div>
          <div style={{ textAlign: "end", flex: "none", maxWidth: "55%" }}>
            {t.title && title(headerInk, contentW * 0.5, "end")}
            {numberLine(headerMuted)}
          </div>
        </div>
      );
      break;
    }
    case "split": {
      header = (
        <div data-header style={{ paddingInline: padX, paddingTop: s(36) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(24) }}>
            <div style={{ minWidth: 0, flex: "1 1 0" }}>
              {hasLogo && <div style={{ marginBottom: s(10) }}>{logo(Math.round(tk.logoSize * D.font), paper)}</div>}
              {t.sender && (
                <div data-party="b">
                  <p style={{ fontSize: f(17), fontWeight: 800, color: ink, fontFamily: headingFont, lineHeight: 1.25, ...wrap }}>{b?.name ?? "—"}</p>
                  <div style={{ marginTop: s(4) }}>{contactLines("b", muted)}</div>
                </div>
              )}
            </div>
            <div style={{ flex: "none", maxWidth: "48%", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              {t.title && title(accentText, contentW * 0.46, "end")}
              <div style={{ marginTop: s(10) }}>{meta({ align: "end" })}</div>
            </div>
          </div>
          <div aria-hidden style={{ height: 2, background: accent, marginTop: s(20) }} />
        </div>
      );
      break;
    }
    case "centered": {
      const rule = (
        <div aria-hidden data-layer style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: "center", marginBlock: s(10) }}>
          <div style={{ width: 180, height: 1, background: accent }} />
          <div style={{ width: 120, height: 2, background: accent }} />
        </div>
      );
      header = (
        <div data-header style={{ paddingInline: padX + 10, paddingTop: s(tk.ornament === "double-frame" ? 44 : 32), textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {hasLogo && <div style={{ marginBottom: s(8) }}>{logo(Math.round(tk.logoSize * 0.78 * D.font), paper)}</div>}
          {t.sender && <p style={{ fontSize: f(19), fontWeight: 700, color: ink, fontFamily: headingFont, lineHeight: 1.25, ...wrap }}>{b?.name}</p>}
          {t.sender && <div style={{ marginTop: s(4), display: "flex", flexDirection: "column", alignItems: "center" }}>{contactLines("b", muted, 11, true)}</div>}
          {rule}
          {t.title && title(accentText, contentW, "center")}
        </div>
      );
      break;
    }
    case "receipt": {
      header = (
        <div data-header style={{ paddingInline: padX, paddingTop: s(30), textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {hasLogo && <div style={{ marginBottom: s(8) }}>{logo(Math.round(54 * D.font), paper)}</div>}
          {t.sender && <p style={{ fontSize: f(17), fontWeight: 700, color: ink, fontFamily: headingFont, lineHeight: 1.25, ...wrap }}>{b?.name}</p>}
          {t.sender && <div style={{ marginTop: s(3), display: "flex", flexDirection: "column", alignItems: "center" }}>{contactLines("b", muted, 11, true)}</div>}
          {tk.ornament === "dots" && <div aria-hidden data-layer style={{ width: "100%", marginTop: s(12), borderTop: `2px dotted ${tint(ink, 0.45, paper)}` }} />}
          <div style={{ width: "100%", marginTop: s(12), paddingBlock: s(8), borderTop: `1px dashed ${ink}`, borderBottom: `1px dashed ${ink}`, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
            {t.title ? title(ink, contentW * 0.45, "start") : <span />}
            <span data-docno style={{ fontFamily: numberFont, fontSize: fit(data.invoiceNumber, contentW * 0.45, f(14)), fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>{iso(`#${data.invoiceNumber}`)}</span>
          </div>
        </div>
      );
      break;
    }
    case "hero": {
      const amt = isEstimate ? money(data.total) : dueAmountText;
      const lab = isEstimate ? totalLabel : dueLabelText;
      const heroW = contentW - s(28) * 2 - 200;
      header = (
        <div data-header style={{ paddingInline: padX, paddingTop: s(30) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(20) }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(12), minWidth: 0 }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.8 * D.font), paper)}
              <p style={{ fontSize: f(16), fontWeight: 800, color: ink, fontFamily: headingFont, lineHeight: 1.25, ...wrap }}>{b?.name}</p>
            </div>
            <div style={{ textAlign: "end", flex: "none" }}>
              {t.title && title(accentText, contentW * 0.4, "end")}
            </div>
          </div>
          <div data-hero style={{ marginTop: s(18), background: headerBg, color: headerInk, borderRadius: tk.radius, paddingInline: s(28), paddingBlock: s(20), display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: s(20) }}>
            <div style={{ minWidth: 0 }}>
              <p style={labelStyle(headerMuted)}>{lab}</p>
              <p data-money style={{ fontSize: fit(amt, heroW, f(38)), fontWeight: 800, fontFamily: numberFont, lineHeight: 1.1, whiteSpace: "nowrap", marginTop: s(4), fontVariantNumeric: "tabular-nums" }}>{iso(amt)}</p>
            </div>
            <div style={{ flex: "none", textAlign: "end" }}>
              {meta({ color: headerInk, labelColor: headerMuted, align: "end", width: 200 })}
            </div>
          </div>
        </div>
      );
      break;
    }
    case "cards": {
      const cell = (k: string, v: string, strong = false) => (
        <div style={{ minWidth: 0, paddingInline: s(12), paddingBlock: s(8), borderInlineStart: `1px solid ${line}` }}>
          <p style={labelStyle()}>{k}</p>
          <p data-money={strong ? "" : undefined} style={{ fontSize: fit(v, (contentW - 40) / 4 - 24, f(strong ? 14 : 12.5)), fontWeight: strong ? 800 : 700, color: strong ? accentText : ink, whiteSpace: "nowrap", marginTop: 2, fontFamily: strong ? numberFont : font }}>{iso(v)}</p>
        </div>
      );
      const due = isEstimate ? money(data.total) : dueAmountText;
      header = (
        <div data-header style={{ paddingInline: padX, paddingTop: s(34) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(20) }}>
            {t.title ? title(accentText, contentW * 0.55, "start") : <span />}
            {hasLogo ? logo(Math.round(tk.logoSize * D.font), paper) : null}
          </div>
          <div data-meta style={{ marginTop: s(16), display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", background: softer, borderRadius: tk.radius, border: `1px solid ${line}` }}>
            {cell(labels.invoiceNo, data.invoiceNumber)}
            {cell(labels.issueDate, formatDate(data.invoiceDate, lang))}
            {cell(data.dueDate ? labels.dueDate : labels.poNo, data.dueDate ? formatDate(data.dueDate, lang) : data.poNumber ?? "—")}
            {cell(isEstimate ? totalLabel : dueLabelText, due, true)}
          </div>
        </div>
      );
      break;
    }
    case "grid": {
      header = (
        <div data-header>
          <div style={{ background: headerBg, paddingInline: padX, paddingBlock: s(20), display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(18) }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(14), minWidth: 0 }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.85 * D.font), headerBg)}
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: f(19), fontWeight: 900, color: headerInk, fontFamily: headingFont, lineHeight: 1.2, ...wrap }}>{b?.name}</p>
                {bAddr && <p style={{ fontSize: f(11), color: headerMuted, marginTop: 2, ...wrap }}>{bAddr}</p>}
              </div>
            </div>
            {t.title && <div style={{ flex: "none" }}>{title(headerInk, contentW * 0.4, "end")}</div>}
          </div>
          {accent2 !== accent && <div aria-hidden data-layer style={{ height: 6, background: accent2 }} />}
        </div>
      );
      break;
    }
    case "tax": {
      header = (
        <div data-header style={{ paddingInline: padX, paddingTop: s(32) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(22) }}>
            <div style={{ display: "flex", gap: s(14), alignItems: "flex-start", minWidth: 0 }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.85 * D.font), paper)}
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: f(18), fontWeight: 800, color: ink, fontFamily: headingFont, lineHeight: 1.25, ...wrap }}>{b?.name}</p>
                {b?.taxId && <p data-taxid style={{ marginTop: s(4), fontSize: f(12), fontWeight: 800, color: accentText, ...wrap }}>{labels.tax}{sep}{iso(b.taxId)}</p>}
              </div>
            </div>
            <div style={{ flex: "none", border: `2px solid ${accent}`, borderRadius: tk.radius, paddingInline: s(16), paddingBlock: s(10), textAlign: "center" }}>
              {t.title && title(accentText, 240, "center")}
              <p data-docno style={{ fontSize: fit(data.invoiceNumber, 220, f(13)), fontWeight: 800, color: ink, whiteSpace: "nowrap", marginTop: s(4) }}>{iso(data.invoiceNumber)}</p>
            </div>
          </div>
        </div>
      );
      break;
    }
    case "angled": {
      const shapeW = 330;
      const poly1 = rtl ? "polygon(0 0, 100% 0, 30% 100%, 0 100%)" : "polygon(0 0, 100% 0, 100% 100%, 70% 100%)";
      const poly2 = rtl ? "polygon(0 0, 55% 0, 0 70%)" : "polygon(45% 0, 100% 0, 100% 70%)";
      header = (
        <div data-header style={{ position: "relative", paddingInline: padX, paddingTop: s(40), minHeight: s(150) }}>
          <div aria-hidden data-layer style={{ position: "absolute", top: 0, insetInlineEnd: 0, width: shapeW, height: 170, background: accent, clipPath: poly1 }} />
          <div aria-hidden data-layer style={{ position: "absolute", top: 0, insetInlineEnd: 0, width: shapeW, height: 170, background: accent2, clipPath: poly2, opacity: 0.92 }} />
          <div style={{ position: "relative", maxWidth: contentW - shapeW + 30 }}>
            {t.title && title(accentText, contentW - shapeW + 20, "start")}
            {numberLine(muted, 12.5)}
          </div>
          {hasLogo && <div style={{ position: "relative", marginTop: s(14) }}>{logo(Math.round(tk.logoSize * 0.85 * D.font), paper)}</div>}
        </div>
      );
      break;
    }
    case "minimal": {
      header = (
        <div data-header style={{ paddingInline: padX, paddingTop: s(44) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(20) }}>
            {t.title ? title(ink, contentW * 0.6, "start") : <span />}
            {hasLogo && logo(Math.round(tk.logoSize * 0.85 * D.font), paper)}
          </div>
          {tk.ornament === "rule" ? <div aria-hidden style={{ height: 4, width: 64, background: accent, marginTop: s(16) }} /> : <div aria-hidden style={{ height: 1, background: line, marginTop: s(18) }} />}
        </div>
      );
      break;
    }
    case "sidebar":
      header = null;
      bodyPadTop = 0;
      break;
  }

  // ── Parties per layout ──
  let parties: ReactNode = null;
  switch (layout) {
    case "banner":
    case "grid":
      parties = layout === "grid" ? (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) auto", border: `1px solid ${gridLine}` }}>
          <div style={{ padding: s(12), minWidth: 0 }}>{party("c")}</div>
          <div style={{ padding: s(12), minWidth: 0, borderInlineStart: `1px solid ${gridLine}` }}>{t.sender && <div data-party="b"><p style={labelStyle(accentText)}>{labels.from}</p><div style={{ marginTop: s(4) }}>{contactLines("b", muted)}</div></div>}</div>
          <div style={{ padding: s(12), minWidth: 0, borderInlineStart: `1px solid ${gridLine}` }}>{meta({ heading: true })}</div>
        </div>
      ) : threeCols(party("b"), party("c"), meta({ heading: true }));
      break;
    case "split":
      parties = twoCols(party("c"), null);
      break;
    case "centered":
      parties = (
        <div style={{ display: "flex", justifyContent: "space-between", gap: s(24), borderTop: `1px solid ${line}`, borderBottom: `1px solid ${line}`, paddingBlock: s(14) }}>
          <div style={{ minWidth: 0, flex: "1 1 0" }}>{party("c")}</div>
          <div style={{ flex: "none" }}>{meta({ heading: true })}</div>
        </div>
      );
      break;
    case "receipt":
      parties = (
        <div style={{ display: "flex", justifyContent: "space-between", gap: s(20) }}>
          <div style={{ minWidth: 0, flex: "1 1 0" }}>{party("c", { nameSize: 13 })}</div>
          <div style={{ flex: "none" }}>{meta({})}</div>
        </div>
      );
      break;
    case "hero":
    case "minimal":
      parties = layout === "minimal"
        ? threeCols(party("b"), party("c"), meta({ heading: true }))
        : twoCols(party("b"), party("c"));
      break;
    case "cards":
      parties = (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: s(14) }}>
          {[t.sender && party("b"), t.receiver && party("c")].map((x, i) => (
            <div key={i} style={{ background: soft, borderRadius: tk.radius, padding: s(14), minWidth: 0 }}>{x}</div>
          ))}
        </div>
      );
      break;
    case "tax":
      parties = threeCols(party("b"), party("c"), meta({ heading: true }));
      break;
    case "angled":
      parties = threeCols(party("b"), party("c"), meta({ heading: true }));
      break;
  }

  // ── Ornaments (decoration only; `data-layer` = never text, never in the way) ──
  const ornament =
    tk.ornament === "frame" || tk.ornament === "double-frame" ? (
      <div aria-hidden data-layer style={{ position: "absolute", inset: 14, border: `1px solid ${accent}`, outline: tk.ornament === "double-frame" ? `1px solid ${accent}` : undefined, outlineOffset: 4, pointerEvents: "none" }} />
    ) : tk.ornament === "watermark" && b?.name ? (
      <div aria-hidden data-layer style={{ position: "absolute", insetInlineEnd: 30, bottom: 40, fontSize: 320, fontWeight: 900, color: tint(accent, 0.05, paper), lineHeight: 1, pointerEvents: "none", fontFamily: headingFont }}>{b.name.trim().charAt(0)}</div>
    ) : tk.ornament === "stripe" ? (
      <div aria-hidden data-layer style={{ position: "absolute", top: 0, insetInline: 0, height: 6, background: accent }} />
    ) : null;

  const rootStyle: CSSProperties = { background: p.paperless ? "transparent" : paper, color: ink, fontFamily: font, position: "relative", display: "flex", flexDirection: "column", flex: "1 1 auto", overflow: "hidden", minHeight: 0 };
  const rootAttrs = { dir, "data-template": tpl.entry.id, "data-layout": layout, "data-density": tpl.density };
  const footer = p.hideFooter || footerMode(data) === "none" ? null : <div style={{ marginTop: "auto", paddingInline: 32 }}>{p.footer}</div>;

  // The advanced set: one composing engine (ComposeLayout.tsx) draws the page from the template's structure.
  if (compose) {
    const ctx = {
      cs: compose, tk, data, tpl, f, s, ink, paper, muted, line, labels, rtl, dir, padX, contentW, hasLogo, logo, isEstimate,
      titleText, accent, accentText, money, dueText: dueAmountText, dueLabelText, totalLabel, headingFont, numberFont,
      font, FONTS, wrap, contactLines, party, meta, metaRows, title, numberLine, fit, iso, sep, tracking, upper, labelStyle, D, rows,
      hideSummary, movedText: p.movedText, onMovedText: p.onMovedText, table, flowBlock, notesBlock, inlineMarks, signLine: !!(signatureUrl && hideSignature && data.signatureOffsetX == null), remarksBlock,
      remarksInBillTo, rootStyle, rootAttrs, footer, footerThanks: footerSaysThanks(data), continued, continuation: !!continuation, paperless: !!p.paperless,
    };
    return premium ? premium.render(ctx) : renderCompose(ctx);
  }

  // Continued pages (2+) and the moved-text pages: the compact header, then the table or the text.
  if (continued || continuation) {
    return (
      <div {...rootAttrs} style={rootStyle}>
        {ornament}
        {layout === "sidebar" && <div aria-hidden data-layer style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: 0, width: 10, background: headerBg }} />}
        {compactHeader}
        <div style={{ paddingInline: padX, display: "flex", flexDirection: "column" }}>
          {table}
          {flowBlock}
          {taxSummary}
          {summary}
          {notesBlock}
          {inlineMarks}
        </div>
        {footer}
      </div>
    );
  }

  if (layout === "sidebar") {
    const sideInk = headerInk;
    const sideMuted = headerMuted;
    const sideAccent = headerAccent === headerInk ? sideMuted : readableOn(headerAccent, headerBg, 4.6);
    return (
      <div {...rootAttrs} style={rootStyle}>
        <div style={{ display: "flex", flex: "1 1 auto", alignItems: "stretch" }}>
          <aside data-sidebar style={{ width: sidebarW, flex: "none", background: headerBg, color: sideInk, paddingInline: 22, paddingTop: s(36), paddingBottom: s(24), display: "flex", flexDirection: "column", gap: s(22) }}>
            {hasLogo && logo(Math.round(tk.logoSize * 0.9 * D.font), headerBg)}
            {t.sender && (
              <div data-party="b" style={{ minWidth: 0 }}>
                <p style={labelStyle(sideAccent)}>{labels.from}</p>
                <p style={{ fontSize: f(15), fontWeight: 800, marginTop: s(4), lineHeight: 1.3, fontFamily: headingFont, ...wrap }}>{b?.name}</p>
                <div style={{ marginTop: s(3) }}>{contactLines("b", sideMuted, 11)}</div>
              </div>
            )}
            {meta({ color: sideInk, labelColor: sideMuted, heading: true, headingColor: sideAccent, width: sidebarW - 44 })}
            {party("c", { color: sideInk, labelColor: sideAccent })}
          </aside>
          <div style={{ flex: "1 1 0", minWidth: 0, paddingInline: 30, paddingTop: s(36), display: "flex", flexDirection: "column" }}>
            {t.title && title(accentText, SHEET_W - sidebarW - 60, "start")}
            {numberLine(muted, 12.5)}
            {remarksInBillTo ? null : remarksBlock()}
            {table}
            {taxSummary}
            {summary}
            {notesBlock}
            {inlineMarks}
          </div>
        </div>
        {footer}
      </div>
    );
  }

  return (
    <div {...rootAttrs} style={rootStyle}>
      {ornament}
      {header}
      <div style={{ paddingInline: layout === "centered" ? padX + 10 : padX, paddingTop: bodyPadTop, display: "flex", flexDirection: "column", position: "relative" }}>
        {parties}
        {remarksInBillTo ? null : remarksBlock()}
        {table}
        {taxSummary}
        {summary}
        {notesBlock}
        {inlineMarks}
      </div>
      {footer}
    </div>
  );
}

function MetaPair({ k, v, size, labelSize, color, labelColor }: { k: string; v: string; size: number; labelSize: number; color: string; labelColor: string }) {
  return (
    <>
      <span style={{ fontSize: labelSize, color: labelColor, lineHeight: 1.45, whiteSpace: "nowrap" }}>{k}</span>
      <span style={{ fontSize: size, color, fontWeight: 700, lineHeight: 1.45, whiteSpace: "nowrap", textAlign: "end", fontVariantNumeric: "tabular-nums" }}>{v}</span>
    </>
  );
}
