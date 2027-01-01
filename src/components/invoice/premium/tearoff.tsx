/** "Tear-off Slip": a ticket for a header and, at the foot, a slip to tear off with how to pay and what is owed. */
import { tearoffColors } from "@/lib/invoice-templates/premium-palettes";
import { Art } from "../art";
import { compact, dates, due, fitPx, initials, namePx, page, paidWord, party, payCard, signLine, summary, thanks, totalLine, totalsBox, type PremiumDesign } from "./kit";

const W = 794;
const STUB = 238;
const NUNITO_EM = 0.62;

function Scissors({ color }: { color: string }) {
  return (
    <svg aria-hidden data-layer width="20" height="16" viewBox="0 0 24 20" fill="none" stroke={color} strokeWidth="2" style={{ flex: "none" }}>
      <circle cx="5" cy="5" r="3.4" />
      <circle cx="5" cy="15" r="3.4" />
      <path d="M8 7l15 9M8 13l15-9" />
    </svg>
  );
}

export const tearoff: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = tearoffColors(tk.accent);
    return { band: col.stub, line: col.main, title: "#FFFFFF", text: "#F7DDE6", link: "#FFFFFF", radius: 14 };
  },
  table: ({ accent, s, f }) => {
    const col = tearoffColors(accent);
    return {
      headRow: { background: "transparent", color: col.headInk },
      head: (ci, n) => ({
        background: col.head, letterSpacing: "0.12em", paddingBlock: s(9),
        ...(ci === 0 ? { borderStartStartRadius: 11, borderEndStartRadius: 11 } : {}),
        ...(ci === n - 1 ? { borderStartEndRadius: 11, borderEndEndRadius: 11 } : {}),
      }),
      row: () => ({ borderBottom: `1.5px dashed ${col.rule}` }),
      cell: (ci, n) => ({ paddingBlock: s(12), fontSize: f(13), ...(ci === n - 1 ? { fontWeight: 900 } : ci === 0 ? { fontWeight: 800 } : {}) }),
    };
  },
  render: (c) => {
    const col = tearoffColors(c.tk.accent);
    const t = c.data.toggles;
    const inner = W - c.padX * 2;
    const leftW = inner - STUB - 48;
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const number: string = c.data.invoiceNumber;
    const owed = due(c);
    const word: string = c.titleText;
    const facts = [c.iso(number), ...dates(c).slice(0, 2).map(([k, v], i) => (i === 0 ? c.iso(v) : `${k}${c.sep}${c.iso(v)}`))];
    const factsLen = facts.join(" · ").length;
    const paperFill = c.paper;
    const notch = (at: "top" | "bottom") => (
      <span aria-hidden data-layer style={{ position: "absolute", insetInlineStart: -13, [at]: -12, width: 24, height: 24, borderRadius: 999, background: paperFill }} />
    );

    const head = (
      <div data-header style={{ paddingInline: c.padX, paddingTop: c.s(28) }}>
        <div style={{ display: "flex", minHeight: 184, borderRadius: 21, overflow: "hidden", background: col.main, color: col.onMain }}>
          <div style={{ flex: "1 1 0", minWidth: 0, position: "relative", overflow: "hidden", padding: "18px 24px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: c.s(8) }}>
            <Art id="tearstripes" w={W - c.padX * 2 - STUB} h={230} a={col.onMain} b={col.onMain} rtl={c.rtl} gain={1} style={{ position: "absolute", left: 0, top: 0 }} />
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: c.s(13) }}>
              {c.hasLogo ? (
                c.logo(56, col.main, { plate: true })
              ) : initials(name) ? (
                <span style={{ width: 56, height: 56, flex: "none", borderRadius: 16, background: "#FFFFFF", color: col.headInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21, fontWeight: 900 }}>{initials(name)}</span>
              ) : null}
              {name && <p style={{ fontSize: namePx(name, leftW - 76, c.f(19), 0.6), fontWeight: 900, lineHeight: 1.25, ...c.wrap }}>{name}</p>}
            </div>
            {t.title && <p data-title style={{ position: "relative", fontSize: fitPx(word, leftW, c.f(52), 0.7), fontWeight: 900, letterSpacing: `${c.tracking(0.05)}em`, textTransform: c.upper(true), lineHeight: 1.12, whiteSpace: "nowrap" }}>{word}</p>}
            <p style={{ position: "relative", display: "flex", flexWrap: "wrap", columnGap: c.s(8), fontSize: fitPx("x".repeat(factsLen), leftW, c.f(12), 0.56), fontWeight: 700, lineHeight: 1.5 }}>
              {facts.map((x, i) => (
                <span key={i} data-docno={i === 0 ? "" : undefined} style={{ whiteSpace: "nowrap" }}>{i > 0 ? "· " : ""}{x}</span>
              ))}
            </p>
          </div>
          {t.total && (
            <div style={{ width: STUB, flex: "none", position: "relative", background: col.stub, color: "#FFFFFF", borderInlineStart: "3px dashed #FFFFFF", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", paddingInline: 14 }}>
              {notch("top")}
              {notch("bottom")}
              <p style={{ fontSize: c.f(10.5), fontWeight: 800, letterSpacing: `${c.tracking(0.24)}em`, textTransform: c.upper(true), color: col.pinkOnStub, lineHeight: 1.5 }}>{owed.label}</p>
              <p data-money style={{ fontSize: fitPx(owed.value, STUB - 34, c.f(37), NUNITO_EM), fontWeight: 900, whiteSpace: "nowrap", lineHeight: 1.4 }}>{c.iso(owed.value)}</p>
              {owed.paid && (
                <span style={{ marginTop: c.s(8), border: `2px solid ${col.mint}`, color: col.mint, borderRadius: 999, paddingInline: c.s(15), paddingBlock: c.s(4), fontSize: c.f(11), fontWeight: 900, letterSpacing: `${c.tracking(0.12)}em`, textTransform: c.upper(true), whiteSpace: "nowrap" }}>{paidWord(c)}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );

    const look = { labelColor: col.main, labelStyle: { letterSpacing: `${c.tracking(0.18)}em`, fontWeight: 900 }, base: 16, nameStyle: { fontWeight: 900 } } as const;
    const parties = (
      <div style={{ display: "flex", justifyContent: "space-between", gap: c.s(28), marginTop: c.s(18) }}>
        {party(c, "c", { ...look, width: 380, style: { flex: "1 1 0" } }) ?? <span />}
        {party(c, "b", { ...look, width: 260, style: { textAlign: "end", maxWidth: "44%" } })}
      </div>
    );

    const first = !c.continued && !c.continuation;
    const closing = !c.hideSummary && !c.continuation;
    const slipped = closing && summary(c, null, null) !== null;

    const totalsW = 274;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(16), size: c.f(26), em: NUNITO_EM, color: "#FFFFFF", labelColor: col.pinkOnStub, labelSize: c.f(11), labelStyle: { fontWeight: 900, letterSpacing: `${c.tracking(0.14)}em`, textTransform: c.upper(true) }, valueStyle: { fontWeight: 900 }, style: { background: col.stub, minHeight: c.s(58), alignItems: "center", marginTop: c.s(6) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(16), size: c.f(14), color: col.stub, labelStyle: { fontWeight: 700 }, valueStyle: { fontWeight: 900 } }),
      { background: "#FFFFFF", borderRadius: 13, overflow: "hidden", paddingTop: c.s(5) });
    const card = payCard(c, {
      width: inner - totalsW - c.s(18), border: "transparent", background: "transparent", qrSize: 92, chrome: 22,
      boxStyle: { borderWidth: 0, padding: 0, flexDirection: "row-reverse", justifyContent: "flex-end", gap: 16 },
      headingStyle: { fontSize: "calc(11px * var(--fit))", fontWeight: 900, letterSpacing: `${c.tracking(0.18)}em`, textTransform: "uppercase" },
    }, { headingColor: col.headInk, textColor: col.stub });

    const slip = slipped ? (
      <div style={{ paddingTop: c.s(12) }}>
        <div style={{ paddingInline: c.padX, display: "flex", alignItems: "center", gap: c.s(10), marginBottom: c.s(5) }}>
          <Scissors color={col.main} />
          <p style={{ fontSize: c.f(11), fontWeight: 900, letterSpacing: `${c.tracking(0.18)}em`, textTransform: c.upper(true), color: col.headInk, whiteSpace: "nowrap", lineHeight: 1.4 }}>
            {c.labels.invoiceNo}{c.sep}{c.iso(number)}
          </p>
          <span aria-hidden data-layer style={{ flex: "1 1 0", borderTop: `2px dashed ${col.main}` }} />
        </div>
        <div style={{ background: col.pale, paddingInline: c.padX, paddingTop: c.s(2), paddingBottom: c.s(14) }}>
          {summary(c, card, totals, { gap: c.s(18), marginTop: c.s(12) })}
        </div>
      </div>
    ) : null;

    return page(c, {
      head,
      short: compact(c, { rule: col.main, title: col.headInk, name: col.stub }),
      children: (
        <>
          <div style={{ paddingInline: c.padX, display: "flex", flexDirection: "column", position: "relative" }}>
            {first && parties}
            {first && !c.remarksInBillTo && c.remarksBlock()}
            {c.table}
            {c.flowBlock}
            {c.notesBlock}
            {c.inlineMarks}
          </div>
          {/* The sign-off and the slip stand together at the foot, so the signature's line stays where it was first read. */}
          <div style={{ marginTop: "auto" }}>
            {closing && (
              <div data-block style={{ paddingInline: c.padX, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: c.s(20), marginTop: c.s(18) }}>
                <div style={{ minWidth: 0, flex: "1 1 0" }}>{thanks(c, { color: col.main, size: 33, style: { fontWeight: 900 } })}</div>
                {c.signLine && (
                  <div style={{ width: c.s(210), flex: "none", paddingTop: c.s(44) }}>{signLine(c, { line: col.main, color: c.muted })}</div>
                )}
              </div>
            )}
            {slip}
          </div>
        </>
      ),
    });
  },
};
