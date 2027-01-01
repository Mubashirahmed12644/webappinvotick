/** "Bold Poster": a flat colour masthead with a headline as wide as the page, a black strip of facts, black rules. */
import { posterColors } from "@/lib/invoice-templates/premium-palettes";
import { body, compact, dates, due, fitPx, foot, initials, namePx, page, paidWord, party, payCard, summary, totalLine, totalsBox, type Ctx, type PremiumDesign } from "./kit";
import { LABELS } from "@/lib/invoice-labels";

const W = 794;
/** The narrow face's average advance, in em. */
const POSTER_EM = 0.47;
/** Its figures are wider than its letters. */
const FIGURE_EM = 0.57;

function headline(c: Ctx, color: string, width: number) {
  const word: string = c.titleText.toLocaleUpperCase();
  const poster: string = c.FONTS.poster;
  // A Latin word of a poster's length is drawn to the page's exact width; anything else is set as large as fits.
  if (/^[A-ZÀ-ɏ]{5,12}$/.test(word)) {
    return (
      <svg data-title width={width} height={146} viewBox={`0 0 ${width} 146`} role="img" aria-label={word} style={{ display: "block", direction: "ltr" }}>
        <text x="-2" y="143" textLength={width + 3} lengthAdjust="spacingAndGlyphs" fill={color} style={{ fontFamily: poster, fontSize: 196, fontWeight: 900 }}>{word}</text>
      </svg>
    );
  }
  return (
    <p data-title style={{ fontFamily: poster, fontSize: fitPx(word, width, 120, POSTER_EM), fontWeight: 900, lineHeight: 1.1, color, whiteSpace: "nowrap" }}>{word}</p>
  );
}

export const poster: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = posterColors(tk.accent);
    return { band: col.black, line: col.fill, title: col.pop, text: "#E4E4E4", link: col.pop, radius: 0 };
  },
  table: ({ accent, s, f }) => {
    const col = posterColors(accent);
    return {
      headRow: { background: col.black, color: "#FFFFFF" },
      head: () => ({ letterSpacing: "0.14em", paddingBlock: s(8) }),
      row: () => ({ borderBottom: `2px solid ${col.black}` }),
      cell: (ci, n) => ({ paddingBlock: s(10), ...(ci === n - 1 ? { fontWeight: 900 } : {}) }),
      sn: (sn) => (
        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 28, height: 28, background: col.fill, color: col.onFill, fontSize: f(12), fontWeight: 900 }}>
          {String(sn).padStart(2, "0")}
        </span>
      ),
      snWidth: 28,
    };
  },
  render: (c) => {
    const col = posterColors(c.tk.accent);
    const t = c.data.toggles;
    const inner = W - c.padX * 2;
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const number: string = c.data.invoiceNumber;
    const owed = due(c);

    const mark = c.hasLogo ? (
      c.logo(46, col.fill, { plate: true })
    ) : initials(name) ? (
      <span style={{ width: 46, height: 46, flex: "none", background: col.black, color: col.pop, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: c.FONTS.poster, fontSize: 24, fontWeight: 900 }}>{initials(name)}</span>
    ) : null;

    type Fact = { k?: string; v: string; strong?: boolean };
    const facts: Fact[] = [
      ...dates(c).slice(0, 2).map(([k, v]) => ({ k, v })),
      ...(t.total ? [{ k: c.totalLabel, v: c.money(c.data.total) }] : []),
      ...(t.total && owed.kind === "paid" ? [{ v: paidWord(c), strong: true }] : []),
      ...(t.total && (owed.kind === "due" || owed.kind === "advance") ? [{ k: owed.label, v: owed.value, strong: true }] : []),
    ];
    const factW = inner / Math.max(1, facts.length) - c.s(14);

    const head = (
      <div data-header>
        <div style={{ background: col.fill, color: col.onFill, paddingInline: c.padX, paddingTop: c.s(28), paddingBottom: c.s(6) }}>
          <div style={{ display: "flex", alignItems: "center", gap: c.s(13) }}>
            {mark}
            <p style={{ flex: "1 1 0", fontSize: namePx(name, 370, c.f(18), 0.66), fontWeight: 900, lineHeight: 1.2, textTransform: c.upper(true), ...c.wrap }}>{name}</p>
            <div style={{ flex: "none", textAlign: "end" }}>
              <p style={{ fontSize: c.f(11), fontWeight: 700, letterSpacing: `${c.tracking(0.14)}em`, textTransform: c.upper(true) }}>{c.labels.invoiceNo}</p>
              <p data-docno style={{ fontSize: fitPx(number, 250, c.f(20)), fontWeight: 900, whiteSpace: "nowrap", lineHeight: 1.25 }}>{c.iso(number)}</p>
            </div>
          </div>
          {t.title && <div style={{ marginTop: c.s(14) }}>{headline(c, col.onFill, inner)}</div>}
        </div>
        <div style={{ background: col.black, color: "#FFFFFF", paddingInline: c.padX, minHeight: 62, display: "flex", alignItems: "center", justifyContent: "space-between", gap: c.s(14) }}>
          {facts.map((x, i) => (
            <div key={i} style={{ minWidth: 0, textAlign: i && i === facts.length - 1 ? "end" : "start" }}>
              {x.k && <p style={{ fontSize: c.f(10), fontWeight: 700, color: "#BDBDBD", letterSpacing: `${c.tracking(0.16)}em`, textTransform: c.upper(true), lineHeight: 1.4 }}>{x.k}</p>}
              <p data-money={x.strong && x.k ? "" : undefined} style={{ fontSize: fitPx(x.v, factW, c.f(17), 0.6), fontWeight: 800, color: x.strong ? col.pop : "#FFFFFF", whiteSpace: "nowrap", lineHeight: 1.35, textTransform: c.upper(!!x.strong && !x.k) }}>{c.iso(x.v)}</p>
            </div>
          ))}
        </div>
      </div>
    );

    const label = { letterSpacing: `${c.tracking(0.18)}em`, fontWeight: 900 };
    const parties = (
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: c.s(24), marginTop: c.s(28) }}>
        {party(c, "c", { labelColor: col.black, labelStyle: label, color: col.black, sub: col.black, width: 380, base: 40, em: POSTER_EM, inline: true, style: { flex: "1 1 0" }, nameStyle: { fontFamily: c.FONTS.poster, fontWeight: 900, lineHeight: 1.12, textTransform: c.upper(true) } }) ?? <span />}
        {party(c, "b", { labelColor: col.black, labelStyle: label, color: col.black, sub: col.black, width: 260, base: 15.5, inline: true, style: { textAlign: "end", maxWidth: "42%" } })}
      </div>
    );

    const totalsW = 292;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(13), size: c.f(42), em: FIGURE_EM, color: col.pop, labelSize: c.f(11.5), labelStyle: { fontWeight: 900, letterSpacing: `${c.tracking(0.16)}em` }, valueStyle: { fontFamily: c.FONTS.poster, fontWeight: 900 }, style: { background: col.black, minHeight: c.s(64), alignItems: "center", marginTop: c.s(6) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(10), size: c.f(16), color: col.black, labelStyle: { fontWeight: 800, letterSpacing: `${c.tracking(0.12)}em`, textTransform: c.upper(true) }, valueStyle: { fontWeight: 800 } }),
    );
    const card = payCard(c, {
      width: inner - totalsW - c.s(20), border: col.black, background: "#FFFFFF", qrSize: 88, chrome: 30,
      boxStyle: { borderRadius: 0, borderWidth: 4, flexDirection: "row-reverse", justifyContent: "flex-end", gap: 14, padding: "11px 12px" },
      headingStyle: { display: "inline-block", background: col.fill, color: col.onFill, padding: "3px 7px", marginBottom: 3, fontSize: "calc(11px * var(--fit))", letterSpacing: `${c.tracking(0.12)}em`, textTransform: "uppercase" },
    }, { textColor: col.black });

    const word = (c.labels.thankYou || LABELS.thankYou).toLocaleUpperCase();
    return page(c, {
      head,
      short: compact(c, { rule: col.black, title: col.black, ruleStyle: `3px solid ${col.black}` }),
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals) })}
          {foot(c, {
            thanks: c.footerThanks ? null : (
              <div style={{ color: col.black }}>
                <p style={{ fontFamily: c.FONTS.poster, fontSize: fitPx(word, c.s(520), c.f(56), POSTER_EM), fontWeight: 900, lineHeight: 0.98, maxWidth: c.s(230), overflowWrap: "normal" }}>{word}</p>
                <p style={{ marginTop: c.s(9), fontSize: c.f(12), fontWeight: 600, ...c.wrap }}>{c.labels.thankYouNote || LABELS.thankYouNote}</p>
              </div>
            ),
            line: col.black,
            color: "#333333",
            lineStyle: { borderTopWidth: 3 },
          })}
        </>
      ),
    });
  },
};
