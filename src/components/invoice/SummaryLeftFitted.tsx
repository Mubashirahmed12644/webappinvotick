"use client";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { InvoiceRenderData } from "@/lib/data";
import { LABELS, type InvoiceLabels } from "@/lib/invoice-labels";
import { paymentQrOf } from "@/lib/payment-qr";
import { PaymentQrBlock } from "./PaymentQr";

/** The smallest the text beside the totals is drawn: half size. Past this it moves, it is never cut. */
const MIN_FIT = 0.5;
/** With no totals box to sit beside, the tallest the block may be on the summary page, in sheet px. */
const MAX_WITHOUT_TOTALS = 300;
/** Above the block, in sheet px: its own top padding at full size. */
const PAD_TOP = 12;
/** How far the text may shrink to keep an account number on one line: 14px becomes 10px, still read on paper. */
const ACCOUNT_FIT = 0.72;

/** Which of the two texts cannot be shown whole beside the totals. */
export type MovedText = { payment: boolean; terms: boolean };

/**
 * Payment Instructions + Terms & Conditions, rendered in the empty space to the LEFT of the totals
 * box and BOUND to that box's height. The block is capped to the totals height and its text is
 * auto-scaled (font-size) to fit, so it stays inside the same band as the totals and does not push
 * the invoice onto an extra page. The two fields each get their own container with proportional
 * spacing between them; everything scales together with the available height.
 *
 * Text too long to fit even at half size is NEVER cut (it was until 2026-12-11: the rest was simply
 * hidden). What happens to it depends on who is drawing:
 *  - the paging frame's measuring copy passes `onMoved` and is told which text does not fit;
 *  - the frame's pages pass `moved`, leave that text out here, and draw it whole on pages of its own
 *    (see A4PagedFrame);
 *  - a plain unpaged document passes neither, and the block grows to hold all of it.
 *
 * A "Scan to pay" code (`data.paymentQr`) stands here too: beside the text, next to the totals — or under it where the
 * page is too narrow for both (`stackQr`). It is never shrunk: the text is fitted round it, and the block is as tall
 * as the code needs even when the totals box is shorter.
 *
 * Isolated as a "use client" component because InvoiceDocument is also rendered in server components
 * (invoices/[id], i/[token]); the measure-and-fit runs on the client (offline WebView + web) and is a
 * no-op on the server (renders at natural size, then fits on hydration).
 */
/** The payment box as a framed card of its own (the Regalia design): its heading, width, frame and the code's size. */
export type PayCard = {
  heading: string; width: number; border: string; background: string; qrSize: number;
  /** A design's own frame (radius, border width, shadow, padding) laid over the default box. */
  boxStyle?: CSSProperties;
  /** A design's own heading (a label bar, a colour block). */
  headingStyle?: CSSProperties;
  /** The frame's padding and border above and below, in px, when they are not the default 24. */
  chrome?: number;
  /** Go on shrinking the text until it fits: a frame's own padding does not scale, so one ratio can stop short. */
  refit?: boolean;
};

export function SummaryLeftFitted({ data, labels, moved, onMoved, headingColor, textColor, headingFont, room, minFit, stackQr, spare, card }: { card?: PayCard; data: InvoiceRenderData; labels: InvoiceLabels; moved?: MovedText; onMoved?: (m: MovedText) => void; headingColor?: string; textColor?: string; headingFont?: string; room?: number; minFit?: number; stackQr?: boolean; spare?: number }) {
  // The catalogue templates (TemplateDocument) colour the headings and text with their own tokens. Today's
  // renderer passes none of these, so its markup is exactly what it was.
  const headStyle = headingColor || headingFont ? { color: headingColor, fontFamily: headingFont } : null;
  const bodyStyle = textColor ? { color: textColor } : null;
  const t = data.toggles;
  const showPayment = !!(t.payment && data.paymentInstructions) && !moved?.payment;
  const showTerms = !!(t.terms && data.terms) && !moved?.terms;
  const paged = !!(moved || onMoved);
  const qr = paymentQrOf(data);

  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const paymentRef = useRef<HTMLDivElement>(null);
  const termsRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const [targetH, setTargetH] = useState<number | undefined>(undefined);
  const [scale, setScale] = useState(1);
  // A web font arriving changes how the text wraps without changing the totals box, so fit again then.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => { if (live) setFontsReady(true); });
    return () => { live = false; };
  }, []);
  // A premium/ design brings faces of its own, which can arrive after `ready` was first answered (a design
  // switched in the same view): fit again then, or the text stays "too long" on the fallback face's measure.
  const [fontLoads, setFontLoads] = useState(0);
  const refit = !!card?.refit;
  useEffect(() => {
    if (!refit || !document.fonts?.addEventListener) return;
    const again = () => setFontLoads((n) => n + 1);
    document.fonts.addEventListener("loadingdone", again);
    void document.fonts.ready.then(again);
    return () => document.fonts.removeEventListener("loadingdone", again);
  }, [refit]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const content = contentRef.current;
    // Nothing to show beside the totals: nothing can be too long.
    if (!root || !content) {
      onMoved?.({ payment: false, terms: false });
      return;
    }

    const fit = () => {
      const totals = root.parentElement?.querySelector("[data-totals]") as HTMLElement | null;
      const totalsH = totals ? totals.offsetHeight : 0;
      // The code's own height, which nothing scales. Under the text it adds to the block; beside it, it is a floor.
      const qrH = qrRef.current?.offsetHeight ?? 0;
      const fixed = stackQr ? qrH : 0;
      // A card has no top padding of the block's, but its own padding and border round the code.
      const qrMin = qrH ? qrH + (card ? card.chrome ?? 24 : PAD_TOP) : 0;
      // `room` (catalogue templates only): the block may be taller than the totals, up to this, when its text
      // needs it — so a few clauses of terms stay on the page beside the totals instead of moving or shrinking.
      // `spare` (beside a code only): the page has this much empty paper under the totals. The code takes width from
      // the text, so the text would be drawn small to stay level with the totals while the paper under it stayed blank.
      let h = totalsH;
      const cap = room != null ? room + fixed : qrH && spare ? totalsH + spare : null;
      if (cap != null && totals && totalsH > 0) {
        content.style.setProperty("--fit", "1");
        const prevH = root.style.height;
        root.style.height = "auto";
        h = Math.max(totalsH, Math.min(cap, content.scrollHeight));
        root.style.height = prevH;
      }
      // The block is never shorter than its code: the room for it is kept, the text is what gives way.
      if (totals && totalsH > 0) h = Math.max(h, qrMin);
      const lowest = minFit ?? MIN_FIT;
      // A totals box that is there but not laid out (print hides the measuring copies) says nothing.
      if (totals && h <= 0) return;
      // Beside a code the column is narrow, and an account number must not be split across two lines: the text
      // shrinks until the longest word of the payment instructions fits (identifiers shrink, never truncate).
      // While it fits, wrapping inside a word stays off: Chrome's `break-word` can split off a last character
      // that had room. Below the floor the word wraps as before. Sets `--fit` and returns it.
      const fitAccount = (s: number) => {
        content.style.setProperty("--fit", String(s));
        const account = qrH && !stackQr ? (paymentRef.current?.lastElementChild as HTMLElement | null) : null;
        if (!account) return s;
        const overflows = () => account.scrollWidth > account.clientWidth;
        account.style.overflowWrap = "normal";
        if (!overflows()) return s;
        const narrower = Math.max(Math.min(s, ACCOUNT_FIT), (s * account.clientWidth) / account.scrollWidth - 0.01);
        content.style.setProperty("--fit", String(narrower));
        if (overflows()) account.style.overflowWrap = "";
        return narrower;
      };
      // Measure the natural (unscaled) content height, then compute the largest scale that fits the
      // totals height. Clamp so text never becomes unreadably small; `fits` says whether it all shows.
      const measure = (room: number) => {
        content.style.setProperty("--fit", "1");
        const natural = content.scrollHeight;
        let s = fitAccount(natural > room ? Math.max(lowest, (room - fixed) / Math.max(natural - fixed, 1)) : 1);
        while (card?.refit && s > lowest && content.scrollHeight > room + 1) s = fitAccount(Math.max(lowest, s - 0.03));
        return { s, fits: content.scrollHeight <= room + 1 };
      };
      if (!totals) {
        if (content.offsetWidth <= 0) return;
        if (qrH) setScale(fitAccount(1));
        const all = content.offsetHeight <= Math.max(MAX_WITHOUT_TOTALS + fixed, qrMin);
        onMoved?.({ payment: !all && showPayment, terms: !all && showTerms });
        return;
      }
      const both = measure(h);
      if (onMoved) {
        // Which text has to leave: only the terms when the payment instructions fit by themselves (they
        // are what the client pays from), only the payment instructions when the terms fit alone.
        const alone = (keep: HTMLElement | null, drop: HTMLElement | null) => {
          if (!keep || !drop) return false;
          drop.style.display = "none";
          const ok = measure(h).fits;
          drop.style.display = "";
          return ok;
        };
        if (both.fits) onMoved({ payment: false, terms: false });
        else if (alone(paymentRef.current, termsRef.current)) onMoved({ payment: false, terms: true });
        else if (alone(termsRef.current, paymentRef.current)) onMoved({ payment: true, terms: false });
        else onMoved({ payment: showPayment, terms: showTerms });
        measure(h);
      }
      // Unpaged and too long: let the block be as tall as its text, at its normal size.
      const grow = !both.fits && !paged;
      const s = grow ? fitAccount(1) : both.s;
      const height = grow ? undefined : h;
      content.style.setProperty("--fit", String(s));
      setScale((prev) => (Math.abs(prev - s) > 0.001 ? s : prev));
      setTargetH((prev) => (prev !== height ? height : prev));
    };

    fit();
    // Re-fit if the totals box changes height (theme/currency/data).
    const totals = root.parentElement?.querySelector("[data-totals]") as HTMLElement | null;
    const ro = new ResizeObserver(() => fit());
    if (totals) ro.observe(totals);
    return () => ro.disconnect();
  }, [data.paymentInstructions, data.terms, showPayment, showTerms, paged, onMoved, fontsReady, room, minFit, qr?.data, qr?.style, stackQr, spare, card?.width, card?.qrSize, fontLoads]);

  if (!showPayment && !showTerms && !qr) return <div className={card ? undefined : "w-1/2"} style={card ? { width: card.width, flex: "none" } : undefined} aria-hidden />;

  const paymentText = showPayment && (
    <div ref={paymentRef}>
      <p className="font-extrabold text-[#1c1b1f]" style={{ fontSize: "calc(16px * var(--fit))", lineHeight: 1.2, ...headStyle, ...card?.headingStyle }}>
        {card ? card.heading : labels.paymentInstructions}
      </p>
      <p className="whitespace-pre-line break-words" style={{ fontSize: "calc(14px * var(--fit))", lineHeight: 1.4, marginTop: "calc(4px * var(--fit))", ...bodyStyle }}>
        {data.paymentInstructions}
      </p>
    </div>
  );
  const termsText = showTerms && (
    <div ref={termsRef}>
      <p className="font-extrabold text-[#1c1b1f]" style={{ fontSize: "calc(16px * var(--fit))", lineHeight: 1.2, ...headStyle }}>
        {labels.terms}
      </p>
      <p className="whitespace-pre-line break-words" style={{ fontSize: "calc(14px * var(--fit))", lineHeight: 1.4, marginTop: "calc(4px * var(--fit))", ...bodyStyle }}>
        {data.terms}
      </p>
    </div>
  );
  const texts = (
    <>
      {paymentText}
      {termsText}
    </>
  );
  const code = qr && (
    <div ref={qrRef} style={{ flex: "none" }}>
      <PaymentQrBlock qr={qr} label={labels.scanToPay || LABELS.scanToPay} color={textColor} min={card?.qrSize} />
    </div>
  );

  return (
    <div ref={rootRef} className={card ? undefined : "w-1/2"} style={card ? { height: targetH, width: card.width, flex: "none" } : { height: targetH }}>
      <div
        ref={contentRef}
        style={{
          // CSS custom property drives every size below so one number scales the whole block.
          "--fit": scale,
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          gap: "calc(14px * var(--fit))",
          // Breathing room so the "Payment Instructions" heading doesn't sit flush against the table
          // above it. Scales with --fit so the fit math stays exact (padding + content = totals height).
          // A card has its own frame and padding, and starts level with the totals.
          paddingTop: card ? 0 : "calc(12px * var(--fit))",
        } as CSSProperties}
      >
        {card ? (
          <>
            {(showPayment || qr) && (
              <div data-paycard style={{ flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, border: `1.5px solid ${card.border}`, background: card.background, borderRadius: 18, padding: "10px 12px", ...card.boxStyle }}>
                {showPayment && <div style={{ flex: "1 1 0", minWidth: 0 }}>{paymentText}</div>}
                {code}
              </div>
            )}
            {termsText}
          </>
        ) : !qr ? (
          texts
        ) : (
          // Its own gap: the text column and the code are one child of the block.
          <div data-qr-row style={{ display: "flex", flexDirection: stackQr ? "column" : "row", alignItems: "flex-start", gap: stackQr ? 0 : 6 }}>
            {(showPayment || showTerms) && (
              <div style={{ flex: stackQr ? "none" : "1 1 0", width: stackQr ? "100%" : undefined, minWidth: 0, display: "flex", flexDirection: "column", gap: "calc(14px * var(--fit))" }}>
                {texts}
              </div>
            )}
            {code}
          </div>
        )}
      </div>
    </div>
  );
}
