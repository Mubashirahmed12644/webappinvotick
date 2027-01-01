/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * What the Premium designs with a page of their own share. Each one is a function of the same context the composing
 * engine gets (TemplateDocument builds it), so the items table, the totals' figures, the payment text and its code, the
 * moved-text pages, the footer and the marks are the very same pieces every other template draws; a design only
 * arranges and paints them.
 */
import type { CSSProperties, ReactNode } from "react";
import { LABELS } from "@/lib/invoice-labels";
import type { FooterSkin } from "../InvoiceDocument";
import type { TemplateTokens } from "@/lib/invoice-templates/types";
import { SummaryLeftFitted, type PayCard } from "../SummaryLeftFitted";
import { PREMIUM_MIN_FIT, TYPE } from "@/lib/invoice-templates/type-scale";
import { paymentQrOf } from "@/lib/payment-qr";
import { FootBlock } from "../FootBlock";

export type Ctx = any;

/** How a design paints the shared items table. Only paint: the columns, widths and rows stay the table's own. */
export type TableSkin = {
  wrap?: CSSProperties;
  table?: CSSProperties;
  headRow?: CSSProperties;
  head?: (ci: number, n: number) => CSSProperties;
  row?: (i: number) => CSSProperties;
  cell?: (ci: number, n: number, i: number) => CSSProperties;
  /** The line number drawn the design's way, and the width it needs. */
  sn?: (sn: number) => ReactNode;
  snWidth?: number;
};

export type SkinArgs = {
  accent: string; paper: string; ink: string; muted: string; line: string; rtl: boolean;
  s: (n: number) => number; f: (n: number) => number; tk: TemplateTokens;
};

export type PremiumDesign = {
  /** Side margin, and the width a column down the side takes from the page. */
  padX?: number;
  inset?: number;
  table: (a: SkinArgs) => TableSkin;
  render: (c: Ctx) => ReactNode;
  /** The business's own footer in the design's colours. The Invotick footer is never repainted. */
  footerSkin: (tk: TemplateTokens) => FooterSkin;
  /** What the whole A4 sheet is painted with, behind the document and the footer; null = white. */
  sheet?: (tk: TemplateTokens, o: { footer: boolean; rtl: boolean }) => string | null;
};

// ── Text sizing ─────────────────────────────────────────────────────────────────────────────────────────
// Names wrap and shrink, figures and identifiers keep one line and shrink; nothing is ever cut.

const LATIN = /^[\u0000-\u024f\u2000-\u20cf\u2116\u2122]*$/;

/** The size, never above `base`, at which one line of `text` fits `width`; `em` is the face's average advance. */
export function fitPx(text: string, width: number, base: number, em = 0.62): number {
  const n = Math.max(1, [...text].length);
  const wide = LATIN.test(text) ? em : Math.max(em, 0.78);
  return n * base * wide <= width ? base : Math.max(Math.min(base, TYPE.floor), Math.floor((width / (n * wide)) * 10) / 10);
}

/** A name set large: as big as `base` while it takes at most `lines`, then smaller, down to `floor`; it still wraps. */
export function namePx(text: string, width: number, base: number, em = 0.58, lines = 2, floor = 0.55): number {
  const n = Math.max(1, [...text].length);
  const wide = LATIN.test(text) ? em : Math.max(em, 0.78);
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => [...w].length));
  const byWord = width / (longest * wide);
  const byArea = (width * lines * 0.9) / (n * wide);
  // Never under 11 px: past that a long name takes another line instead.
  return Math.max(Math.round(Math.max(base * floor, Math.min(base, 11)) * 10) / 10, Math.floor(Math.min(base, byWord, byArea) * 10) / 10);
}

// ── What is owed ────────────────────────────────────────────────────────────────────────────────────────

/** The one figure a design shows large, and whether nothing is left to pay. Follows the balance, never the design. */
export function due(c: Ctx): { label: string; value: string; paid: boolean; kind: "estimate" | "advance" | "paid" | "due" } {
  const { data, labels } = c;
  if (c.isEstimate) return { label: c.totalLabel, value: c.money(data.total), paid: false, kind: "estimate" };
  if (data.advanceCredit != null && data.advanceCredit > 0) return { label: c.dueLabelText, value: c.dueText, paid: false, kind: "advance" };
  const balance = data.balanceDue ?? data.total;
  if (data.total > 0 && balance <= 0.004) return { label: c.totalLabel, value: c.money(data.total), paid: true, kind: "paid" };
  return { label: labels.balanceDue, value: c.dueText, paid: false, kind: "due" };
}

export const paidWord = (c: Ctx): string => c.labels.paidInFull || LABELS.paidInFull;

/** Issue date, due date and PO number, as label / value pairs (the number is the design's own to place). */
export const dates = (c: Ctx): [string, string][] => (c.metaRows as [string, string][]).slice(1);

// ── Pieces ──────────────────────────────────────────────────────────────────────────────────────────────

/** The business's initials, for a design that draws a mark where there is no logo. */
export function initials(name: string | null | undefined): string {
  return String(name ?? "").trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => [...w][0] ?? "").join("").toUpperCase();
}

/** A party's block, with the name set the design's way; the lines under it are the shared ones. */
export type PartyLook = { label?: string; labelColor?: string; labelStyle?: CSSProperties; nameStyle?: CSSProperties; style?: CSSProperties; width: number; base?: number; em?: number; color?: string; sub?: string; size?: number; inline?: boolean };

export function party(c: Ctx, who: "b" | "c", o: PartyLook): ReactNode {
  if (!(who === "b" ? c.data.toggles.sender : c.data.toggles.receiver)) return null;
  const name = (who === "b" ? c.data.business?.name : c.data.client?.name) ?? "—";
  return (
    <div data-party={who} style={{ minWidth: 0, ...o.style }}>
      <p style={{ ...c.labelStyle(o.labelColor ?? c.accentText), ...o.labelStyle }}>{o.label ?? (who === "b" ? c.labels.from : c.labels.billTo)}</p>
      <p style={{ fontSize: namePx(name, o.width, Math.min(c.f(o.base ?? 15), TYPE.nameMax), o.em), fontWeight: 800, color: o.color ?? c.ink, lineHeight: 1.25, marginTop: c.s(3), fontFamily: c.headingFont, ...c.wrap, ...o.nameStyle }}>{name}</p>
      <div style={{ marginTop: c.s(2) }}>{c.contactLines(who, o.sub ?? c.muted, o.size ?? TYPE.party, o.inline)}</div>
      {who === "c" && c.remarksInBillTo && c.remarksBlock(true)}
    </div>
  );
}

/** "INVOICE" set as "Invoice", for a design whose title is not in capitals. Other scripts come as they are. */
export const titleCase = (t: string): string => (/^[A-Z][A-Z\s'’-]+$/.test(t) ? t.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase()) : t);

/** The page every design shares: what lies behind, the masthead (or the short one from page 2), the rest, the footer. */
export function page(c: Ctx, o: { head: ReactNode; short: ReactNode; children: ReactNode; behind?: ReactNode; style?: CSSProperties }): ReactNode {
  return (
    <div {...c.rootAttrs} style={{ ...c.rootStyle, isolation: "isolate", ...o.style }}>
      {o.behind}
      {c.continued || c.continuation ? o.short : o.head}
      {o.children}
      {c.footer}
    </div>
  );
}

/** One row of the totals, with the names the paging frame and the stamp's placing rely on. */
export function totalLine(c: Ctx, r: any, o: { width: number; pad?: number; style?: CSSProperties; color: string; labelColor?: string; size: number; labelSize?: number; labelStyle?: CSSProperties; valueStyle?: CSSProperties; em?: number; under?: ReactNode }): ReactNode {
  const labelSize = o.labelSize ?? c.f(11);
  const pad = o.pad ?? 0;
  const labelW = Math.min((o.width - pad * 2) * 0.52, [...String(r.label)].length * labelSize * 0.68 + 4);
  return (
    <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: c.s(10), paddingInline: pad, paddingBlock: c.s(4), color: o.color, ...o.style }}>
      <span data-total-label data-stamp-anchor={r.key === "subtotal" ? "" : undefined} style={{ flex: "none", maxWidth: "52%", overflowWrap: "anywhere", lineHeight: 1.3, fontSize: labelSize, fontWeight: 700, color: o.labelColor ?? o.color, letterSpacing: `${c.tracking(0.05)}em`, textTransform: c.upper(c.tk.labelCase === "upper"), ...o.labelStyle }}>
        {r.label}
        {r.note ? <span data-receipt-ref style={{ display: "block", fontSize: c.f(9.5), letterSpacing: 0, textTransform: "none" }}>{r.note}</span> : null}
        {o.under}
      </span>
      <span data-money style={{ fontSize: fitPx(r.value, o.width - pad * 2 - labelW - c.s(10), Math.min(o.size, TYPE.totalMax), o.em ?? 0.62), fontWeight: 700, whiteSpace: "nowrap", lineHeight: 1.2, fontFamily: c.numberFont, fontVariantNumeric: "tabular-nums", ...o.valueStyle }}>{c.iso(r.value)}</span>
    </div>
  );
}

export function totalsBox(c: Ctx, width: number, row: (r: any, i: number) => ReactNode, style: CSSProperties = {}): ReactNode {
  if (!c.data.toggles.total) return null;
  return (
    <div data-totals style={{ width, flex: "none", position: "relative", ...style }}>
      {(c.rows as any[]).map(row)}
    </div>
  );
}

/** The payment box as the design frames it: its text, terms and the "Scan to pay" code, fitted and moved as ever. */
export function payCard(c: Ctx, card: Omit<PayCard, "heading"> & { heading?: string }, o: { headingColor?: string; textColor?: string; data?: any } = {}): ReactNode {
  const { labels } = c;
  return (
    <SummaryLeftFitted data={o.data ?? c.data} labels={labels} moved={c.movedText} onMoved={c.onMovedText} headingColor={o.headingColor ?? c.accentText} textColor={o.textColor ?? c.ink}
      headingFont={c.headingFont} room={Math.round(250 * c.D.space)} minFit={PREMIUM_MIN_FIT}
      card={{
        ...card,
        refit: true,
        heading: card.heading ?? (labels.paymentMethod || LABELS.paymentMethod),
        // The heading shrinks with the text, but never under the smallest size that reads.
        // 1.5: a heavy face's letters stand taller than a 1.2 line, and the box around them clips.
        headingStyle: { lineHeight: 1.5, ...card.headingStyle, fontSize: `max(${TYPE.floor}px, ${card.headingStyle?.fontSize ?? "calc(16px * var(--fit))"})` },
      }} />
  );
}

export const hasSummary = (c: Ctx): boolean =>
  !c.hideSummary && !!(c.data.toggles.total || (c.data.toggles.payment && c.data.paymentInstructions) || (c.data.toggles.terms && c.data.terms) || paymentQrOf(c.data));

/** Payment box at the start, totals at the end. The two stay siblings: the fitting of the text reads the totals. */
export function summary(c: Ctx, start: ReactNode, totals: ReactNode, style: CSSProperties = {}): ReactNode {
  return hasSummary(c) ? (
    <div data-block style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: c.s(20), marginTop: c.s(18), ...style }}>
      {start}
      {totals}
    </div>
  ) : null;
}

/** Page 2 onward and the moved-text pages: the name and the number on one line over a rule in the design's colour. */
export function compact(c: Ctx, o: { rule: string; title: string; name?: string; style?: CSSProperties; titleStyle?: CSSProperties; ruleStyle?: string }): ReactNode {
  const b = c.data.business;
  return (
    <div data-continued style={{ paddingInline: c.padX, paddingTop: c.s(24), ...o.style }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: c.s(16), paddingBottom: c.s(8), borderBottom: o.ruleStyle ?? `2px solid ${o.rule}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: c.s(10), minWidth: 0 }}>
          {c.hasLogo && c.logo(Math.round(28 * c.D.font), c.paper)}
          <p style={{ fontSize: c.f(15), fontWeight: 800, color: o.name ?? c.ink, fontFamily: c.headingFont, lineHeight: 1.25, ...c.wrap }}>{c.data.toggles.sender ? b?.name ?? "" : ""}</p>
        </div>
        <div style={{ textAlign: "end", flex: "none" }}>
          <p style={{ fontSize: c.f(11), fontWeight: 800, color: o.title, textTransform: "uppercase", letterSpacing: `${c.tracking(0.08)}em`, fontFamily: c.headingFont, ...o.titleStyle }}>{c.titleText}</p>
          <p data-docno style={{ fontSize: fitPx(c.data.invoiceNumber, 220, c.f(12)), fontWeight: 700, color: o.name ?? c.ink, whiteSpace: "nowrap" }}>{c.iso(c.data.invoiceNumber)}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * The sign-off at the foot of the summary page and the line the signature rests on. Neither takes any room: where the
 * page reaches down to them they are not drawn, and the frame finds the signature another place.
 */
export function foot(c: Ctx, o: { thanks?: ReactNode; line: string; color: string; startInset?: number; bottom?: number; lineStyle?: CSSProperties; thanksWidth?: number }): ReactNode {
  if (c.hideSummary || c.continuation) return null;
  return (
    <>
      {o.thanks && <FootBlock side="start" inset={o.startInset ?? c.padX} bottom={o.bottom ?? c.s(4)} width={o.thanksWidth ?? c.s(300)}>{o.thanks}</FootBlock>}
      {c.signLine && (
        <FootBlock side="end" inset={c.padX} bottom={o.bottom ?? c.s(4)} width={c.s(210)}>
          {signLine(c, o)}
        </FootBlock>
      )}
    </>
  );
}

export function signLine(c: Ctx, o: { line: string; color: string; lineStyle?: CSSProperties }): ReactNode {
  return (
    <>
      <div data-sign-line aria-hidden style={{ borderTop: `1.5px solid ${o.line}`, ...o.lineStyle }} />
      <p style={{ marginTop: c.s(5), fontSize: c.f(11), color: o.color, textAlign: "center" }}>{c.labels.authorizedSignature}</p>
    </>
  );
}

/** "Thank you!" and the line under it, in the design's type. */
export function thanks(c: Ctx, o: { color: string; sub?: string; size: number; style?: CSSProperties; note?: boolean }): ReactNode {
  // The business's own footer says it on this page already.
  if (c.footerThanks) return null;
  const word = c.labels.thankYou || LABELS.thankYou;
  return (
    <>
      <p style={{ fontSize: fitPx(word, c.s(300), c.f(o.size), 0.6), fontWeight: 700, color: o.color, lineHeight: 1.15, fontFamily: c.headingFont, whiteSpace: "nowrap", ...o.style }}>{word}</p>
      {o.note !== false && <p style={{ marginTop: c.s(4), fontSize: c.f(12), color: o.sub ?? c.muted, ...c.wrap }}>{c.labels.thankYouNote || LABELS.thankYouNote}</p>}
    </>
  );
}

/** Table, moved text, summary, notes and any inline marks, in the order every template keeps. */
export function body(c: Ctx, o: { parties?: ReactNode; summary: ReactNode; style?: CSSProperties }): ReactNode {
  const cont = c.continued || c.continuation;
  return (
    <div style={{ paddingInline: c.padX, display: "flex", flexDirection: "column", position: "relative", ...o.style }}>
      {!cont && o.parties}
      {!cont && !c.remarksInBillTo && c.remarksBlock()}
      {c.table}
      {c.flowBlock}
      {o.summary}
      {c.notesBlock}
      {c.inlineMarks}
    </div>
  );
}
