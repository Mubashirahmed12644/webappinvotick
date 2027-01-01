/** "Blueprint": a drawing sheet. Grid paper, a ruled title block, mono figures, a dimension line and an orange balance. */
import { blueprintColors } from "@/lib/invoice-templates/premium-palettes";
import { readableOn } from "@/lib/invoice-templates/colors";
import { LABELS } from "@/lib/invoice-labels";
import { Art } from "../art";
import { body, compact, dates, due, fitPx, foot, namePx, page, paidWord, party, payCard, summary, totalLine, totalsBox, type PremiumDesign } from "./kit";

const W = 794;
const MONO_EM = 0.62;
const MONO = '"Geist Mono", ui-monospace, Menlo, monospace';

function gridPaper(grid: string): string {
  const one = (to: string) => `linear-gradient(to ${to}, ${grid} 1px, transparent 1px) 0 0 / 16px 16px`;
  return `${one("bottom")}, ${one("right")}, #ffffff`;
}

export const blueprint: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = blueprintColors(tk.accent);
    return { band: col.dark, line: col.orange, title: "#FFFFFF", text: col.onBlue, link: readableOn(col.orange, col.dark, 4.6), radius: 0 };
  },
  sheet: (tk) => gridPaper(blueprintColors(tk.accent).grid),
  table: ({ accent, s }) => {
    const col = blueprintColors(accent);
    const across = `1px solid ${col.dark}`;
    const down = "1px solid rgba(10, 30, 70, 0.25)";
    return {
      wrap: { border: `2px solid ${col.dark}`, background: "#FFFFFF" },
      headRow: { background: col.dark, color: "#FFFFFF" },
      head: (ci) => ({ letterSpacing: "0.1em", paddingBlock: s(8), ...(ci ? { borderInlineStart: "1px solid rgba(255, 255, 255, 0.25)" } : {}) }),
      row: () => ({ borderTop: across, borderBottom: "none" }),
      cell: (ci, n) => ({ paddingBlock: s(10), ...(ci ? { borderInlineStart: down } : { color: col.blue, fontWeight: 700 }), ...(ci === n - 1 ? { fontWeight: 800, color: col.dark } : {}) }),
      sn: (sn) => <span style={{ fontFamily: MONO, fontWeight: 700, color: col.blue }}>{String(sn).padStart(2, "0")}</span>,
    };
  },
  render: (c) => {
    const col = blueprintColors(c.tk.accent);
    const t = c.data.toggles;
    const inner = W - c.padX * 2;
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const number: string = c.data.invoiceNumber;
    const owed = due(c);
    const word: string = c.titleText;
    const mono = c.headingFont;

    const glyph = c.hasLogo ? (
      c.logo(46, col.blue, { plate: true })
    ) : (
      <svg aria-hidden data-layer width="44" height="44" viewBox="0 0 40 40" fill="none" stroke="#FFFFFF" strokeWidth="2" style={{ flex: "none" }}>
        <rect x="1" y="1" width="38" height="38" />
        <path d="M8 32L32 8M8 8h10v10H8zM22 22h10v10H22z" />
      </svg>
    );
    const measure: string = owed.paid ? paidWord(c) : `${owed.label}  ${owed.value}`;
    const tick = (
      <span aria-hidden data-layer style={{ flex: "1 1 0", minWidth: 20, height: 12, borderInline: `2px solid ${col.orange}`, background: `linear-gradient(${col.orange}, ${col.orange}) center / 100% 1.5px no-repeat` }} />
    );

    const head = (
      <div data-header>
        <div style={{ background: col.blue, color: "#FFFFFF", position: "relative", overflow: "hidden", borderBottom: `8px solid ${col.orange}`, minHeight: 188, paddingInline: c.padX, paddingTop: c.s(20), paddingBottom: c.s(12) }}>
          <Art id="draftsheet" w={W} h={228} a="#FFFFFF" b="#FFFFFF" rtl={c.rtl} gain={1} style={{ position: "absolute", left: 0, top: 0 }} />
          <div style={{ position: "relative", width: 470 }}>
            <div style={{ display: "flex", alignItems: "center", gap: c.s(14) }}>
              {glyph}
              <p style={{ fontFamily: mono, fontSize: namePx(name, 400, c.f(17), 0.66), fontWeight: 700, textTransform: c.upper(true), letterSpacing: `${c.tracking(0.06)}em`, lineHeight: 1.3, ...c.wrap }}>{name}</p>
            </div>
            {t.title && <p data-title style={{ marginTop: c.s(12), fontFamily: mono, fontSize: fitPx(word, 440, c.f(60), 0.7), fontWeight: 800, letterSpacing: `${c.tracking(0.08)}em`, lineHeight: 1.08, whiteSpace: "nowrap" }}>{word}</p>}
            {t.total && (
              <div style={{ display: "flex", alignItems: "center", gap: c.s(10), marginTop: c.s(8), width: 420 }}>
                {tick}
                <span data-money style={{ fontFamily: mono, fontSize: fitPx(measure, 340, c.f(14.5), MONO_EM), fontWeight: 600, letterSpacing: `${c.tracking(0.04)}em`, textTransform: c.upper(true), whiteSpace: "pre" }}>{owed.paid ? measure : <>{owed.label}  <span style={{ textTransform: "none" }}>{c.iso(owed.value)}</span></>}</span>
                {tick}
              </div>
            )}
          </div>
        </div>
      </div>
    );

    const cellLabel = { fontFamily: mono, letterSpacing: `${c.tracking(0.12)}em`, textTransform: c.upper(true), fontWeight: 600 } as const;
    const rule = `1px solid ${col.dark}`;
    const pad = { paddingInline: c.s(13), paddingBlock: c.s(8) };
    const meta: [string, string][] = [[c.labels.invoiceNo, number], ...dates(c).slice(0, 2)];
    const look = { labelColor: col.blue, labelStyle: cellLabel, color: col.dark, sub: col.sub } as const;
    const parties = (
      <div style={{ marginTop: c.s(18), border: `2px solid ${col.dark}`, background: "#FFFFFF" }}>
        <div style={{ display: "flex", alignItems: "stretch" }}>
          {t.receiver && <div style={{ ...pad, flex: "1.4 1 0", minWidth: 0, background: col.wash }}>{party(c, "c", { ...look, width: 360, base: 19 })}</div>}
          {t.sender && <div style={{ ...pad, flex: "1 1 0", minWidth: 0, borderInlineStart: t.receiver ? rule : undefined }}>{party(c, "b", { ...look, width: 260, base: 14, size: 11 })}</div>}
        </div>
        <div data-meta style={{ display: "grid", gridTemplateColumns: `repeat(${meta.length}, minmax(0,1fr))`, borderTop: rule }}>
          {meta.map(([k, v], i) => (
            <div key={k} style={{ ...pad, paddingBlock: c.s(8), minWidth: 0, borderInlineStart: i ? rule : undefined }}>
              <p style={{ ...c.labelStyle(col.blue), ...cellLabel }}>{k}</p>
              <p data-docno={i === 0 ? "" : undefined} style={{ fontFamily: mono, fontSize: fitPx(v, inner / meta.length - 30, c.f(13.5), MONO_EM), fontWeight: 600, color: col.dark, whiteSpace: "nowrap", lineHeight: 1.5 }}>{c.iso(v)}</p>
            </div>
          ))}
        </div>
      </div>
    );

    const totalsW = 268;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(13), size: c.f(28), em: MONO_EM, color: col.onOrange, labelSize: c.f(11), labelStyle: { fontFamily: mono, fontWeight: 800, letterSpacing: `${c.tracking(0.1)}em`, textTransform: c.upper(true) }, valueStyle: { fontWeight: 800 }, style: { background: col.orange, minHeight: c.s(60), alignItems: "center" } })
        : totalLine(c, r, { width: totalsW, pad: c.s(13), size: c.f(15), em: MONO_EM, color: col.dark, labelColor: col.sub, labelStyle: { fontFamily: mono, fontWeight: 600, letterSpacing: `${c.tracking(0.1)}em`, textTransform: c.upper(true) }, style: { borderBottom: rule, paddingBlock: c.s(7) } }),
      { border: `2px solid ${col.dark}`, background: "#FFFFFF" });
    const card = payCard(c, {
      width: inner - totalsW - c.s(20), border: col.dark, background: "#FFFFFF", qrSize: 88, chrome: 28,
      boxStyle: { borderRadius: 0, borderWidth: 2, padding: "12px 10px 12px 13px" },
      headingStyle: { display: "inline-block", background: col.dark, color: "#FFFFFF", padding: "3px 9px", marginBottom: 4, fontFamily: mono, fontWeight: 600, fontSize: "calc(10.5px * var(--fit))", letterSpacing: `${c.tracking(0.12)}em`, textTransform: "uppercase" },
    }, { textColor: col.dark });

    const thank = c.labels.thankYou || LABELS.thankYou;
    return page(c, {
      // The grid is the sheet's (so it runs under the footer's margins too); this copy is for a page with no sheet.
      behind: c.paperless ? null : <div aria-hidden data-layer style={{ position: "absolute", inset: 0, zIndex: -1, background: gridPaper(col.grid) }} />,
      style: { background: "transparent" },
      head,
      short: compact(c, { rule: col.dark, title: col.blue, name: col.dark }),
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals) })}
          {foot(c, {
            thanks: c.footerThanks ? null : (
              <>
                <p style={{ fontFamily: mono, fontSize: fitPx(thank, 300, c.f(34), 0.64), fontWeight: 800, color: col.blue, letterSpacing: `${c.tracking(-0.02)}em`, lineHeight: 1.2, whiteSpace: "nowrap" }}>{thank}</p>
                <p style={{ marginTop: c.s(5), fontSize: c.f(12), color: col.sub, ...c.wrap }}>{c.labels.thankYouNote || LABELS.thankYouNote}</p>
              </>
            ),
            line: col.dark,
            color: col.sub,
          })}
        </>
      ),
    });
  },
};
