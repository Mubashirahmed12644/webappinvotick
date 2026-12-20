"use client";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { InvoiceRenderData } from "@/lib/data";
import type { InvoiceLabels } from "@/lib/invoice-labels";

/** The smallest the text beside the totals is drawn: half size. Past this it moves, it is never cut. */
const MIN_FIT = 0.5;
/** With no totals box to sit beside, the tallest the block may be on the summary page, in sheet px. */
const MAX_WITHOUT_TOTALS = 300;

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
 * Isolated as a "use client" component because InvoiceDocument is also rendered in server components
 * (invoices/[id], i/[token]); the measure-and-fit runs on the client (offline WebView + web) and is a
 * no-op on the server (renders at natural size, then fits on hydration).
 */
export function SummaryLeftFitted({ data, labels, moved, onMoved, headingColor, textColor, headingFont, room, minFit }: { data: InvoiceRenderData; labels: InvoiceLabels; moved?: MovedText; onMoved?: (m: MovedText) => void; headingColor?: string; textColor?: string; headingFont?: string; room?: number; minFit?: number }) {
  // The catalogue templates (TemplateDocument) colour the headings and text with their own tokens. Today's
  // renderer passes none of these, so its markup is exactly what it was.
  const headStyle = headingColor || headingFont ? { color: headingColor, fontFamily: headingFont } : null;
  const bodyStyle = textColor ? { color: textColor } : null;
  const t = data.toggles;
  const showPayment = !!(t.payment && data.paymentInstructions) && !moved?.payment;
  const showTerms = !!(t.terms && data.terms) && !moved?.terms;
  const paged = !!(moved || onMoved);

  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const paymentRef = useRef<HTMLDivElement>(null);
  const termsRef = useRef<HTMLDivElement>(null);
  const [targetH, setTargetH] = useState<number | undefined>(undefined);
  const [scale, setScale] = useState(1);
  // A web font arriving changes how the text wraps without changing the totals box, so fit again then.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => { if (live) setFontsReady(true); });
    return () => { live = false; };
  }, []);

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
      // `room` (catalogue templates only): the block may be taller than the totals, up to this, when its text
      // needs it — so a few clauses of terms stay on the page beside the totals instead of moving or shrinking.
      let h = totalsH;
      if (room != null && totals && totalsH > 0) {
        content.style.setProperty("--fit", "1");
        const prevH = root.style.height;
        root.style.height = "auto";
        h = Math.max(totalsH, Math.min(room, content.scrollHeight));
        root.style.height = prevH;
      }
      const lowest = minFit ?? MIN_FIT;
      // A totals box that is there but not laid out (print hides the measuring copies) says nothing.
      if (totals && h <= 0) return;
      // Measure the natural (unscaled) content height, then compute the largest scale that fits the
      // totals height. Clamp so text never becomes unreadably small; `fits` says whether it all shows.
      const measure = (room: number) => {
        content.style.setProperty("--fit", "1");
        const natural = content.scrollHeight;
        const s = natural > room ? Math.max(lowest, room / natural) : 1;
        content.style.setProperty("--fit", String(s));
        return { s, fits: content.scrollHeight <= room + 1 };
      };
      if (!totals) {
        if (content.offsetWidth <= 0) return;
        const all = content.offsetHeight <= MAX_WITHOUT_TOTALS;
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
      const s = grow ? 1 : both.s;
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
  }, [data.paymentInstructions, data.terms, showPayment, showTerms, paged, onMoved, fontsReady, room, minFit]);

  if (!showPayment && !showTerms) return <div className="w-1/2" aria-hidden />;

  return (
    <div ref={rootRef} className="w-1/2" style={{ height: targetH }}>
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
          paddingTop: "calc(12px * var(--fit))",
        } as CSSProperties}
      >
        {showPayment && (
          <div ref={paymentRef}>
            <p className="font-extrabold text-[#1c1b1f]" style={{ fontSize: "calc(16px * var(--fit))", lineHeight: 1.2, ...headStyle }}>
              {labels.paymentInstructions}
            </p>
            <p className="whitespace-pre-line break-words" style={{ fontSize: "calc(14px * var(--fit))", lineHeight: 1.4, marginTop: "calc(4px * var(--fit))", ...bodyStyle }}>
              {data.paymentInstructions}
            </p>
          </div>
        )}
        {showTerms && (
          <div ref={termsRef}>
            <p className="font-extrabold text-[#1c1b1f]" style={{ fontSize: "calc(16px * var(--fit))", lineHeight: 1.2, ...headStyle }}>
              {labels.terms}
            </p>
            <p className="whitespace-pre-line break-words" style={{ fontSize: "calc(14px * var(--fit))", lineHeight: 1.4, marginTop: "calc(4px * var(--fit))", ...bodyStyle }}>
              {data.terms}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
