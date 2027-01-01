"use client";

import { footerMode } from "@/lib/invotick-footer";
import { latchOnRemove, latchOnUrl, startLatch } from "@/lib/overlay-removal";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { FLOW, FooterControlButton, InvoiceDocument, InvoiceFooter, ITEM_ROW_MIN_H, ownFooterProps } from "./InvoiceDocument";
import type { MovedText } from "./SummaryLeftFitted";
import { paginateText, type FlowLine, type FlowPiece } from "@/lib/paginate-text";
import { paginateRows, type PageSlice } from "@/lib/paginate-rows";
import { type InvoiceLabels } from "@/lib/invoice-labels";
import { documentDir, documentLabelsFor, documentLanguage, pageLine } from "@/lib/document-language";
import { imageProxyUrl } from "@/lib/image";
import { PAYMENT_STAMP_SIZE, PAYMENT_STAMP_START, startInDirection } from "@/lib/overlay-start";
import { clampFrac, dragFrac, screenPerSheet } from "@/lib/overlay-drag";
import { PRINT_SCALE } from "@/lib/print-inset";
import type { InvoiceRenderData } from "@/lib/data";
import { resolveTemplate } from "@/lib/invoice-templates/resolve";
import { PREMIUM } from "./premium";
import { userLayersOf } from "@/lib/invoice-templates/userLayers";

/**
 * Renders an invoice across ONE OR MORE A4 pages (794×1123). The banner header, the
 * From / Bill To / Invoice Details section, the table column header and the Invotick footer repeat
 * on EVERY page; the totals summary appears ONLY on the LAST page. A "Page X of Y" line sits under
 * each footer.
 *
 * Payment Instructions / Terms too long to be shown whole beside the totals are left out of the summary
 * and drawn on pages of their own after it, split between lines — never cut.
 *
 * Line items FILL each page (page 1 gets the maximum that fits, not an even split); the last page —
 * which carries the summary box — holds fewer. Non-last pages are filled greedily, always leaving at
 * least one item for the summary page so it's never a lonely summary box. Which lines fit is decided
 * from the height EVERY line rendered at (`paginateRows`), never from one row's height — a line whose
 * description wraps is taller, and assuming otherwise put lines on no page at all (2026-10-03).
 *
 * Measured off-screen before first paint (no flicker) and scaled to the container width; multi-page
 * stacks vertically and scrolls.
 */
const SHEET_W = 794;
const SHEET_H = 1123;
// Fit the whole page as LARGE as it goes (default zoom = maximum). 1.0 = fill the pane; the small
// top/bottom stack padding (below) is what keeps a hair of breathing room, and it's accounted for in
// the scale so the full page still fits without scrolling.
const FIT_FACTOR = 1.0;
// Breathing room around the page, in SCREEN pixels — deliberately not sheet units, because the
// point is that the gap looks the same on all four sides, and a scaled unit would make the top and
// bottom differ from the left and right the moment the scale isn't 1.
const PAGE_MARGIN = 10;
// Width of the scroll bar, which `scrollbar-gutter: stable both-edges` reserves on BOTH sides —
// outside clientWidth, so it lands on top of PAGE_MARGIN and only on the left and right. The top and
// bottom have to add it back by hand or the sides end up twice the gap of the top (48px vs 24px on a
// Pixel, which is exactly what it looked like). Keep in step with the ::-webkit-scrollbar rule below.
const SCROLLBAR_W = 8;
// What the gap actually comes out as, vertically. Horizontally the same total is PAGE_MARGIN plus the
// reserved gutter; the app's preview sheet uses this number too, so the two must not drift.
const PAGE_INSET_Y = PAGE_MARGIN + SCROLLBAR_W;
// Blank margin below the promotional footer. Equal to the footer's side inset (the footer wrapper's
// paddingLeft/Right = 32) so the footer sits with the same gap on the left, right and bottom.
const FOOTER_BOTTOM_MARGIN = 32;

// ── Where a stamp / signature starts when the invoice has no saved position ───────────────────────
//
// One unit of the app's invoice canvas, in sheet pixels. The app draws the document 595 units wide
// (invoicePdf/SharedComponents.kt) and this sheet is 794px wide, so the app's "dp" and our px are NOT
// the same length — a gap copied across as a bare number lands in the wrong place. Everything below
// that came from a native number is converted through this.
const APP_UNIT = SHEET_W / 595;
// The gap between the end of the "SHIPPING" row label and the left edge of the stamp. The owner
// halved it from 3 to 1.5 on 2026-09-23 — the stamp was starting too far into the figures column.
const STAMP_LABEL_GAP = 1.5 * APP_UNIT;
// Native's DraggableSignatureModule.getInitialPosition: right edge, minus room for a stamp beside it,
// minus a horizontal padding and a spacing — all as ratios of the canvas width.
const SIG_H_PADDING_RATIO = 0.02;
const SIG_SPACING_RATIO = 0.03;
const SIG_V_PADDING_RATIO = 0.027;
// Fallbacks, used only where the layout cannot be measured (a server render — the OG card, and the
// first paint before useLayoutEffect runs). These ARE the measured numbers for the ordinary invoice
// (2026-09-23, six items): SHIPPING's label ends at 0.6791 of the sheet, the totals box starts at
// 0.5351, and the signature lands just under it. They are a starting point, not a guess at the
// layout — the effect below replaces them with what this document actually rendered.
const STAMP_DEFAULT_FRAC = { x: 0.682, y: 0.535 };
const SIGNATURE_DEFAULT_FRAC = { x: 0.572, y: 0.739 };
/** With the automatic PAID stamp on the totals, the company stamp's own start is beside the signature (owner, 2026-12-22). */
const STAMP_BESIDE_PAID_FRAC = { x: 0.36, y: 0.725 };

/**
 * A stamp or signature box on the page: touch it and it is selected AND in your hand; drag to move it.
 *
 * Decision 0204 — what the owner's Pixel showed (2026-09-30) and what each rule here answers:
 *
 *  1. SELECTION IS ON THE FIRST TOUCH. It used to be decided on the finger's RELEASE, and only if the finger had
 *     moved less than 6 px since it landed — so a tap with any wobble selected nothing and the stamp "needed
 *     tapping again" (measured: 12 of 36 taps selected, none at touch-down). Now `pointerdown` selects and
 *     starts the drag together, so there is no tap to repeat and a grab-and-move is one gesture.
 *  2. THE BOX FOLLOWS THE FINGER, EXACTLY. Its place is where it was grabbed plus the pointer's TOTAL movement,
 *     divided by the scale of the sheet AS DRAWN (measured once, at the grab — never assumed, never read per move),
 *     so a jump of any size lands where the finger is and nothing accumulates. It moves by a transform on the
 *     compositor (no layout, no React render per move) and the pointer is captured, so a finger that leaves the
 *     box keeps it.
 *  3. THE WHOLE BOX STAYS ON THE SHEET (`clampFrac`), on all four sides; the stored value is only ever
 *     written by a move, and a stored position outside the page is just drawn inside it.
 *  4. WHO OWNS WHICH GESTURE, deliberately:
 *       - one finger on a box → the box (`touch-action: pinch-zoom` from the first touch, so the browser never
 *         takes the gesture for a scroll and cancels it half way — that was the other half of "tap again");
 *       - a second finger anywhere → the page: the drag is abandoned, the box goes back to where it was, and the
 *         browser's pinch-zoom runs;
 *       - one finger anywhere else → the page's (scroll, pan), and the box is deselected;
 *       - the host (the app's WebView) is told the box is held from the grab until it ends by ANY route —
 *         release, cancel, abandon, lost capture, unmount — so it stops treating touches as a drag.
 */
// Selecting a box, or ending a drag, changes this frame's own state — and rendering the frame again used to
// render every page's whole document again with it (two hidden measuring copies and each page). The documents
// do not depend on which overlay is selected or where one is, so they are memoised: the same props, no render.
const DocBody = memo(InvoiceDocument);

const NOTHING_MOVED: MovedText = { payment: false, terms: false };
const noSubscription = () => () => {};

/**
 * Every line of a block of text as the browser laid it out: where it starts in the string and where it sits.
 * Read from the characters' own boxes, so it holds for any script, right-to-left text, blank lines and one
 * unbroken word as much as for English prose. `k` turns screen px back into sheet px.
 */
function laidOutLines(el: HTMLElement, k: number): FlowLine[] {
  const node = el.firstChild as Text | null;
  if (!node) return [];
  const range = document.createRange();
  const origin = el.getBoundingClientRect().top;
  // The middle of the first character drawn at or after `i`; null when nothing after it is drawn.
  const middle = (i: number) => {
    for (let j = i; j < node.length; j++) {
      range.setStart(node, j);
      range.setEnd(node, j + 1);
      const r = range.getClientRects()[0];
      if (r && r.height > 0) return (r.top + r.height / 2 - origin) / k;
    }
    return null;
  };
  const lines: FlowLine[] = [];
  let start = 0;
  let y = middle(0);
  while (y != null) {
    lines.push({ start, top: y });
    // The next line starts at the first character that sits more than half a line below this one.
    let lo = start + 1, hi = node.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const at = middle(mid);
      if (at == null || at > y + FLOW.lineHeight / 2) hi = mid;
      else lo = mid + 1;
    }
    if (lo >= node.length) break;
    // Never between the two halves of one emoji.
    const code = node.data.charCodeAt(lo);
    start = code >= 0xdc00 && code <= 0xdfff && lo - 1 > start ? lo - 1 : lo;
    y = middle(lo);
  }
  return lines;
}

const GRAB_SLOP = 4; // screen px: below this a touch is a tap — it selects, and does not write a position

/** The sizes a stamp or signature has when nobody has chosen one: none sent, the app's default, the web's. */
const isDefaultSize = (v: number | null | undefined) => v == null || Math.abs(v - 0.168) < 0.0005 || Math.abs(v - 0.189) < 0.0005;
/** How far a default-sized mark may be drawn smaller to stay off the text: 0.6 of the default is still over 2 cm on paper. */
const MARK_STEPS = [1, 0.85, 0.72, 0.6] as const;

function DraggableOverlay({
  url, alt, size, frac, selected, sheetW, sheetH, onSelect, onCommit, onRemove,
}: {
  url: string;
  alt: string;
  size: number;
  /** Where the box is drawn: already held inside the sheet. */
  frac: { x: number; y: number };
  selected: boolean;
  sheetW: number;
  sheetH: number;
  onSelect: () => void;
  onCommit: (x: number, y: number) => void;
  onRemove: () => void;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; fx: number; fy: number; cx: number; cy: number; k: number; moved: boolean } | null>(null);

  const tellHost = (v: boolean) => {
    try {
      (window as unknown as { AndroidStamp?: { setDragging?: (b: boolean) => void } })
        .AndroidStamp?.setDragging?.(v);
    } catch { /* not hosted by the app */ }
  };

  /** Put the box back where the grab found it and let the host go. Safe to call at any time, any number of times. */
  const abandon = () => {
    drag.current = null;
    const el = elRef.current;
    if (el) { el.style.transform = ""; el.style.willChange = ""; }
    tellHost(false);
  };

  // Unmounting mid-grab (a new document arrives, the page is replaced) must not leave the host believing a box is held.
  useEffect(() => () => { if (drag.current) { drag.current = null; tellHost(false); } }, []);

  return (
    <div
      ref={elRef}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        // A second finger is a pinch, and a pinch is always the page's — whichever box it landed on.
        if (!e.isPrimary) { abandon(); return; }
        // This box has the touch: the sheet's "tap elsewhere deselects" must not also run for it.
        e.stopPropagation();
        const el = e.currentTarget as HTMLElement;
        // Measured once per grab: how many screen px one sheet px is, right now, wherever the page is zoomed to.
        const k = screenPerSheet(el.parentElement?.getBoundingClientRect().width ?? 0, sheetW);
        drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, fx: frac.x, fy: frac.y, cx: frac.x, cy: frac.y, k, moved: false };
        try { el.setPointerCapture(e.pointerId); } catch { /* no active pointer */ }
        el.style.willChange = "transform";
        // Tell the Android host the box owns this gesture now.
        //
        // Its touch listener otherwise reads a downward drag on a page with nothing left to scroll as "the user
        // wants the sheet", hands the gesture away, and the box stops after a few pixels. Harmless in a browser,
        // where the interface does not exist.
        tellHost(true);
        if (!selected) onSelect(); // the FIRST touch selects
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) > GRAB_SLOP) d.moved = true;
        const p = dragFrac({ start: { x: d.fx, y: d.fy }, dx, dy, k: d.k, sizePx: size, sheetW, sheetH });
        d.cx = p.x; d.cy = p.y;
        // translate3d, not left/top.
        //
        // Changing left or top asks the browser to lay the document out again on every pointer move, and this
        // document is an A4 page carrying base64 images. A transform is composited on the GPU and skips layout
        // and paint entirely. The element's own left/top stay where they were, so the offset is a delta from
        // that origin, cleared on release once the new left/top is written.
        const el = elRef.current;
        if (el) el.style.transform = `translate3d(${(p.x - d.fx) * sheetW}px, ${(p.y - d.fy) * sheetH}px, 0)`;
      }}
      onPointerCancel={(e) => {
        // The browser took the gesture (a pinch began, the system claimed it): the box stays where it was.
        if (drag.current && e.pointerId !== drag.current.id) return;
        abandon();
      }}
      onLostPointerCapture={(e) => {
        // After a normal release `drag` is already null and this does nothing; it matters only for a capture
        // taken away mid-drag, which must not leave the box half way and the host waiting.
        if (drag.current && e.pointerId === drag.current.id) abandon();
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (d && e.pointerId !== d.id) return;
        const el = elRef.current;
        drag.current = null;
        try { (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId); } catch { /* not captured */ }
        // Told on EVERY release, before anything can return early. The host's own touch listener has already seen
        // this release (it runs before the page's), so what it reads of "held" for this touch is still set.
        tellHost(false);
        if (!el) return;
        el.style.willChange = "";
        if (!d || !d.moved) { el.style.transform = ""; return; }
        // Write the new place and drop the transform in the same task, so no frame shows the box at its old
        // left/top (the move undone) or at the new left/top plus the drag (the move applied twice). React then
        // renders the same numbers.
        el.style.left = `${d.cx * sheetW}px`;
        el.style.top = `${d.cy * sheetH}px`;
        el.style.transform = "";
        onCommit(d.cx, d.cy);
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: "absolute",
        left: frac.x * sheetW,
        top: frac.y * sheetH,
        width: size,
        height: size,
        zIndex: 20,
        cursor: selected ? "grab" : "pointer",
        // One finger on a box is the box's, from the very first touch; two fingers still belong to the page.
        //
        // touch-action is read when a touch STARTS and cannot be changed under a finger already down — so it
        // cannot depend on `selected`, which only becomes true because this touch landed. It was "auto" until a
        // box was selected, which let the browser claim a first touch that wandered a few pixels as a scroll and
        // cancel it: no selection, no move, and a second tap. It was "none" once, which swallowed the pinch.
        // pinch-zoom keeps the pinch and nothing else; the handlers abandon the drag when a second finger lands.
        touchAction: "pinch-zoom",
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        WebkitTapHighlightColor: "transparent",
        // Light dashed selection container (mirrors native drawSelectionUI).
        border: selected ? "1.5px dashed rgba(37,99,235,0.85)" : undefined,
        background: selected ? "rgba(37,99,235,0.10)" : undefined,
        borderRadius: selected ? 4 : undefined,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none", userSelect: "none" }} />
      {selected &&
        ([[-4, -4], [-4, undefined], [undefined, -4], [undefined, undefined]] as const).map((c, ci) => (
          <span key={ci} style={{ position: "absolute", width: 8, height: 8, borderRadius: "50%", background: "rgba(37,99,235,1)", border: "1.5px solid #fff", left: c[0] === undefined ? undefined : c[0], right: c[0] === undefined ? -4 : undefined, top: c[1] === undefined ? undefined : c[1], bottom: c[1] === undefined ? -4 : undefined }} />
        ))}
      {/* Remove (×) affordance — only while selected. Sits just above the top-right corner; its own
          pointerdown is swallowed so it neither starts a drag nor bubbles to the sheet's deselect. */}
      {selected && (
        <button
          type="button"
          aria-label={`Remove ${alt.toLowerCase()}`}
          onPointerDown={(e) => { e.stopPropagation(); }}
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          style={{
            position: "absolute", top: -14, right: -14, width: 26, height: 26, padding: 0,
            borderRadius: "50%", border: "1.5px solid #fff", background: "#e53935", color: "#fff",
            fontSize: 16, lineHeight: "22px", fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 1px 4px rgba(0,0,0,0.3)", touchAction: "none",
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

/**
 * Read-only positioned overlay — same footprint/position as DraggableOverlay (left/top = frac×sheet,
 * size px) but no selection/drag. Used for the receiver-facing views (OG-link /i/{token}) so the
 * stamp/signature render at the SAME saved position as the editable app WebView, instead of falling
 * back to InvoiceDocument's inline slot. Keeps all HTML views pixel-identical.
 */
function StaticOverlay({
  url, alt, size, frac, sheetW, sheetH,
}: {
  url: string;
  alt: string;
  size: number;
  frac: { x: number; y: number };
  sheetW: number;
  sheetH: number;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      draggable={false}
      style={{
        position: "absolute",
        left: frac.x * sheetW,
        top: frac.y * sheetH,
        width: size,
        height: size,
        objectFit: "contain",
        pointerEvents: "none",
        userSelect: "none",
        zIndex: 20,
      }}
    />
  );
}

export function A4PagedFrame({
  data,
  qrDataUrl,
  zoomable,
  draggableStamp,
  onStampMove,
  onSignatureMove,
  onStampRemove,
  onSignatureRemove,
  onAtTopChange,
  footerControl,
  onFooterControl,
  labels,
  dir: dirProp,
}: {
  data: InvoiceRenderData;
  qrDataUrl?: string | null;
  zoomable?: boolean;
  // When true the stamp + signature become draggable overlays (app editing WebView, not receiver).
  draggableStamp?: boolean;
  // Report an overlay's new position as fractions of the sheet (0..1) so the app can persist it.
  onStampMove?: (xFrac: number, yFrac: number) => void;
  onSignatureMove?: (xFrac: number, yFrac: number) => void;
  // Report that the user removed an overlay so the app can drop it from the invoice.
  onStampRemove?: () => void;
  onSignatureRemove?: () => void;
  // Whether the page stack is scrolled to the very top. The app's bottom sheet uses this to decide
  // who owns a downward drag: the invoice scrolls until it can't, then the sheet takes over. The
  // host has to be told because the scrolling happens on a div inside the WebView, so the native
  // view's own canScrollVertically() would always say "no" and break multi-page scrolling.
  onAtTopChange?: (atTop: boolean) => void;
  // The app preview's button on the footer (decision 0151): "remove" for a free account, "edit" for a
  // premium one, with its words. Only the app's own preview passes it — never the share page, its
  // print, or a PDF — so no copy of the document that leaves the phone can carry it.
  footerControl?: { kind: "remove" | "edit"; label: string } | null;
  onFooterControl?: () => void;
  // Localised invoice labels + reading direction (shared invoice → receiver's language).
  labels?: InvoiceLabels;
  dir?: "ltr" | "rtl";
}) {
  // The caller's direction (a translation's), else the document's own: an Arabic document reads right to left
  // (decision 0187). Every document that is not Arabic, with no direction passed, is "ltr" exactly as before.
  const dir = dirProp ?? documentDir(data.language);
  const containerRef = useRef<HTMLDivElement>(null);
  // Whether the pages carry a footer band at all: the Invotick one (free), the business's own one in the
  // same band (premium, decision 0151), or none (premium without one, decision 0147).
  const branded = footerMode(data) !== "none";
  const ownProps = ownFooterProps(data);

  // Report a pull past the top, so a host that has a sheet below can close it.
  //
  // Passive, and that is the whole design. A passive listener cannot preventDefault, so it cannot
  // touch the scroll — which matters because two earlier attempts here broke panning outright: a
  // React onTouchMove (non-passive), and an overscroll-behavior rule that blocked the very scroll
  // chaining a zoomed page needs. Both were measured breaking it; this one was measured not to.
  //
  // Only from the top, and only single-finger: a pinch is a zoom, and a scroll that happens to
  // reach the top mid-way is still the page's own.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let startY = 0;
    const down = (e: TouchEvent) => { startY = e.touches[0]?.clientY ?? 0; };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 1 || el.scrollTop > 0) return;
      const dy = (e.touches[0]?.clientY ?? 0) - startY;
      if (dy <= 0) return;
      try {
        (window as unknown as { AndroidStamp?: { onPullDownAtTop?: (d: number) => void } })
          .AndroidStamp?.onPullDownAtTop?.(dy);
      } catch { /* not hosted by the app */ }
    };
    // The release, which is where the host actually decides. Without it the host is told how far
    // the finger has travelled and never told it stopped — so the pull is measured and then nothing
    // happens, which reads exactly like the gesture not working at all.
    //
    // touchcancel as well as touchend: the system can take the gesture away (a call arriving, a
    // back swipe), and a host left waiting for an end that never comes stays half-pulled.
    const up = () => {
      try {
        (window as unknown as { AndroidStamp?: { onPullEnd?: () => void } })
          .AndroidStamp?.onPullEnd?.();
      } catch { /* not hosted by the app */ }
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    el.addEventListener("touchcancel", up, { passive: true });
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
    };
  }, []);
  const withTotalsRef = useRef<HTMLDivElement>(null);
  const noTotalsRef = useRef<HTMLDivElement>(null);
  // A catalogue template draws page 2 onward with a compact header instead of its masthead, so those pages are
  // a different shape and are measured on copies of their own. Today's look (no template) has neither copy.
  const tpl = useMemo(() => resolveTemplate(data), [data]);
  const laterWithRef = useRef<HTMLDivElement>(null);
  const laterNoRef = useRef<HTMLDivElement>(null);
  const allItems = tpl ? data.items : undefined;
  // The person's own page wash on a catalogue design runs under the footer band too, so the band is not a white stripe across it.
  const userWash = !!(tpl && userLayersOf(data, tpl.tokens, imageProxyUrl)?.page);
  // A Premium design with its own paper (cream, a drafting grid, a column down the side) paints the whole sheet, the
  // footer band's margins included; a person's own page wash takes its place.
  const paint = tpl && !userWash ? PREMIUM[tpl.entry.compose?.header ?? ""]?.sheet?.(tpl.tokens, { footer: branded, rtl: dir === "rtl" }) ?? null : null;
  const sheetFill = paint ?? "#fff";
  const footerMeasureRef = useRef<HTMLDivElement>(null);
  const flowMeasureRef = useRef<HTMLDivElement>(null);
  const summarySheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  // Each page's lines and how many rows its table draws (its lines plus the blank rows that still fit,
  // up to the native minimum of 9). Padding only with blank rows that fit matters: a tall
  // payment/terms block used to push the min-9 padding past the page bottom, which overflowed and
  // made flexbox squeeze the fixed header (its image height "shrank").
  const [pages, setPages] = useState<PageSlice[]>([{ start: 0, count: 0, summary: true, padRows: 9 }]);
  // Measured footer height — the per-page content area is (SHEET_H − footerH) so the trailing
  // summary can anchor (mt-auto) to just above the footer instead of floating under the table.
  const [footerH, setFooterH] = useState(110);
  // Payment Instructions / Terms that do not fit beside the totals, as the probe copy reports them, and the
  // pages they were cut into. The probe is mounted on the client only, so a server render is unchanged.
  const [movedText, setMovedText] = useState<MovedText>(NOTHING_MOVED);
  // Empty paper under the totals on the summary page, in sheet px: what the text beside a payment code may grow into.
  const [spare, setSpare] = useState(0);
  const [textPages, setTextPages] = useState<FlowPiece<keyof MovedText>[][]>([]);
  const probing = useSyncExternalStore(noSubscription, () => true, () => false);
  const onMovedText = useCallback((m: MovedText) => {
    setMovedText((prev) => (prev.payment === m.payment && prev.terms === m.terms ? prev : m));
  }, []);
  const hasSideText = !!((data.toggles.payment && data.paymentInstructions) || (data.toggles.terms && data.terms));
  const flow = useMemo(() => {
    const out: FlowPiece<keyof MovedText>[] = [];
    if (movedText.payment && data.toggles.payment && data.paymentInstructions) out.push({ key: "payment", text: data.paymentInstructions });
    if (movedText.terms && data.toggles.terms && data.terms) out.push({ key: "terms", text: data.terms });
    return out;
  }, [movedText, data]);
  // A web font arriving re-wraps the long text, sometimes without changing its height.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => { if (live) setFontsReady(true); });
    return () => { live = false; };
  }, []);
  // Which page (1-based) is currently in view — drives the "N / total" scroll indicator on multi-page.
  const [currentPage, setCurrentPage] = useState(1);

  // Draggable overlays (stamp + signature) — positions as fractions of the sheet. Native parity
  // (SharedComponents.kt): an overlay must be SELECTED (single tap → light dashed container) before it
  // can be dragged; while unselected it never grabs the pointer, so a finger landing on it during a
  // pinch passes straight through to zoom/pan. Only ONE overlay is selected at a time.
  // The user's OWN (company) stamp + signature — draggable overlays.
  // Always rendered as positioned overlays (draggable in the app WebView, static elsewhere) so every
  // HTML view — offline bundle, online /embed/render, AND the OG-link — places the stamp/signature at
  // the user's saved fraction. (Previously these were null unless draggable, which forced the OG view
  // onto InvoiceDocument's inline slot: fixed position + an "Authorized signature" label native never
  // shows. The inline slot is now always hidden below.)
  const stampUrl = imageProxyUrl(data.stampImage);
  const signatureUrl = imageProxyUrl(data.signatureImage);
  // The auto PAID / PARTIALLY-PAID stamp — a SEPARATE overlay pinned to the totals box, shown
  // alongside (not instead of) the company stamp.
  //
  // Never on an estimate: a PAID stamp across a price that is still being quoted is the kind of
  // thing a client screenshots. The app should not be sending one, and this is the last line of
  // defence if it ever does.
  const paymentStampUrl = data.documentType === "ESTIMATE" ? null : imageProxyUrl(data.paymentStampImage);

  // The footer is the one place the caller's `labels` were not reaching: it carries its own default,
  // so an estimate whose caller passed nothing printed "Invoice generated using Invotick" under it.
  // A French document (decision 0185) carries its own French labels; absent language = English as before.
  const docLabels = labels ?? documentLabelsFor(data);
  const docLang = documentLanguage(data.language);
  // Overlay sizes (px) from the saved fractions; payment stamp keeps its own slightly larger size.
  const stampSizePx = (data.stampSize ?? 0.189) * SHEET_W;
  const sigSizePx = (data.signatureSize ?? 0.189) * SHEET_W;
  // Company stamp: start where the user last dragged it (data.stampOffset); with no saved position it
  // starts inside the totals box, a hair after the "SHIPPING" row label — the empty strip between the
  // row labels and the figures, which is where the app puts it (DraggableStampModule). The exact spot
  // is measured from the rendered page by the effect below; this is the pre-measurement value.
  // A place the user gave is kept in either direction; only a default is mirrored for a right-to-left page, whose
  // totals box is on the left (decision 0187 — the native renderer's rule).
  const [stampFrac, setStampFrac] = useState(() =>
    data.stampOffsetX != null && data.stampOffsetY != null
      ? { x: data.stampOffsetX, y: data.stampOffsetY }
      : startInDirection(paymentStampUrl ? STAMP_BESIDE_PAID_FRAC : STAMP_DEFAULT_FRAC, stampSizePx / SHEET_W, dir));
  const [sigFrac, setSigFrac] = useState(() =>
    data.signatureOffsetX != null && data.signatureOffsetY != null
      ? { x: data.signatureOffsetX, y: data.signatureOffsetY }
      : startInDirection(SIGNATURE_DEFAULT_FRAC, sigSizePx / SHEET_W, dir));
  // Payment stamp lives on the totals box (its top line is aligned by the effect below). Its x is the over-totals
  // slot for the page's direction: right to left, the totals box is on the left, and so is the stamp.
  const [paymentStampFrac, setPaymentStampFrac] = useState(PAYMENT_STAMP_START);
  const paymentStampAt = startInDirection(paymentStampFrac, PAYMENT_STAMP_SIZE, dir);
  // What is DRAWN is held inside the sheet (decision 0204); what is STORED is left alone. A position saved
  // outside the page — an older build's clamp let a box out through the right and bottom edges — is shown
  // inside it, and is rewritten only if the user moves it. A position inside comes back as the same numbers.
  // A Premium design draws a default-sized mark smaller where the page has no room for the full one; a place the
  // user gave is drawn at the full size, as it always was.
  const [stampFit, setStampFit] = useState(1);
  const [sigFit, setSigFit] = useState(1);
  const stampDrawPx = data.stampOffsetX != null && data.stampOffsetY != null ? stampSizePx : stampSizePx * stampFit;
  const sigDrawPx = data.signatureOffsetX != null && data.signatureOffsetY != null ? sigSizePx : sigSizePx * sigFit;
  const stampShown = clampFrac(stampFrac, stampDrawPx, SHEET_W, SHEET_H);
  const sigShown = clampFrac(sigFrac, sigDrawPx, SHEET_W, SHEET_H);
  const [selectedOverlay, setSelectedOverlay] = useState<"stamp" | "signature" | null>(null);
  // Local removal — hides the overlay immediately; the app persists it via onStamp/SignatureRemove.
  // Remembered against the picture removed, and let go when the app sends another (or none): a flag that stayed set hid every
  // stamp applied after a removal (owner, 2026-12-21). Adjusting state during render is React's own pattern for this.
  const [stampLatchState, setStampLatch] = useState(() => startLatch(stampUrl));
  const stampLatch = latchOnUrl(stampLatchState, stampUrl);
  if (stampLatch !== stampLatchState) setStampLatch(stampLatch);
  const stampRemoved = stampLatch.removed;
  const [signatureLatchState, setSignatureLatch] = useState(() => startLatch(signatureUrl));
  const signatureLatch = latchOnUrl(signatureLatchState, signatureUrl);
  if (signatureLatch !== signatureLatchState) setSignatureLatch(signatureLatch);
  const signatureRemoved = signatureLatch.removed;

  const totalItems = data.items.length;

  useLayoutEffect(() => {
    const measure = () => {
      const withT = withTotalsRef.current;
      const noT = noTotalsRef.current;
      if (!withT || !noT) return;

      // ── Which lines go on which page ──
      //
      // Read off the two hidden copies, laid out at the sheet's own 794px. Every height is measured —
      // the whole copy, its table body, and each line's own row — because a line whose description
      // wraps is taller than one that does not, and one row's height standing in for every row's put
      // lines past the bottom of a page and onto none (2026-10-03).
      //
      // `k` turns screen pixels back into sheet pixels should anything above this frame scale it.
      // A copy with no layout (width 0: hidden, or print media, which hides `.a4-measure`) has nothing
      // to say, and the pages stay as they were rather than being re-cut from zeros — zeros once made
      // every line look 0px tall, which is one page holding the whole invoice, cut at its bottom.
      const wr = withT.getBoundingClientRect();
      const nr = noT.getBoundingClientRect();
      if (wr.width > 0 && nr.width > 0) {
        const k = wr.width / SHEET_W;
        // A premium document has no footer band (decision 0147): its content area runs down to the
        // bottom margin, where "Page X of Y" still sits.
        const footerHMeasured = branded ? footerMeasureRef.current?.offsetHeight ?? 100 : 0;
        setFooterH(footerHMeasured);
        const usableH = SHEET_H - footerHMeasured - FOOTER_BOTTOM_MARGIN - 10;
        const bodyH = (copy: HTMLElement) => (copy.querySelector("tbody")?.getBoundingClientRect().height ?? 0) / k;
        // Everything but the rows ("chrome"): header, parties, the table's head and border, and — on
        // the copy that has it — the summary.
        const chromeWith = wr.height / k - bodyH(withT);
        const chromeNo = nr.height / k - bodyH(noT);
        const rows = [...noT.querySelectorAll("tbody tr")] as HTMLElement[];
        const rowHeights = data.items.map((_, i) => (rows[i]?.getBoundingClientRect().height ?? 0) / k);
        // A blank padding row has no content, so it is exactly the row minimum; measured where the
        // copy happens to draw one.
        const blank = rows[totalItems];
        const blankRowHeight = blank ? blank.getBoundingClientRect().height / k : ITEM_ROW_MIN_H;
        // A template's later pages: everything but the rows on the compact-header copies.
        const lw = laterWithRef.current;
        const ln = laterNoRef.current;
        const later = tpl && lw && ln && lw.getBoundingClientRect().width > 0
          ? {
              laterRoomWithSummary: usableH - (lw.getBoundingClientRect().height / k - bodyH(lw)),
              laterRoomWithoutSummary: usableH - (ln.getBoundingClientRect().height / k - bodyH(ln)),
            }
          : {};
        const cut = paginateRows({
          rowHeights,
          blankRowHeight,
          roomWithoutSummary: usableH - chromeNo,
          roomWithSummary: usableH - chromeWith,
          ...later,
        });
        setPages(cut);
        const last = cut[cut.length - 1];
        const roomLast = (cut.length > 1 ? later.laterRoomWithSummary : undefined) ?? usableH - chromeWith;
        const drawn = rowHeights.slice(last.start, last.start + last.count).reduce((a, b) => a + b, 0) + (last.padRows - last.count) * blankRowHeight;
        setSpare(Math.max(0, Math.floor(roomLast - drawn)));

        // ── The pages for text that does not fit beside the totals ──
        const moved = flowMeasureRef.current;
        const block = moved?.querySelector("[data-flow]");
        if (!moved || !block) {
          setTextPages((prev) => (prev.length ? [] : prev));
        } else {
          const sections = flow.map((f) => {
            const el = moved.querySelector(`[data-flow-text="${f.key}"]`) as HTMLElement | null;
            return { ...f, lines: el ? laidOutLines(el, k) : [] };
          });
          // What stands above the block (header, parties) repeats on each of these pages.
          const above = (block.getBoundingClientRect().top - moved.getBoundingClientRect().top) / k;
          setTextPages(paginateText({ sections, room: Math.max(usableH - above - 6, 100), ...FLOW }));
        }
      }

      // ── How big a page is drawn ──
      const container = containerRef.current;
      if (!container) return;
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      // Fit ONE whole page to the pane (width OR height, whichever is tighter) at max zoom —
      // single- and multi-page alike, so a multi-page invoice opens on its full first page and the
      // rest are reached by scrolling down. Accounts for the top/bottom stack padding.
      // Fit inside the margin on every side. cw already excludes the reserved scrollbar gutters, so
      // horizontally we only subtract PAGE_MARGIN; vertically we subtract the gutter as well, which
      // is what makes the visible gap the same on all four sides.
      const s = Math.min(
        (cw - PAGE_MARGIN * 2) / SHEET_W,
        (ch - PAGE_INSET_Y * 2) / SHEET_H,
      ) * FIT_FACTOR;
      if (s > 0 && isFinite(s)) setScale(s);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    if (withTotalsRef.current) ro.observe(withTotalsRef.current);
    if (noTotalsRef.current) ro.observe(noTotalsRef.current);
    if (flowMeasureRef.current) ro.observe(flowMeasureRef.current);
    if (laterWithRef.current) ro.observe(laterWithRef.current);
    if (laterNoRef.current) ro.observe(laterNoRef.current);
    return () => ro.disconnect();
  }, [data, qrDataUrl, totalItems, branded, flow, fontsReady, tpl]);

  // Align the payment stamp's TOP edge to the totals box's top line (native parity — the auto stamp
  // sits over the totals). Measured from the rendered summary page so it tracks the totals wherever
  // pagination places it (single- or multi-page last page). Only y is derived; x keeps the
  // over-totals slot. Scale cancels out in the top/height ratio. Runs after layout, before paint.
  useLayoutEffect(() => {
    if (!paymentStampUrl) return;
    const sheet = summarySheetRef.current;
    if (!sheet) return;
    const totals = sheet.querySelector("[data-totals]") as HTMLElement | null;
    if (!totals) return;
    const sr = sheet.getBoundingClientRect();
    const tr = totals.getBoundingClientRect();
    if (sr.height <= 0) return;
    const yFrac = (tr.top - sr.top) / sr.height;
    // Guard avoids a render loop and won't nudge an already-aligned stamp.
    setPaymentStampFrac((f) => (Math.abs(f.y - yFrac) < 0.002 ? f : { x: f.x, y: yFrac }));
  }, [pages, scale, data, paymentStampUrl]);

  // Place a stamp / signature that has NO saved position, from what this document actually rendered.
  //
  // The app hard-codes its two defaults as fractions of its canvas, which is fine for a canvas it
  // draws itself and wrong here: the summary was rebuilt (native-parity side-by-side layout), so the
  // row a fraction used to land on is not the row it lands on now. Every number below is read off the
  // rendered summary page instead — the stamp sits against the end of the SHIPPING label wherever
  // that label ends, in any language, and the signature sits above whatever footer this document has.
  //
  // It keeps following the layout — it does NOT place once and latch. The page settles over two or
  // three passes (the footer band is measured, then pagination, then the fit scale), and a default
  // frozen on the first of those sat about 1.5px off where the finished page wanted it. It stops
  // having an opinion the moment the position becomes somebody's choice: the user drags it, or the
  // app re-injects a saved offset.
  const stampIsUsers = useRef(false);
  const sigIsUsers = useRef(false);
  const placedFor = useRef<string | null>(null);
  // The payment/terms text beside the totals re-fits itself after the fonts arrive (its own observer), which moves
  // its lines AFTER the pass below has read them. A box already placed then sat on the grown text. So: when any
  // summary block changes size, place again. A placed stamp is absolute and resizes nothing, so this cannot loop.
  const [placeTick, setPlaceTick] = useState(0);
  useEffect(() => {
    const sheet = summarySheetRef.current;
    if (!sheet || !tpl || typeof ResizeObserver === "undefined") return;
    let raf = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setPlaceTick((t) => t + 1)); });
    for (const el of sheet.querySelectorAll("[data-block], [data-totals]")) ro.observe(el);
    // A premium/ design's header and parties can also grow after the pass (a web font arriving), which moves the
    // summary down without resizing it: watch what stands above it too, and look once more when the fonts are in.
    let live = true;
    if (PREMIUM[tpl.entry.compose?.header ?? ""]) {
      for (const el of sheet.querySelectorAll("[data-layout] > *, [data-layout] > * > *")) ro.observe(el);
      void document.fonts?.ready.then(() => { if (live) setPlaceTick((t) => t + 1); });
    }
    return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [pages, scale, data, tpl]);
  // Regalia and the premium/ designs place a signature round its picture, so they need the picture's shape (width over height).
  const marksAtFoot = tpl?.entry.compose?.header === "regal" || !!PREMIUM[tpl?.entry.compose?.header ?? ""];
  const [sigRatio, setSigRatio] = useState(0);
  useEffect(() => {
    if (!marksAtFoot || !signatureUrl) return;
    const image = new Image();
    image.onload = () => { if (image.naturalHeight) setSigRatio(image.naturalWidth / image.naturalHeight); };
    image.src = signatureUrl;
  }, [marksAtFoot, signatureUrl]);
  useLayoutEffect(() => {
    if (placedFor.current !== data.id) {
      // A different document — nobody has moved anything on this one yet.
      placedFor.current = data.id;
      stampIsUsers.current = false;
      sigIsUsers.current = false;
    }
    const sheet = summarySheetRef.current;
    if (!sheet) return;
    const sr = sheet.getBoundingClientRect();
    if (sr.height <= 0) return;
    // Print media hides the measuring copies; a default read from one then would move the stamp to the edge.
    if (withTotalsRef.current && withTotalsRef.current.getBoundingClientRect().width <= 0) return;
    // Screen pixels → sheet units. The sheet is drawn at `scale`, so everything measured off the
    // screen has to be divided back out before it can become a fraction of the 794×1123 sheet.
    const k = SHEET_H / sr.height;
    const toSheetX = (v: number) => (v - sr.left) * k;
    const toSheetY = (v: number) => (v - sr.top) * k;
    const totals = sheet.querySelector("[data-totals]") as HTMLElement | null;

    // A catalogue template starts a stamp / signature with no saved position in the first free spot near the
    // totals — beside them, then under them — where it covers no text. Today's look keeps its own rule below.
    let tplStampDone = false;
    let tplSigDone = false;
    if (tpl && totals && (withTotalsRef.current?.getBoundingClientRect().width ?? 0) > 0) {
      const footerTop = SHEET_H - (branded ? footerH : 0) - FOOTER_BOTTOM_MARGIN;
      type Box = { l: number; t: number; r: number; b: number };
      const obstacles: Box[] = [];
      // The same list without the summary/notes blocks counted whole: their empty gaps (beside a short terms text,
      // between the text and the totals) are free. Used only when the strict list leaves no spot that covers nothing.
      const textOnly: Box[] = [];
      const range = document.createRange();
      const walker = document.createTreeWalker(sheet.firstElementChild ?? sheet, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent?.trim()) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width > 0) { const bx = { l: toSheetX(r.left) - 6, t: toSheetY(r.top) - 2, r: toSheetX(r.right) + 6, b: toSheetY(r.bottom) + 2 }; obstacles.push(bx); textOnly.push(bx); } // 6px of air so a stamp never touches a letter
      }
      const tr0 = totals.getBoundingClientRect();
      const T = { l: toSheetX(tr0.left), t: toSheetY(tr0.top), r: toSheetX(tr0.right), b: toSheetY(tr0.bottom) };
      // The table, the totals and the summary blocks count whole, gaps included: a signature between a total's
      // label and its figure covers no letter, but it is still sitting inside the totals.
      for (const el of (sheet.firstElementChild ?? sheet).querySelectorAll("[data-items], [data-totals], [data-block], [data-payment-qr], [data-avoid]")) {
        const r = el.getBoundingClientRect();
        if (r.width <= 0) continue;
        const bx = { l: toSheetX(r.left), t: toSheetY(r.top), r: toSheetX(r.right), b: toSheetY(r.bottom) };
        obstacles.push(bx);
        // A "Scan to pay" code is never free space, not even in the loose pass: a stamp on it stops it reading.
        if (el.matches("[data-items], [data-totals], [data-payment-qr], [data-avoid]")) textOnly.push(bx);
      }
      // Candidates are written for a left-to-right page and mirrored for a right-to-left one.
      const M = dir === "rtl" ? { l: SHEET_W - T.r, r: SHEET_W - T.l, t: T.t, b: T.b } : T;
      const place = (x: number, size: number) => (dir === "rtl" ? SHEET_W - x - size : x);
      // The emptiest spot: least text covered (the totals' figures count three times over, a box already placed
      // ten), then nearest to where the box belongs. Never past the footer's top, never off the sheet.
      const cover = (x: number, y: number, size: number, extra: Box[], obs: Box[] = obstacles) => {
        let a = 0;
        const add = (o: Box, w: number) => {
          const dx = Math.min(o.r, x + size) - Math.max(o.l, x);
          const dy = Math.min(o.b, y + size) - Math.max(o.t, y);
          if (dx > 0 && dy > 0) a += dx * dy * w;
        };
        for (const o of obs) add(o, o.l >= T.l - 1 && o.r <= T.r + 1 && o.t >= T.t - 1 && o.b <= T.b + 1 ? 3 : 1);
        for (const o of extra) add(o, 10);
        return a;
      };
      const search = (size: number, near: [number, number], extra: Box[], obs: Box[]) => {
        let pick: { x: number; y: number; score: number } | null = null;
        const yMax = footerTop - 6 - size;
        for (let y = Math.max(0, T.t - 260); y <= yMax; y += 8) {
          for (let x = 24; x <= SHEET_W - 24 - size; x += 8) {
            const c = cover(x, y, size, extra, obs);
            const score = (c > 0 ? 1e6 + c * 10 : 0) + Math.hypot(x - near[0], y - near[1]); // any free spot beats any covered one
            if (!pick || score < pick.score) pick = { x, y, score };
          }
        }
        return pick;
      };
      const best = (size: number, near: [number, number], extra: Box[] = []) => {
        const strict = search(size, near, extra, obstacles);
        if (strict && strict.score < 1e6) return strict;
        // No spot is clear of every block: take the nearest one that covers no letter (gaps inside a block count as free).
        const loose = search(size, near, extra, textOnly);
        return loose ?? strict;
      };
      // Regalia signs at the foot of the page: the signature stands on its line, which ends on the page's margin (the
      // footer's), and the stamp sits a little higher, over the signature's middle, touching it only lightly.
      // A premium/ design's page is often full down to its footer. There a default mark takes the nearest place
      // that covers no letter, drawn smaller if it must be. A size or a place the user chose is never changed.
      if (PREMIUM[tpl.entry.compose?.header ?? ""]) {
        const rtlPage = dir === "rtl";
        const line = (sheet.firstElementChild ?? sheet).querySelector("[data-sign-line]")?.getBoundingClientRect();
        const lineY = line && line.width > 0 ? toSheetY(line.top) : footerTop - 44;
        const edge = line && line.width > 0 ? (rtlPage ? toSheetX(line.left) : toSheetX(line.right)) : rtlPage ? 32 : SHEET_W - 32;
        // The nearest place to (hx, hy) where a w × h picture covers nothing, or null where the page has none.
        const clearSpot = (w: number, h: number, hx: number, hy: number, extra: Box[]) => {
          let pick: { x: number; y: number; d: number } | null = null;
          const all = [...textOnly, ...extra];
          const free = (x: number, y: number) => all.every((o) => o.r <= x || o.l >= x + w || o.b <= y || o.t >= y + h);
          const yMax = footerTop - 2 - h;
          if (hy >= 0 && hy <= yMax && free(hx, hy)) return { x: hx, y: hy };
          for (let y = Math.max(0, T.t - 260); y <= yMax; y += 4) {
            for (let x = 24; x <= SHEET_W - 24 - w; x += 6) {
              const d = Math.hypot(x - hx, y - hy);
              if ((!pick || d < pick.d) && free(x, y)) pick = { x, y, d };
            }
          }
          return pick;
        };
        const put = (set: typeof setSigFrac, x: number, y: number) => {
          const f = { x: x / SHEET_W, y: y / SHEET_H };
          set((o) => (Math.abs(o.x - f.x) < 0.0005 && Math.abs(o.y - f.y) < 0.0005 ? o : f));
        };
        let signed: Box[] = [];
        let signedAt: { x: number; w: number } | null = null;
        if (signatureUrl && (data.signatureOffsetX == null || data.signatureOffsetY == null) && !sigIsUsers.current) {
          const ratio = sigRatio || 3;
          for (const step of isDefaultSize(data.signatureSize) ? MARK_STEPS : MARK_STEPS.slice(0, 1)) {
            const z = sigSizePx * step;
            const w = ratio >= 1 ? z : z * ratio;
            const h = ratio >= 1 ? z / ratio : z;
            const at = clearSpot(w, h, rtlPage ? edge : edge - w, lineY - h, []);
            if (!at) continue;
            // The box is square and the picture sits in its middle.
            put(setSigFrac, at.x - (z - w) / 2, at.y - (z - h) / 2);
            setSigFit(step);
            // The stamp may touch the ends of the signature, as a real one does, not cross its middle.
            signed = [{ l: at.x + w * 0.25, r: at.x + w * 0.75, t: at.y, b: at.y + h }];
            signedAt = { x: at.x, w };
            tplSigDone = true;
            break;
          }
        }
        if (stampUrl && (data.stampOffsetX == null || data.stampOffsetY == null) && !stampIsUsers.current) {
          const steps = isDefaultSize(data.stampSize) ? MARK_STEPS : MARK_STEPS.slice(0, 1);
          // Clear of the signature first; then over it, which covers no letter either.
          for (const keep of signed.length ? [signed, []] : [signed]) {
            for (const step of steps) {
              const z = stampSizePx * step;
              const near = signedAt ? signedAt.x + signedAt.w / 2 - z / 2 : rtlPage ? edge : edge - z;
              const at = clearSpot(z, z, Math.min(Math.max(near, 24), SHEET_W - 24 - z), lineY - z, keep);
              if (!at) continue;
              put(setStampFrac, at.x, at.y);
              setStampFit(step);
              tplStampDone = true;
              break;
            }
            if (tplStampDone) break;
          }
          // A page with no clear place at all: the smallest mark, where it covers the least.
          if (!tplStampDone && isDefaultSize(data.stampSize)) {
            const step = MARK_STEPS[MARK_STEPS.length - 1];
            const z = stampSizePx * step;
            const at = best(z, [Math.min(Math.max(signedAt ? signedAt.x + signedAt.w / 2 - z / 2 : rtlPage ? edge : edge - z, 24), SHEET_W - 24 - z), lineY - z], signed);
            if (at) {
              put(setStampFrac, at.x, at.y);
              setStampFit(step);
              tplStampDone = true;
            }
          }
        }
        if (!tplSigDone) setSigFit(1);
        if (!tplStampDone) setStampFit(1);
      }
      // Where nothing was clear even so, and for Regalia: the design's own places at the foot.
      if (marksAtFoot) {
        const rtlPage = dir === "rtl";
        const line = (sheet.firstElementChild ?? sheet).querySelector("[data-sign-line]")?.getBoundingClientRect();
        const lineY = line && line.width > 0 ? toSheetY(line.top) : footerTop - 44;
        // Measured from the inline start, as every candidate here is; `place` mirrors it for a right-to-left page.
        const edge = line && line.width > 0 ? (rtlPage ? SHEET_W - toSheetX(line.left) : toSheetX(line.right)) : SHEET_W - 32;
        const ratio = sigRatio || 3;
        const inkW = ratio >= 1 ? sigSizePx : sigSizePx * ratio;
        const inkH = ratio >= 1 ? sigSizePx / ratio : sigSizePx;
        const clear = (x: number, y: number, w: number, h: number) => {
          const l = rtlPage ? SHEET_W - x - w : x;
          return textOnly.every((o) => o.r <= l || o.l >= l + w || o.b <= y || o.t >= y + h);
        };
        const put = (set: typeof setSigFrac, at: { x: number; y: number }) => {
          const f = { x: at.x / SHEET_W, y: at.y / SHEET_H };
          set((o) => (Math.abs(o.x - f.x) < 0.0005 && Math.abs(o.y - f.y) < 0.0005 ? o : f));
        };
        let sigBox: Box[] = [];
        if (!tplSigDone && signatureUrl && (data.signatureOffsetX == null || data.signatureOffsetY == null) && !sigIsUsers.current) {
          const z = sigSizePx;
          // The box is square and the picture sits in its middle, so the box is placed round the picture.
          const home = { x: place(edge - (z + inkW) / 2, z), y: Math.max(0, lineY - (z + inkH) / 2) };
          const at = clear(edge - inkW, lineY - inkH, inkW, inkH - 3) ? home : best(z, [home.x, home.y]);
          if (at) {
            tplSigDone = true;
            sigBox = [{ l: at.x, t: at.y, r: at.x + z, b: at.y + z }];
            put(setSigFrac, at);
          }
        }
        if (!tplStampDone && stampUrl && (data.stampOffsetX == null || data.stampOffsetY == null) && !stampIsUsers.current) {
          const z = stampSizePx;
          const x = signatureUrl ? Math.min(edge - inkW / 2 - z / 2, edge - z) : edge - z;
          const bottom = signatureUrl ? lineY - inkH * 0.6 : footerTop - 2;
          const y = Math.max(0, bottom - z);
          const at = clear(x, y, z, z) ? { x: place(x, z), y } : best(z, [place(x, z), y], sigBox);
          if (at) {
            tplStampDone = true;
            put(setStampFrac, at);
          }
        }
      }
      let stampBox: Box[] = [];
      const needStamp0 = data.stampOffsetX == null || data.stampOffsetY == null;
      if (!marksAtFoot && stampUrl && needStamp0 && !stampIsUsers.current) {
        const z = stampSizePx;
        const at = best(z, [place(M.l - 18 - z, z), M.b - z]);
        if (at) {
          tplStampDone = true;
          stampBox = [{ l: at.x, t: at.y, r: at.x + z, b: at.y + z }];
          const f = { x: at.x / SHEET_W, y: at.y / SHEET_H };
          setStampFrac((o) => (Math.abs(o.x - f.x) < 0.0005 && Math.abs(o.y - f.y) < 0.0005 ? o : f));
        }
      }
      const needSig0 = data.signatureOffsetX == null || data.signatureOffsetY == null;
      if (!marksAtFoot && signatureUrl && needSig0 && !sigIsUsers.current) {
        const z = sigSizePx;
        const at = best(z, [place(M.r - z, z), M.b + 14], stampBox);
        if (at) {
          tplSigDone = true;
          const f = { x: at.x / SHEET_W, y: at.y / SHEET_H };
          setSigFrac((o) => (Math.abs(o.x - f.x) < 0.0005 && Math.abs(o.y - f.y) < 0.0005 ? o : f));
        }
      }
    }

    const needStamp = !tplStampDone && (data.stampOffsetX == null || data.stampOffsetY == null);
    if (stampUrl && needStamp && !stampIsUsers.current && paymentStampUrl) {
      // The PAID stamp has the totals. Level with the signature and one stamp's width to its inner side.
      const inFromEdge = sigSizePx + SIG_H_PADDING_RATIO * SHEET_W + SIG_SPACING_RATIO * SHEET_W;
      const x = (dir === "rtl" ? inFromEdge + sigSizePx + STAMP_LABEL_GAP : SHEET_W - sigSizePx - inFromEdge - STAMP_LABEL_GAP - stampSizePx) / SHEET_W;
      const footerTop = SHEET_H - (branded ? footerH : 0) - FOOTER_BOTTOM_MARGIN;
      let top = footerTop - SIG_V_PADDING_RATIO * SHEET_W - stampSizePx;
      const tr = totals?.getBoundingClientRect();
      if (tr) top = Math.max(top, toSheetY(tr.bottom) + STAMP_LABEL_GAP);
      // This slot is over the left of the summary, where a "Scan to pay" code can be taller than the totals.
      const code = sheet.querySelector("[data-payment-qr]")?.getBoundingClientRect();
      if (code) top = Math.max(top, toSheetY(code.bottom) + STAMP_LABEL_GAP);
      const y = Math.min(Math.max(top, 0), SHEET_H - stampSizePx) / SHEET_H;
      setStampFrac((f) => (Math.abs(f.x - x) < 0.0005 && Math.abs(f.y - y) < 0.0005 ? f : { x, y }));
    } else if (stampUrl && needStamp && !stampIsUsers.current && totals) {
      // `data-total-label` is on the row label's own span, so this is where the word ends — not where
      // its row or its box ends. Marked in the markup rather than matched on the text, because the
      // label is translated on a shared invoice and "SHIPPING" is only the English of it.
      //
      // Read off the hidden measuring copy, which is laid out at the sheet's own 794px with no scale
      // on it. The visible page is scaled to fit the pane, and dividing a scaled text box back out
      // left the stamp on a phone about 1.5px from where the same invoice put it on a desktop — small,
      // but it is the same document and it should not move at all.
      const flat = withTotalsRef.current;
      const shipLabel = ((flat ?? totals).querySelector('[data-total-row="shipping"] [data-total-label]')
        ?? (flat ?? totals).querySelector("[data-stamp-anchor]")) as HTMLElement | null;
      if (shipLabel) {
        const lr = shipLabel.getBoundingClientRect();
        const tr = totals.getBoundingClientRect();
        const origin = flat ? flat.getBoundingClientRect().left : 0;
        const at = (v: number) => (flat ? v - origin : toSheetX(v));
        // Right-to-left, the box is mirrored: the labels are on the right and the figures on the
        // left, so "just after the label" runs the other way and the stamp is placed by its own right
        // edge. Getting this wrong put the stamp outside the box entirely on an Arabic invoice.
        const x = (dir === "rtl" ? at(lr.left) - STAMP_LABEL_GAP - stampSizePx : at(lr.right) + STAMP_LABEL_GAP) / SHEET_W;
        // Top of the box: the stamp reads over the SUB TOTAL → SHIPPING rows, above TOTAL.
        const y = toSheetY(tr.top) / SHEET_H;
        setStampFrac((f) => (Math.abs(f.x - x) < 0.0005 && Math.abs(f.y - y) < 0.0005 ? f : { x, y }));
      }
    }

    const needSig = !tplSigDone && (data.signatureOffsetX == null || data.signatureOffsetY == null);
    if (signatureUrl && needSig && !sigIsUsers.current) {
      // Native's own formula for x: in from the right edge by one stamp's width (the slot the stamp
      // used to take), one signature's width, a padding and a spacing. Mirrored right-to-left, so an
      // Arabic invoice signs on the side its reader finishes on.
      const inFromEdge = sigSizePx + SIG_H_PADDING_RATIO * SHEET_W + SIG_SPACING_RATIO * SHEET_W;
      const x = (dir === "rtl" ? inFromEdge : SHEET_W - sigSizePx - inFromEdge) / SHEET_W;
      // Native reserves a flat 0.15 of the width for "the promotional footer banner". We can see the
      // real footer — and a premium document has none at all (decision 0147) — so the gap is measured.
      const footerTop = SHEET_H - (branded ? footerH : 0) - FOOTER_BOTTOM_MARGIN;
      let top = footerTop - SIG_V_PADDING_RATIO * SHEET_W - sigSizePx;
      // Never across the figures. If the totals box reaches that far down, the signature goes below
      // it instead: a signature lying over BALANCE DUE reads as a number that has been tampered with.
      const tr = totals?.getBoundingClientRect();
      if (tr) top = Math.max(top, toSheetY(tr.bottom) + STAMP_LABEL_GAP);
      const y = Math.min(Math.max(top, 0), SHEET_H - sigSizePx) / SHEET_H;
      setSigFrac((f) => (Math.abs(f.x - x) < 0.0005 && Math.abs(f.y - y) < 0.0005 ? f : { x, y }));
    }
  }, [pages, scale, data, branded, footerH, sigSizePx, stampSizePx, stampUrl, signatureUrl, paymentStampUrl, dir, tpl, placeTick, marksAtFoot, sigRatio]);

  // Keep the COMPANY stamp / signature at their saved positions when a new invoice snapshot arrives.
  // (Local drags update these too; the drag round-trips through the app and re-injects the same
  // offset, so this converges instead of fighting the drag.)
  useLayoutEffect(() => {
    if (data.stampOffsetX != null && data.stampOffsetY != null) setStampFrac({ x: data.stampOffsetX, y: data.stampOffsetY });
  }, [data.stampOffsetX, data.stampOffsetY]);
  useLayoutEffect(() => {
    if (data.signatureOffsetX != null && data.signatureOffsetY != null) setSigFrac({ x: data.signatureOffsetX, y: data.signatureOffsetY });
  }, [data.signatureOffsetX, data.signatureOffsetY]);

  // Tell the host how many pages this turned into. Fires after pagination settles rather than on
  // every measure pass, so the app resizes once instead of flickering as rows are counted.
  // Tell the host whether we're at the top, and only when the answer changes. A single-page invoice
  // never scrolls, so it reports true once and the sheet is draggable from anywhere on it — which is
  // what you want when there's nothing to scroll.
  const atTopRef = useRef(true);
  const reportAtTop = (el: HTMLElement | null) => {
    if (!el) return;
    const atTop = el.scrollTop <= 0;
    if (atTopRef.current === atTop) return;
    atTopRef.current = atTop;
    onAtTopChange?.(atTop);
  };
  useEffect(() => {
    atTopRef.current = true;
    onAtTopChange?.(true);
  }, [pages.length, textPages.length, onAtTopChange]);

  const s = scale ?? 0;
  const sheetCount = pages.length + textPages.length;
  const multi = sheetCount > 1;
  // One data object per page, kept while the pages and the document stay the same, so the memoised page bodies see
  // equal props when only an overlay's state has changed.
  const pageDatas = useMemo(
    () => pages.map((pg) => ({ ...data, items: data.items.slice(pg.start, pg.start + pg.count) })),
    [pages, data],
  );

  // Track the page currently under the viewport centre so the "N / total" indicator updates on scroll.
  // Page stride = one page's scaled height + the inter-page gap; the stack has PAGE_MARGIN on top.
  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    reportAtTop(el);
    if (s <= 0) return;
    const stride = (SHEET_H + 22) * s;
    if (stride <= 0) return;
    const centerY = el.scrollTop + el.clientHeight / 2 - PAGE_MARGIN;
    const idx = Math.min(sheetCount, Math.max(1, Math.floor(centerY / stride) + 1));
    setCurrentPage((p) => (p === idx ? p : idx));
  };

  // The foot of every page, the invoice's own and the moved text's alike.
  const pageFoot = (i: number) => (
    <>
      {/* Footer band pinned FOOTER_BOTTOM_MARGIN above the sheet's bottom edge (equal to
          its 32px side inset). No pageLabel here — it sits in the margin below. */}
      {branded && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: FOOTER_BOTTOM_MARGIN, background: userWash || paint ? "transparent" : "#fff", paddingLeft: 32, paddingRight: 32 }}>
          <InvoiceFooter
            qrDataUrl={qrDataUrl}
            labels={docLabels}
            {...ownProps}
            control={footerControl && onFooterControl && s > 0 ? { ...footerControl, scale: s, onPress: onFooterControl } : null}
          />
        </div>
      )}
      {/* No band (a premium owner removed their footer, decision 0151): the Edit button still
          needs a place, or the footer could never be brought back. It sits where the band's
          top-right corner would be, and only in the app's own preview. */}
      {!branded && footerControl && onFooterControl && s > 0 && (
        // The footer's own box, empty: the 1 px rule, the 11 px gap, the 95 px band and its 4 px
        // margin. The button places itself against this box exactly as against a real footer.
        <div style={{ position: "absolute", left: 32, right: 32, bottom: FOOTER_BOTTOM_MARGIN, height: 1 + 11 + 95 + 4 }}>
          <FooterControlButton control={{ ...footerControl, scale: s, onPress: onFooterControl }} />
        </div>
      )}
      {/* "Page X of Y" printed INSIDE the bottom margin (centred in the FOOTER_BOTTOM_MARGIN
          gap between the band and the sheet edge) — so multi-page invoices reserve no
          extra space for it. */}
      {multi && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: (FOOTER_BOTTOM_MARGIN - 13) / 2, textAlign: "center", fontSize: 11, fontWeight: 500, color: "#9ca3af" }}>
          {/* English keeps its original markup, text node for text node. */}
          {docLang !== "en" ? pageLine(docLang, i + 1, sheetCount) : <>Page {i + 1} of {sheetCount}</>}
        </div>
      )}
    </>
  );

  return (
    <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}>
    <div ref={containerRef} className="a4-frame" onScroll={!zoomable ? handleScroll : undefined} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", overflow: zoomable ? "hidden" : "auto", background: "#e9e9ec", touchAction: zoomable ? "none" : undefined, scrollbarGutter: "stable both-edges" }}>
      {/* Each A4 sheet prints as one whole physical page (single OR multi-page), fitted to the paper; the
          screen-only scaling/scrolling and the host page's own boxes are reset for print. */}
      <style>{`
        /* Visible side scroll bar for the multi-page stack (WebView hides the overlay one).
           scrollbar-gutter: stable both-edges on the frame reserves the same strip on BOTH sides,
           so the page keeps an equal gap left and right. Without it the bar ate into the right
           margin only, and a multi-page invoice sat visibly off-centre (27px left, 48px right)
           while a single-page one — which has no bar — looked fine. */
        .a4-frame::-webkit-scrollbar { width: 8px; }
        .a4-frame::-webkit-scrollbar-track { background: transparent; }
        .a4-frame::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.28); border-radius: 4px; }
        .a4-frame::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.42); }
        .a4-frame { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.28) transparent; }
        /* THE PAPER FRAME — one rule for everything that goes to paper (owner, 2026-12-21: "when printing, it must not
           look like the design is cut"). On paper the sheet already sits inside a white margin (PRINT_SCALE below, 8 mm
           at the sides, 11 mm top and bottom), but a full-bleed header band, hero fill, rail or footer band ended at that
           margin as a bare square edge: it looked sliced, not placed. So whatever runs to the sheet's edge now ends in
           a rounded corner with a hairline round the whole sheet — the page reads as a card set on the paper, on all four
           sides, whatever the design draws inside it. Applies to the browser's print dialog (@media print) and to the
           app's PDF, which draws the screen layout and so cannot see @media print: the app sets data-paper on <html>
           before it draws. The screen view stays as designed. */
        @media print {
          .a4-sheet { border-radius: 16px !important; overflow: hidden !important; }
          .a4-sheet::after { content: ""; position: absolute; inset: 0; border: 1.5px solid rgba(15,23,42,0.22); border-radius: 16px; pointer-events: none; z-index: 60; }
        }
        html[data-paper] .a4-sheet { border-radius: 16px !important; overflow: hidden !important; }
        html[data-paper] .a4-sheet::after { content: ""; position: absolute; inset: 0; border: 1.5px solid rgba(15,23,42,0.22); border-radius: 16px; pointer-events: none; z-index: 60; }
        @media print {
          @page { size: A4; margin: 0; }
          /* Sizes come from the paper, never the screen: a root of height 100% is one printed page tall, in Chrome and
             in Safari. (vw/vh are the screen window in Safari's print, so they cannot be used here.) */
          html, body { background: #fff !important; display: block !important; width: auto !important; height: 100% !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; }
          /* Every box around the pages (the host page's column, its one-screen height, the zoom wrapper, this
             frame) stops sizing, clipping and moving them. Without this a 794px sheet printed inside the share
             page's narrower, one-screen column: the right side and every page after the first were cut off. */
          body *:has(.a4-stack), .a4-stack { display: block !important; position: static !important; width: auto !important; height: 100% !important; min-width: 0 !important; min-height: 0 !important; max-width: none !important; max-height: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; transform: none !important; background: none !important; visibility: visible !important; }
          /* Nothing beside the pages prints: language picker, buttons, page counter, measuring copies. */
          body > *:not(.a4-stack):not(:has(.a4-stack)), body *:has(.a4-stack) > *:not(.a4-stack):not(:has(.a4-stack)) { display: none !important; }
          /* One box per sheet of paper, and the invoice page drawn whole in the middle of it, at 92.44% of the largest
             scale at which 794x1123 fits that paper (A4 or Letter, whatever the margins). The white edge this leaves
             on A4 is 8 mm at the sides and 11 mm top and bottom, so a printer that cannot reach the edge of the paper
             cuts nothing off a full-width header picture. */
          .a4-page-outer { position: relative !important; container-type: size; width: 100% !important; height: 99.6% !important; margin: 0 !important; overflow: hidden !important; box-shadow: none !important; break-inside: avoid; page-break-after: always; break-after: page; }
          .a4-page-outer:last-child { page-break-after: auto; break-after: auto; }
          .a4-sheet { --a4-fit: calc(${PRINT_SCALE} * min(tan(atan2(100cqw, 794px)), tan(atan2(100cqh, 1123px)))); position: absolute !important; left: calc(50% - 397px) !important; top: calc(50% - 561.5px) !important; transform-origin: center !important; transform: scale(var(--a4-fit)) !important; box-shadow: none !important; border: none !important; }
          /* Header colours and tints survive "Background graphics" being off. */
          .a4-sheet, .a4-sheet * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          /* A blurred shadow (the title over a header picture) comes out of a PDF as a dark box: print it unblurred. */
          .a4-sheet [style*="text-shadow"]:not([style*="text-shadow: none"]):not([style*="text-shadow:none"]) { text-shadow: 0 1px 0 rgba(0,0,0,0.45) !important; }
        }
      `}</style>
      {/* Off-screen measuring copies (natural height) — never shown. */}
      <div ref={withTotalsRef} className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
        <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideStamp hideSignature labels={labels} dir={dir} movedText={movedText} allItems={allItems} />
      </div>
      {tpl && (
        <>
          <div ref={laterWithRef} className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
            <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideStamp hideSignature labels={labels} dir={dir} movedText={movedText} allItems={allItems} continued />
          </div>
          <div ref={laterNoRef} className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
            <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideSummary labels={labels} dir={dir} allItems={allItems} continued />
          </div>
        </>
      )}
      {/* Asks which text is too long to sit beside the totals (SummaryLeftFitted). */}
      {probing && hasSideText && (
        <div className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
          <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideStamp hideSignature labels={labels} dir={dir} onMovedText={onMovedText} allItems={allItems} />
        </div>
      )}
      {/* The moved text whole, laid out as its own pages draw it: its lines are read from here. */}
      {flow.length > 0 && (
        <div ref={flowMeasureRef} className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
          <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideSummary hideStamp hideSignature labels={labels} dir={dir} continuation={flow} allItems={allItems} />
        </div>
      )}
      <div ref={noTotalsRef} className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
        <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideSummary labels={labels} dir={dir} allItems={allItems} />
      </div>
      {branded && (
        <div ref={footerMeasureRef} className="a4-measure" style={{ position: "absolute", left: -99999, top: 0, width: SHEET_W, visibility: "hidden", pointerEvents: "none" }} aria-hidden>
          {/* Band only — the "Page X of Y" line lives inside FOOTER_BOTTOM_MARGIN, so it must NOT add
              to the measured footer height (else multi-page invoices reserve extra space for it). */}
          <InvoiceFooter qrDataUrl={qrDataUrl} labels={docLabels} {...ownProps} />
        </div>
      )}

      {(() => {
        const stack = (
          <div
            className="a4-stack"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 22 * s,
              padding: `${PAGE_INSET_Y}px ${PAGE_MARGIN}px`,
              visibility: scale ? "visible" : "hidden",
            }}
          >
            {pages.map((pg, i) => {
              const pageData = pageDatas[i];
              return (
                // Outer box carries the SCALED footprint so pages stack cleanly (transform ≠ layout).
                // The shadow (on the outer, unscaled footprint) gives each page a PDF-viewer look.
                <div key={i} className="a4-page-outer" style={{ width: SHEET_W * s, height: SHEET_H * s, flex: "none", boxShadow: "0 3px 16px rgba(0,0,0,0.18)" }}>
                  <div
                    className="a4-sheet"
                    ref={pg.summary ? summarySheetRef : undefined}
                    // Tapping anywhere on the sheet OTHER than a selected overlay deselects it. A
                    // selected overlay stopPropagations its own pointerdown, so this doesn't fire for it.
                    onPointerDown={draggableStamp && pg.summary ? () => setSelectedOverlay(null) : undefined}
                    style={{
                      width: SHEET_W,
                      height: SHEET_H,
                      background: sheetFill,
                      overflow: "hidden",
                      position: "relative",
                      transform: `scale(${s})`,
                      transformOrigin: "top left",
                    }}
                  >
                    {/* This page's invoice — totals only on the summary (last) page. The wrapper is
                        bounded to the area above the footer (SHEET_H − footerH) and is a flex column,
                        so InvoiceDocument's mt-auto trailing block anchors to just above the footer. */}
                    <div style={{ position: "absolute", top: 0, left: 0, width: SHEET_W, height: SHEET_H - footerH - FOOTER_BOTTOM_MARGIN, display: "flex", flexDirection: "column" }}>
                      {/* Every page uses the native min-9 table (Math.max(9, items)): a page with ≥9
                          items shows exactly that many (no blanks); a page with fewer pads up to 9. */}
                      <DocBody data={pageData} qrDataUrl={qrDataUrl} hideFooter hideSummary={!pg.summary} hideStamp hideSignature padRows={pg.padRows} labels={labels} dir={dir} movedText={movedText} allItems={allItems} continued={tpl ? i > 0 : undefined} spare={pg.summary ? spare : undefined} />
                    </div>
                    {pageFoot(i)}
                    {/* Draggable signature + stamp overlays — only on the summary (last) page. Each
                        lives inside the scaled sheet, so drag deltas are divided by the scale. Both
                        use select-then-drag (native parity) so unselected they never block zoom/pan. */}
                    {signatureUrl && !signatureRemoved && pg.summary && (
                      draggableStamp ? (
                        <DraggableOverlay
                          url={signatureUrl}
                          alt="Signature"
                          size={sigDrawPx}
                          frac={sigShown}
                          selected={selectedOverlay === "signature"}
                          sheetW={SHEET_W}
                          sheetH={SHEET_H}
                          onSelect={() => setSelectedOverlay("signature")}
                          onCommit={(x, y) => {
                            // The user's now, at their size: a mark drawn smaller grows back about where it was dropped.
                            const grow = (sigSizePx - sigDrawPx) / 2;
                            const at = { x: x - grow / SHEET_W, y: y - grow / SHEET_H };
                            sigIsUsers.current = true; setSigFit(1); setSigFrac(at); onSignatureMove?.(at.x, at.y);
                          }}
                          onRemove={() => { setSignatureLatch(latchOnRemove(signatureLatch)); setSelectedOverlay(null); onSignatureRemove?.(); }}
                        />
                      ) : (
                        <StaticOverlay url={signatureUrl} alt="Signature" size={sigDrawPx} frac={sigShown} sheetW={SHEET_W} sheetH={SHEET_H} />
                      )
                    )}
                    {/* Company stamp — draggable in the app WebView, static (same saved position) elsewhere. */}
                    {stampUrl && !stampRemoved && pg.summary && (
                      draggableStamp ? (
                        <DraggableOverlay
                          url={stampUrl}
                          alt="Stamp"
                          size={stampDrawPx}
                          frac={stampShown}
                          selected={selectedOverlay === "stamp"}
                          sheetW={SHEET_W}
                          sheetH={SHEET_H}
                          onSelect={() => setSelectedOverlay("stamp")}
                          onCommit={(x, y) => {
                            // The user's now, at their size: a mark drawn smaller grows back about where it was dropped.
                            const grow = (stampSizePx - stampDrawPx) / 2;
                            const at = { x: x - grow / SHEET_W, y: y - grow / SHEET_H };
                            stampIsUsers.current = true; setStampFit(1); setStampFrac(at); onStampMove?.(at.x, at.y);
                          }}
                          onRemove={() => { setStampLatch(latchOnRemove(stampLatch)); setSelectedOverlay(null); onStampRemove?.(); }}
                        />
                      ) : (
                        <StaticOverlay url={stampUrl} alt="Stamp" size={stampDrawPx} frac={stampShown} sheetW={SHEET_W} sheetH={SHEET_H} />
                      )
                    )}
                    {/* Auto PAID / PARTIALLY-PAID stamp — SEPARATE from the company stamp, pinned to the
                        totals box (paymentStampFrac). Display-only: it tracks payment status, so it's
                        not draggable. */}
                    {paymentStampUrl && pg.summary && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={paymentStampUrl}
                        alt="Payment stamp"
                        draggable={false}
                        style={{
                          position: "absolute",
                          left: paymentStampAt.x * SHEET_W,
                          top: paymentStampAt.y * SHEET_H,
                          width: PAYMENT_STAMP_SIZE * SHEET_W,
                          height: PAYMENT_STAMP_SIZE * SHEET_W,
                          objectFit: "contain",
                          pointerEvents: "none",
                          userSelect: "none",
                          zIndex: 15,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
            {/* Text too long to sit beside the totals, on the pages after the summary. */}
            {textPages.map((pieces, j) => (
              <div key={`text-${j}`} className="a4-page-outer" style={{ width: SHEET_W * s, height: SHEET_H * s, flex: "none", boxShadow: "0 3px 16px rgba(0,0,0,0.18)" }}>
                <div
                  className="a4-sheet"
                  onPointerDown={draggableStamp ? () => setSelectedOverlay(null) : undefined}
                  style={{ width: SHEET_W, height: SHEET_H, background: sheetFill, overflow: "hidden", position: "relative", transform: `scale(${s})`, transformOrigin: "top left" }}
                >
                  <div style={{ position: "absolute", top: 0, left: 0, width: SHEET_W, height: SHEET_H - footerH - FOOTER_BOTTOM_MARGIN, display: "flex", flexDirection: "column" }}>
                    <DocBody data={data} qrDataUrl={qrDataUrl} hideFooter hideSummary hideStamp hideSignature labels={labels} dir={dir} continuation={pieces} allItems={allItems} />
                  </div>
                  {pageFoot(pages.length + j)}
                </div>
              </div>
            ))}
          </div>
        );
        if (!zoomable) return stack;
        // Pinch/pan/double-tap/wheel zoom scoped to the invoice only (the shared page's header +
        // Approve/Reject/Install footer stay put), like the old image viewer.
        return (
          <TransformWrapper
            minScale={1}
            maxScale={5}
            initialScale={1}
            limitToBounds
            centerOnInit={false}
            doubleClick={{ mode: "zoomIn", step: 0.9, animationTime: 200 }}
            wheel={{ step: 0.15 }}
            pinch={{ step: 6 }}
            panning={{ velocityDisabled: false }}
          >
            <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: "100%" }}>
              {stack}
            </TransformComponent>
          </TransformWrapper>
        );
      })()}
    </div>
    {/* Page indicator — "N / total" pill, pinned bottom-right, only for multi-page. Updates as the
        user scrolls through the stacked pages. */}
    {multi && (
      <div
        style={{
          position: "absolute", right: 12, bottom: 12, zIndex: 30, pointerEvents: "none",
          background: "rgba(0,0,0,0.72)", color: "#fff", fontSize: 13, fontWeight: 700,
          padding: "4px 12px", borderRadius: 999, fontFamily: "var(--font-nunito), sans-serif",
        }}
      >
        {currentPage} / {sheetCount}
      </div>
    )}
    </div>
  );
}
