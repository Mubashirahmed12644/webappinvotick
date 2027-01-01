/** "Aurora Glow": a night sky of colour for a header, the figures floating over its edge, soft rounded blocks below. */
import { auroraColors } from "@/lib/invoice-templates/premium-palettes";
import { Art } from "../art";
import { body, compact, dates, fitPx, foot, initials, namePx, page, party, payCard, summary, thanks, titleCase, totalLine, totalsBox, type PremiumDesign } from "./kit";
import { TYPE } from "@/lib/invoice-templates/type-scale";

const W = 794;
const HEAD_H = 270;

export const auroraglow: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = auroraColors(tk.accent);
    return { band: col.base, line: col.lime, title: col.limeOnBase, text: col.onBase, link: "#FFFFFF", radius: 21 };
  },
  table: ({ accent, s, f }) => {
    const col = auroraColors(accent);
    const round = (ci: number, n: number) => ({
      ...(ci === 0 ? { borderStartStartRadius: 12, borderEndStartRadius: 12 } : {}),
      ...(ci === n - 1 ? { borderStartEndRadius: 12, borderEndEndRadius: 12 } : {}),
    });
    return {
      table: { borderCollapse: "separate", borderSpacing: 0 },
      headRow: { background: "transparent", color: col.limeOnBase },
      head: (ci, n) => ({ background: col.base, letterSpacing: "0.12em", paddingBlock: s(10), ...round(ci, n) }),
      row: () => ({ background: "transparent", borderBottom: "none" }),
      cell: (ci, n, i) => ({ paddingBlock: s(12), fontSize: f(13), borderTop: "2px solid transparent", ...(i % 2 === 0 ? { background: col.stripe } : {}), backgroundClip: "padding-box", ...round(ci, n), ...(ci === n - 1 ? { fontWeight: 800 } : ci === 0 ? { fontWeight: 700 } : {}) }),
    };
  },
  render: (c) => {
    const col = auroraColors(c.tk.accent);
    const t = c.data.toggles;
    const inner = W - c.padX * 2;
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const number: string = c.data.invoiceNumber;
    const title = titleCase(c.titleText);

    // The same rows the totals show, so the floating figures can never disagree with them: the total, what has come
    // in, and what is left (or, before anything has come in, the total alone).
    const floating = t.total ? (c.rows as any[]).filter((r) => ["total", "from-advance", "paid", "balance", "advance"].includes(r.key)) : [];
    const cells = floating.length > 3 ? [floating[0], floating[floating.length - 2], floating[floating.length - 1]] : floating;
    const cellW = cells.length === 1 ? 360 : inner / Math.max(1, cells.length);

    const head = (
      <div data-header>
        <div style={{ position: "relative", overflow: "hidden", minHeight: HEAD_H, background: col.base, color: "#FFFFFF", paddingInline: c.padX, paddingTop: c.s(30), paddingBottom: c.s(58) }}>
          <Art id="aurorawaves" w={W} h={HEAD_H} a={col.teal} b={col.blue} c={col.lime} rtl={c.rtl} gain={1} style={{ position: "absolute", left: 0, top: 0 }} />
          <div style={{ position: "relative", display: "flex", alignItems: "center", gap: c.s(14) }}>
            {c.hasLogo ? (
              c.logo(50, col.base, { plate: true })
            ) : initials(name) ? (
              <span style={{ width: 50, height: 50, flex: "none", borderRadius: 14, background: col.lime, color: col.onLime, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, fontWeight: 900 }}>{initials(name)}</span>
            ) : null}
            <p style={{ flex: "1 1 0", minWidth: 0, fontSize: namePx(name, inner - 300, c.f(18), 0.58), fontWeight: 800, lineHeight: 1.3, ...c.wrap }}>{name}</p>
            <div style={{ flex: "none", textAlign: "end" }}>
              <p style={{ fontSize: c.f(10.5), color: col.onBase, lineHeight: 1.4 }}>{c.labels.invoiceNo}</p>
              <p data-docno style={{ fontFamily: c.numberFont, fontSize: fitPx(number, 230, c.f(15), 0.62), fontWeight: 700, whiteSpace: "nowrap" }}>{c.iso(number)}</p>
            </div>
          </div>
          {t.title && <p data-title style={{ position: "relative", marginTop: c.s(20), fontSize: fitPx(title, inner, Math.min(c.f(94), TYPE.titleMax), 0.58), fontWeight: 900, letterSpacing: `${c.tracking(-0.045)}em`, lineHeight: 1.1, whiteSpace: "nowrap" }}>{title}</p>}
        </div>
        {cells.length > 0 && (
          <div data-avoid style={{ position: "relative", marginTop: -c.s(48), marginInline: c.padX, display: "flex", borderRadius: 21, overflow: "hidden", background: "#FFFFFF", border: `1px solid ${col.rule}`, boxShadow: `0 14px 26px -18px ${col.base}` }}>
            {cells.map((r: any, i: number) => {
              const hero = r.kind === "hero";
              return (
                <div key={r.key} style={{ flex: hero ? "1.2 1 0" : "1 1 0", minWidth: 0, minHeight: c.s(98), paddingInline: c.s(20), paddingBlock: c.s(16), display: "flex", flexDirection: "column", justifyContent: "center", background: hero ? col.lime : "#FFFFFF", color: hero ? col.onLime : col.base, borderInlineStart: i && !hero ? `1px solid ${col.rule}` : undefined }}>
                  <p style={{ fontSize: c.f(10.5), fontWeight: 700, letterSpacing: `${c.tracking(0.18)}em`, textTransform: c.upper(true), lineHeight: 1.4 }}>{r.label}</p>
                  <p data-money style={{ fontFamily: c.numberFont, fontSize: fitPx(r.value, (hero ? cellW * 1.1 : cellW) - 44, c.f(hero ? 38 : 30), 0.6), fontWeight: 800, letterSpacing: `${c.tracking(-0.03)}em`, whiteSpace: "nowrap", lineHeight: 1.35 }}>{c.iso(r.value)}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );

    const look = { labelColor: col.tealInk, labelStyle: { letterSpacing: `${c.tracking(0.18)}em` }, color: col.base, base: 16 } as const;
    const dated = dates(c).slice(0, 2);
    const parties = (
      <div style={{ display: "flex", justifyContent: "space-between", gap: c.s(22), marginTop: c.s(24) }}>
        {party(c, "c", { ...look, width: 260, style: { flex: "1.2 1 0" } }) ?? <span />}
        {party(c, "b", { ...look, width: 240, style: { flex: "1 1 0" } })}
        <div style={{ flex: "none", textAlign: "end" }}>
          {dated.map(([k, v]) => (
            <div key={k} style={{ marginBottom: c.s(7) }}>
              <p style={{ ...c.labelStyle(col.tealInk), letterSpacing: `${c.tracking(0.18)}em` }}>{k}</p>
              <p style={{ fontSize: c.f(13.5), fontWeight: 800, color: col.base, whiteSpace: "nowrap", lineHeight: 1.45 }}>{c.iso(v)}</p>
            </div>
          ))}
        </div>
      </div>
    );

    const totalsW = 270;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(15), size: c.f(23), color: "#FFFFFF", labelColor: col.limeOnBase, labelSize: c.f(11), labelStyle: { fontWeight: 800, letterSpacing: `${c.tracking(0.14)}em`, textTransform: c.upper(true) }, valueStyle: { fontWeight: 800 }, style: { background: col.base, borderRadius: 14, minHeight: c.s(52), alignItems: "center", marginTop: c.s(6) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(15), size: c.f(14), color: col.base, labelStyle: { fontWeight: 600 }, valueStyle: { fontWeight: 800 } }),
    );
    const card = payCard(c, {
      width: inner - totalsW - c.s(20), border: "transparent", background: col.cardFrom, qrSize: 92, chrome: 30,
      boxStyle: { borderRadius: 21, borderWidth: 0, background: `linear-gradient(${c.rtl ? 260 : 100}deg, ${col.cardFrom}, ${col.cardTo})`, flexDirection: "row-reverse", justifyContent: "flex-end", gap: 16, padding: "13px 16px 13px 13px" },
      headingStyle: { fontSize: "calc(11px * var(--fit))", letterSpacing: `${c.tracking(0.18)}em`, textTransform: "uppercase" },
    }, { headingColor: col.tealInk, textColor: col.base });

    return page(c, {
      head,
      short: compact(c, { rule: col.teal, title: col.tealInk, name: col.base }),
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals) })}
          {foot(c, {
            thanks: thanks(c, { color: col.tealInk, size: 40, style: { fontWeight: 900 } }),
            line: col.blue,
            color: c.muted,
            lineStyle: { borderTop: 0, height: 3, borderRadius: 2, background: `linear-gradient(90deg, ${col.teal}, ${col.blue})` },
          })}
        </>
      ),
    });
  },
};
