/** "Terracotta Arch": warm paper, an italic serif headline, the figure inside an arch with a rising sun, soft rows. */
import { terracottaColors } from "@/lib/invoice-templates/premium-palettes";
import { mix } from "@/lib/invoice-templates/colors";
import { Art } from "../art";
import { body, compact, dates, due, fitPx, foot, initials, namePx, page, paidWord, party, payCard, summary, thanks, titleCase, totalLine, totalsBox, type PremiumDesign } from "./kit";
import { TYPE } from "@/lib/invoice-templates/type-scale";

const W = 794;
const ARCH_W = 240;
const ARCH_H = 270;
const BOOK_EM = 0.6;
const SERIF = '"Invotick Serif", Georgia, serif';

export const terracotta: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = terracottaColors(tk.accent, tk.paper);
    return { band: col.arch, line: col.sun, title: "#FFFFFF", text: "#FFF3EA", link: "#FFFFFF", radius: 28 };
  },
  sheet: (tk) => tk.paper,
  table: ({ accent, paper, s, f }) => {
    const col = terracottaColors(accent, paper);
    // Each line is a white pill of its own. The gap between two is a clear border inside the cells, so a row's
    // height is still its whole height, which is what the paging counts.
    const pill = (ci: number, n: number) => ({
      background: "#FFFFFF", backgroundClip: "padding-box" as const, borderTop: "4px solid transparent", borderBottom: "4px solid transparent", paddingBlock: s(8), verticalAlign: "middle" as const,
      ...(ci === 0 ? { borderStartStartRadius: 21, borderEndStartRadius: 21 } : {}),
      ...(ci === n - 1 ? { borderStartEndRadius: 21, borderEndEndRadius: 21 } : {}),
    });
    return {
      table: { borderCollapse: "separate", borderSpacing: 0 },
      headRow: { background: "transparent", color: col.ink },
      head: () => ({ letterSpacing: "0.12em", paddingBlock: s(4) }),
      row: () => ({ background: "transparent", borderBottom: "none" }),
      cell: (ci, n) => ({ ...pill(ci, n), ...(ci === n - 1 ? { fontWeight: 900 } : ci === 1 ? { fontFamily: SERIF } : {}) }),
      sn: (sn) => (
        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 30, height: 30, borderRadius: 999, background: col.peach, color: col.ink, fontSize: f(11.5), fontWeight: 900 }}>
          {String(sn).padStart(2, "0")}
        </span>
      ),
      snWidth: 30,
    };
  },
  render: (c) => {
    const col = terracottaColors(c.tk.accent, c.paper);
    const t = c.data.toggles;
    const inner = W - c.padX * 2;
    const leftW = inner - ARCH_W - c.s(20);
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const number: string = c.data.invoiceNumber;
    const owed = due(c);
    const title = titleCase(c.titleText);
    const facts = [c.iso(number), ...dates(c).map(([k, v], i) => (i === 0 ? c.iso(v) : `${k}${c.sep}${c.iso(v)}`))];
    const factsLen = facts.join("     ").length;

    const head = (
      <div data-header style={{ paddingInline: c.padX, paddingTop: c.s(34), display: "flex", justifyContent: "space-between", alignItems: "stretch", gap: c.s(20) }}>
        <div style={{ minWidth: 0, flex: "1 1 0", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: c.s(8), paddingTop: c.s(8) }}>
          <div style={{ display: "flex", alignItems: "center", gap: c.s(13) }}>
            {c.hasLogo ? (
              c.logo(54, c.paper)
            ) : initials(name) ? (
              <span style={{ width: 54, height: 54, flex: "none", borderRadius: 999, background: col.arch, color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: c.headingFont, fontStyle: "italic", fontWeight: 700, fontSize: 21 }}>{initials(name)}</span>
            ) : null}
            {name && <p style={{ fontFamily: c.headingFont, fontStyle: "italic", fontWeight: 700, fontSize: namePx(name, leftW - 70, c.f(26), 0.56), lineHeight: 1.2, color: col.brown, ...c.wrap }}>{name}</p>}
          </div>
          {t.title && <p data-title style={{ fontFamily: c.headingFont, fontStyle: "italic", fontSize: fitPx(title, leftW, Math.min(c.f(108), TYPE.titleMax), 0.5), letterSpacing: `${c.tracking(-0.02)}em`, lineHeight: 1.06, color: col.arch, whiteSpace: "nowrap" }}>{title}</p>}
          <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: c.s(11), fontSize: fitPx("x".repeat(factsLen), leftW, c.f(12.5), 0.56), fontWeight: 700, color: col.brown, lineHeight: 1.5 }}>
            {facts.map((x, i) => (
              <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: c.s(11), whiteSpace: "nowrap" }}>
                {i > 0 && <span aria-hidden data-layer style={{ width: 5, height: 5, borderRadius: 999, background: col.arch }} />}
                <span data-docno={i === 0 ? "" : undefined}>{x}</span>
              </span>
            ))}
          </p>
        </div>
        <div style={{ width: ARCH_W, height: ARCH_H, flex: "none", position: "relative", background: col.arch, borderRadius: `${ARCH_W / 2}px ${ARCH_W / 2}px 0 0` }}>
          <Art id="sunarch" w={ARCH_W} h={ARCH_H} a="none" b={mix(col.arch, "#FFFFFF", 0.72)} c={col.sun} gain={1} style={{ position: "absolute", left: 0, top: 0 }} />
          {t.total && (
            <div style={{ position: "absolute", left: 16, right: 16, top: 134, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", color: "#FFFFFF" }}>
              <p style={{ fontSize: c.f(10.5), fontWeight: 700, letterSpacing: `${c.tracking(0.26)}em`, textTransform: c.upper(true), lineHeight: 1.4 }}>{owed.label}</p>
              <p data-money style={{ fontFamily: c.headingFont, fontSize: fitPx(owed.value, ARCH_W - 36, c.f(36), BOOK_EM), fontWeight: 700, whiteSpace: "nowrap", lineHeight: 1.4 }}>{c.iso(owed.value)}</p>
              {owed.paid && (
                <span style={{ marginTop: c.s(6), background: c.paper, color: col.ink, borderRadius: 999, paddingInline: c.s(14), paddingBlock: c.s(4), fontSize: c.f(11), fontWeight: 800, letterSpacing: `${c.tracking(0.12)}em`, textTransform: c.upper(true), whiteSpace: "nowrap" }}>{paidWord(c)}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );

    const look = { labelColor: col.ink, labelStyle: { letterSpacing: `${c.tracking(0.18)}em`, fontWeight: 900 }, color: col.brown, sub: col.sub, base: 17, nameStyle: { fontStyle: "italic", fontWeight: 700 } } as const;
    const parties = (
      <div style={{ display: "flex", justifyContent: "space-between", gap: c.s(28), marginTop: c.s(18), borderTop: `1px solid ${col.rule}`, borderBottom: `1px solid ${col.rule}`, paddingBlock: c.s(14) }}>
        {party(c, "c", { ...look, width: 360, style: { flex: "1 1 0" } }) ?? <span />}
        {party(c, "b", { ...look, width: 260, style: { textAlign: "end", maxWidth: "42%" } })}
      </div>
    );

    const totalsW = 288;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(19), size: c.f(24), em: BOOK_EM, color: "#FFFFFF", labelColor: col.peach, labelSize: c.f(11), labelStyle: { fontWeight: 900, letterSpacing: `${c.tracking(0.18)}em`, textTransform: c.upper(true) }, valueStyle: { fontFamily: c.headingFont }, style: { background: col.brown, borderRadius: 999, minHeight: c.s(54), alignItems: "center", marginTop: c.s(8) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(19), size: c.f(14), color: col.brown, labelColor: col.sub, labelStyle: { fontWeight: 600 }, valueStyle: { fontWeight: 900 } }),
    );
    const card = payCard(c, {
      width: inner - totalsW - c.s(20), border: "#FFFFFF", background: "#FFFFFF", qrSize: 86, chrome: 30,
      boxStyle: { borderRadius: 18, borderStartStartRadius: 56, flexDirection: "row-reverse", justifyContent: "flex-end", gap: 14, padding: "14px 13px 14px 18px" },
      headingStyle: { fontSize: "calc(11px * var(--fit))", letterSpacing: `${c.tracking(0.18)}em`, textTransform: "uppercase" },
    }, { headingColor: col.ink, textColor: col.brown });

    return page(c, {
      head,
      short: compact(c, { rule: col.arch, title: col.ink, name: col.brown }),
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals) })}
          {foot(c, {
            thanks: thanks(c, { color: col.arch, sub: col.sub, size: 44, style: { fontStyle: c.rtl ? undefined : "italic" } }),
            line: col.arch,
            color: col.sub,
          })}
        </>
      ),
    });
  },
};
