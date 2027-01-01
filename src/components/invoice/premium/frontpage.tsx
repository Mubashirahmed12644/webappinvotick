/** "Front Page": a newspaper. The sender's name is the masthead and the figure that matters is the headline. */
import { frontColors } from "@/lib/invoice-templates/premium-palettes";
import { Art } from "../art";
import { body, compact, dates, due, fitPx, foot, namePx, page, paidWord, party, payCard, summary, thanks, totalLine, totalsBox, type PremiumDesign } from "./kit";
import { TYPE } from "@/lib/invoice-templates/type-scale";

const W = 794;
const SERIF_EM = 0.6;
const ART_W = 173;

export const frontpage: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = frontColors(tk.accent, tk.paper);
    // A newspaper closes on a double rule, not a block: ink on the paper, the red for what to call.
    return { kind: "rule", band: "transparent", line: col.ink, title: col.ink, text: col.sub, link: col.redInk };
  },
  sheet: (tk) => tk.paper,
  table: ({ accent, paper, s, f }) => {
    const col = frontColors(accent, paper);
    return {
      headRow: { background: "transparent", color: col.redInk, borderBottom: `2.5px solid ${col.ink}` },
      head: () => ({ fontStyle: "italic", fontWeight: 400, fontSize: f(13), letterSpacing: 0, textTransform: "none", paddingBlock: s(6) }),
      row: () => ({ borderBottom: `1px solid ${col.rule}` }),
      cell: (ci, n) => ({ paddingBlock: s(11), ...(ci === n - 1 || ci === 0 ? { fontWeight: 700 } : {}) }),
    };
  },
  render: (c) => {
    const col = frontColors(c.tk.accent, c.paper);
    const t = c.data.toggles;
    const inner = W - c.padX * 2;
    const b = c.data.business;
    const name: string = t.sender ? b?.name ?? "" : "";
    const owed = due(c);
    const masthead: string = name || c.titleText;
    const words = masthead.trim().split(/\s+/);
    const ears: [string, string] = t.sender ? [b?.emailAddress || b?.phone || "", [b?.city, b?.country].filter(Boolean).join(", ")] : ["", ""];
    const dated = dates(c).slice(0, 2);
    const small = { fontSize: c.f(10.5), fontWeight: 700, letterSpacing: `${c.tracking(0.22)}em`, textTransform: c.upper(true), lineHeight: 1.5 } as const;

    // A long address is set small and plain, so it stays one word on its line.
    const ear = (text: string) => ({
      ...small, flex: "1 1 0", minWidth: 0, ...c.wrap,
      ...([...text].length > 26 ? { textTransform: "none" as const, letterSpacing: 0, fontSize: fitPx(text, 310, c.f(10.5), 0.62) } : null),
    });

    const mastSize = namePx(masthead, inner - 10, c.f(62), 0.56, 1, 0.5);
    const head = (
      <div data-header style={{ paddingInline: c.padX, paddingTop: c.s(24), textAlign: "center" }}>
        {(ears[0] || ears[1] || c.hasLogo) && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: c.s(12), borderBottom: `1px solid ${col.ink}`, paddingBottom: c.s(6) }}>
            <p style={{ ...ear(ears[0]), textAlign: "start" }}>{ears[0]}</p>
            {c.hasLogo && c.logo(38, c.paper)}
            <p style={{ ...ear(ears[1]), textAlign: "end" }}>{ears[1]}</p>
          </div>
        )}
        <p data-title={name ? undefined : ""} style={{ fontFamily: c.headingFont, fontSize: mastSize, fontWeight: 700, letterSpacing: `${c.tracking(-0.02)}em`, lineHeight: 1.24, paddingBlock: c.s(2), ...c.wrap }}>
          {words.length > 1 ? <>{words.slice(0, -1).join(" ")} <span style={{ fontStyle: c.rtl ? undefined : "italic", fontWeight: 400, color: col.redInk }}>{words[words.length - 1]}</span></> : masthead}
        </p>
        <div data-meta style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: c.s(14), borderTop: `4px solid ${col.ink}`, borderBottom: `1px solid ${col.ink}`, minHeight: c.s(35), paddingBlock: c.s(4), fontSize: c.f(12.5), textAlign: "start" }}>
          {t.title && <span data-title={name ? "" : undefined} style={{ fontWeight: 700, fontSize: c.f(14.5), letterSpacing: `${c.tracking(0.3)}em`, textTransform: c.upper(true), color: col.redInk, whiteSpace: "nowrap" }}>{c.titleText}</span>}
          <span data-docno style={{ fontSize: fitPx(c.data.invoiceNumber, 240, c.f(12.5)), whiteSpace: "nowrap" }}>{c.iso(c.data.invoiceNumber)}</span>
          {dated.map(([k, v]) => (
            <span key={k} style={{ whiteSpace: "nowrap" }}>{k}{c.sep}{c.iso(v)}</span>
          ))}
        </div>
      </div>
    );

    const deck = owed.paid ? `${paidWord(c)}.` : "";
    const lead = t.total ? (
      <div data-block style={{ display: "flex", justifyContent: "space-between", alignItems: "stretch", gap: c.s(20), marginTop: c.s(14) }}>
        <div style={{ minWidth: 0, flex: "1 1 0", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <p style={{ ...small, color: col.redInk, letterSpacing: `${c.tracking(0.36)}em` }}>{owed.label}</p>
          <p data-money style={{ fontFamily: c.headingFont, fontSize: fitPx(owed.value, inner - ART_W - c.s(20) - 8, Math.min(c.f(74), TYPE.headlineMax), SERIF_EM), fontWeight: 700, letterSpacing: `${c.tracking(-0.02)}em`, lineHeight: 1.18, whiteSpace: "nowrap" }}>{c.iso(owed.value)}</p>
          {deck && <p style={{ fontStyle: "italic", fontSize: c.f(18), color: col.sub, lineHeight: 1.35 }}>{deck}</p>}
        </div>
        <div aria-hidden data-layer style={{ width: ART_W, flex: "none", minHeight: c.s(108), position: "relative", overflow: "hidden", background: col.red }}>
          <Art id="halftonecorner" w={ART_W} h={150} a="#FFFFFF" b="#FFFFFF" rtl={c.rtl} gain={1} style={{ position: "absolute", insetInlineEnd: 0, bottom: 0 }} />
        </div>
      </div>
    ) : null;

    const look = { labelColor: col.redInk, labelStyle: { letterSpacing: `${c.tracking(0.22)}em` }, color: col.ink, sub: col.sub, base: 16 } as const;
    const parties = (
      <>
        {lead}
        <div style={{ display: "flex", alignItems: "stretch", marginTop: c.s(14), borderTop: `1px solid ${col.ink}`, borderBottom: `1px solid ${col.ink}`, paddingBlock: c.s(9) }}>
          {t.receiver && <div style={{ flex: "1 1 0", minWidth: 0, paddingInlineEnd: c.s(16) }}>{party(c, "c", { ...look, width: 320 })}</div>}
          {t.sender && <div style={{ flex: "1 1 0", minWidth: 0, borderInlineStart: t.receiver ? `1px solid ${col.ink}` : undefined, paddingInlineStart: t.receiver ? c.s(16) : 0 }}>{party(c, "b", { ...look, width: 320 })}</div>}
        </div>
      </>
    );

    const totalsW = 290;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(15), size: c.f(26), em: SERIF_EM, color: "#FFFFFF", labelSize: c.f(11), labelStyle: { fontWeight: 700, letterSpacing: `${c.tracking(0.2)}em`, textTransform: c.upper(true) }, valueStyle: { fontWeight: 700 }, style: { background: col.red, minHeight: c.s(53), alignItems: "center", marginTop: c.s(4) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(2), size: c.f(14), color: col.ink, valueStyle: { fontWeight: 700 }, style: { borderBottom: `1px solid ${col.rule}`, paddingBlock: c.s(5) } }),
    );
    const card = payCard(c, {
      width: inner - totalsW - c.s(24), border: col.ink, background: "#FFFFFF", qrSize: 84, chrome: 28,
      boxStyle: { borderRadius: 0, borderWidth: 1, boxShadow: `${c.rtl ? -5 : 5}px 5px 0 ${col.ink}`, padding: "12px 11px 11px 16px" },
      headingStyle: { fontSize: "calc(11px * var(--fit))", letterSpacing: `${c.tracking(0.22)}em`, textTransform: "uppercase" },
    }, { headingColor: col.redInk, textColor: col.ink });

    return page(c, {
      head,
      short: compact(c, { rule: col.ink, title: col.redInk, name: col.ink }),
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals, { gap: c.s(24) }) })}
          {foot(c, {
            thanks: thanks(c, { color: col.ink, sub: col.sub, size: 34, style: { fontStyle: c.rtl ? undefined : "italic" } }),
            line: col.ink,
            color: col.sub,
          })}
        </>
      ),
    });
  },
};
