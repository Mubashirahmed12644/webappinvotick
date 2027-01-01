/** "Navy Side Rail": a deep column down the side holds who it is from and how to pay; the page beside it stays light. */
import { railColors } from "@/lib/invoice-templates/premium-palettes";
import { LABELS } from "@/lib/invoice-labels";
import { paymentQrOf } from "@/lib/payment-qr";
import { PaymentQrBlock } from "../PaymentQr";
import { Art } from "../art";
import { body, compact, dates, due, fitPx, foot, initials, namePx, page, paidWord, party, payCard, summary, thanks, titleCase, totalLine, totalsBox, type Ctx, type PremiumDesign } from "./kit";

const RAIL = 232;
const W = 794;
const GUTTER = 28;

/** Payment details short enough to stand in the column; longer ones go beside the totals like everywhere else. */
function fitsRail(text: string): boolean {
  if (text.length > 220) return false;
  return text.split("\n").reduce((lines, l) => lines + Math.max(1, Math.ceil(l.length / 26)), 0) <= 9;
}

export const navyrail: PremiumDesign = {
  padX: GUTTER,
  inset: RAIL,
  footerSkin: (tk) => {
    const col = railColors(tk.accent);
    return { band: col.rail, line: col.second, title: "#FFFFFF", text: col.onRail, link: "#FFFFFF", radius: 12 };
  },
  // Without a footer band the column runs to the bottom edge of the paper.
  sheet: (tk, o) => (o.footer ? null : `linear-gradient(${o.rtl ? 270 : 90}deg, ${railColors(tk.accent).rail} 0 ${RAIL}px, #ffffff ${RAIL}px)`),
  table: ({ accent, s }) => {
    const col = railColors(accent);
    return {
      headRow: { background: "transparent", borderBottom: `3px solid ${col.rail}` },
      head: () => ({ letterSpacing: "0.12em", paddingBlock: s(9) }),
      row: () => ({ borderBottom: "1px solid #E6E8F0" }),
      cell: (ci, n) => ({ paddingBlock: s(12), ...(ci === n - 1 ? { fontWeight: 800 } : {}) }),
    };
  },
  render: (c) => {
    const col = railColors(c.tk.accent);
    const t = c.data.toggles;
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const pay: string = t.payment ? c.data.paymentInstructions ?? "" : "";
    const qr = paymentQrOf(c.data);
    const inRail = !c.hideSummary && !c.continuation && !!(pay || qr) && fitsRail(pay);
    const first = !c.continued && !c.continuation;
    const owed = due(c);
    const textW = RAIL - 52;
    // A business with a name only leaves no "From" heading over nothing.
    const b = c.data.business;
    const senderLines = [b?.addressLine1, b?.addressLine2, b?.city, b?.country, b?.phone, b?.emailAddress, b?.taxId].some(Boolean);
    const railLabel = { color: col.secondOnRail, letterSpacing: `${c.tracking(0.18)}em` };
    const longest = Math.max(1, ...pay.split(/\s+/).map((w) => [...w].length));

    const rail = (
      <div data-avoid style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: 0, width: RAIL, background: col.rail, color: col.onRail, overflow: "hidden" }}>
        <Art id="railarcs" w={RAIL} h={400} a={col.arcs} b={col.arcs} rtl={c.rtl} gain={1} style={{ position: "absolute", top: 0, insetInlineStart: 0 }} />
        <div style={{ position: "relative", paddingInlineStart: 32, paddingInlineEnd: 20, paddingTop: c.s(44), display: "flex", flexDirection: "column", gap: c.s(34) }}>
          <div>
            {c.hasLogo ? (
              c.logo(60, col.rail, { plate: true })
            ) : initials(name) ? (
              <span style={{ width: 60, height: 60, borderRadius: 16, background: col.second, color: col.onSecond, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800, fontFamily: c.headingFont }}>{initials(name)}</span>
            ) : null}
            {name && <p style={{ marginTop: c.s(16), fontFamily: c.headingFont, fontSize: namePx(name, textW, c.f(30), 0.6, 3), fontWeight: 800, color: "#FFFFFF", lineHeight: 1.1, ...c.wrap }}>{name}</p>}
          </div>
          {first && t.sender && senderLines && (
            <div data-party="b" style={{ minWidth: 0 }}>
              <p style={{ ...c.labelStyle(col.secondOnRail), ...railLabel, marginBottom: c.s(4) }}>{c.labels.from}</p>
              {c.contactLines("b", col.onRail, 11.5)}
            </div>
          )}
          {inRail && (
            <div style={{ minWidth: 0 }}>
              <p style={{ ...c.labelStyle(col.secondOnRail), ...railLabel, marginBottom: c.s(5) }}>{c.labels.paymentMethod || LABELS.paymentMethod}</p>
              {pay && <p style={{ whiteSpace: "pre-line", color: "#FFFFFF", fontWeight: 600, fontSize: Math.max(10, Math.min(c.f(12), Math.floor((textW / (longest * 0.64)) * 10) / 10)), lineHeight: 1.5, overflowWrap: "anywhere" }}>{pay}</p>}
              {qr && (
                <div style={{ marginTop: c.s(12), display: "inline-block", background: "#FFFFFF", borderRadius: 12, padding: 10 }}>
                  <PaymentQrBlock qr={qr} label={c.labels.scanToPay || LABELS.scanToPay} color={col.rail} min={112} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );

    const number: string = c.data.invoiceNumber;
    const meta: [string, string][] = [[c.labels.invoiceNo, number], ...dates(c).slice(0, 2)];
    const mainW = c.contentW;
    const title = titleCase(c.titleText);
    const head = (
      <div data-header style={{ marginInlineStart: RAIL, paddingInline: c.padX, paddingTop: c.s(42) }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: c.s(12), flexWrap: "wrap" }}>
          {t.title ? (
            <p data-title style={{ fontFamily: c.headingFont, fontSize: fitPx(title + ".", mainW - (owed.paid ? 130 : 0), c.f(66), 0.56), fontWeight: 800, letterSpacing: `${c.tracking(-0.04)}em`, lineHeight: 1.1, whiteSpace: "nowrap", color: col.rail }}>
              {title}<span aria-hidden style={{ color: col.second }}>.</span>
            </p>
          ) : <span />}
          {t.total && owed.paid && (
            <span style={{ background: "#E4F5EC", color: "#136C45", borderRadius: 999, paddingInline: c.s(13), paddingBlock: c.s(6), fontSize: c.f(10.5), fontWeight: 800, letterSpacing: `${c.tracking(0.12)}em`, textTransform: c.upper(true), whiteSpace: "nowrap" }}>{paidWord(c)}</span>
          )}
        </div>
        <div data-meta style={{ marginTop: c.s(22), background: col.panel, borderRadius: 13, paddingInline: c.s(16), paddingBlock: c.s(12), display: "grid", gridTemplateColumns: meta.length === 3 ? "1.3fr 1fr 1fr" : `repeat(${meta.length}, minmax(0,1fr))`, columnGap: c.s(10) }}>
          {meta.map(([k, v], i) => (
            <div key={k} style={{ minWidth: 0 }}>
              <p style={{ fontSize: c.f(10.5), color: c.muted, lineHeight: 1.4 }}>{k}</p>
              <p data-docno={i === 0 ? "" : undefined} style={{ fontSize: fitPx(v, (mainW - 52) / (i === 0 ? 2.6 : 3.4), c.f(13.5)), fontWeight: 700, whiteSpace: "nowrap", lineHeight: 1.45 }}>{c.iso(v)}</p>
            </div>
          ))}
        </div>
      </div>
    );

    const parties = party(c, "c", {
      labelColor: col.secondInk, labelStyle: railLabel.letterSpacing ? { letterSpacing: railLabel.letterSpacing } : undefined,
      color: col.rail, width: mainW - 24, base: 25,
      style: { marginTop: c.s(34), borderInlineStart: `5px solid ${col.second}`, paddingInlineStart: c.s(16) },
    });

    const hasTerms = !!(t.terms && c.data.terms);
    const totalsW = inRail ? (hasTerms ? 262 : mainW) : 250;
    const gap = inRail && !hasTerms ? 0 : c.s(18);
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(18), size: c.f(40), color: col.onSecond, labelSize: c.f(12), labelStyle: { fontWeight: 800, letterSpacing: `${c.tracking(0.18)}em`, textTransform: c.upper(true) }, valueStyle: { fontWeight: 800 }, style: { background: col.second, borderRadius: 15, minHeight: c.s(72), alignItems: "center", marginTop: c.s(8) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(18), size: c.f(14), color: c.muted, labelColor: c.muted, labelStyle: { fontWeight: 600 }, valueStyle: { color: col.rail, fontWeight: 800 } }),
    );
    const card = payCard(c, {
      width: inRail && !hasTerms ? 0 : mainW - totalsW - gap, border: "#E6E8F0", background: col.panel, qrSize: 78, chrome: 26,
      boxStyle: { borderRadius: 13, borderWidth: 1, flexDirection: "row-reverse", justifyContent: "flex-end", gap: 10 },
      headingStyle: { fontSize: "calc(12px * var(--fit))" },
    }, { headingColor: col.secondInk, data: inRail ? { ...c.data, paymentInstructions: null, paymentQr: null } : c.data });

    return page(c, {
      behind: rail,
      head,
      short: <div style={{ marginInlineStart: RAIL }}>{compact(c, { rule: col.rail, title: col.secondInk, name: col.rail })}</div>,
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals, { gap }), style: { marginInlineStart: RAIL } })}
          {foot(c, {
            thanks: thanks(c, { color: col.rail, size: 27, style: { fontWeight: 800 } }),
            line: col.rail,
            color: c.muted,
            startInset: RAIL + c.padX,
            thanksWidth: 220,
          })}
        </>
      ),
    });
  },
};
