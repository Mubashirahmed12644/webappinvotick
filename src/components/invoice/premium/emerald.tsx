/** "Emerald Heritage": a deep band with a gold crest and a centred name, a gold plaque, three ruled columns. */
import { emeraldColors } from "@/lib/invoice-templates/premium-palettes";
import { Art } from "../art";
import { body, compact, dates, fitPx, foot, initials, namePx, page, party, payCard, summary, thanks, totalLine, totalsBox, type Ctx, type PremiumDesign } from "./kit";

const W = 794;

function crest(c: Ctx, col: ReturnType<typeof emeraldColors>) {
  const name = c.data.toggles.sender ? c.data.business?.name : null;
  const letters = initials(name);
  const size = 78;
  if (!c.hasLogo && !letters) return null;
  return (
    <div style={{ width: size, height: size, position: "relative", flex: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg aria-hidden data-layer width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ position: "absolute", inset: 0 }}>
        <circle cx="32" cy="32" r="30.5" stroke={col.goldLight} strokeWidth="1.4" />
        <circle cx="32" cy="32" r="25.5" stroke={col.goldLight} strokeWidth=".7" />
        {Array.from({ length: 40 }, (_, i) => {
          const a = (i / 40) * Math.PI * 2;
          return <circle key={i} cx={(32 + 28 * Math.cos(a)).toFixed(2)} cy={(32 + 28 * Math.sin(a)).toFixed(2)} r=".7" fill={col.goldLight} />;
        })}
        {!c.hasLogo && (
          <text x="32" y="39.5" textAnchor="middle" fontFamily={c.headingFont} fontStyle="italic" fontSize={letters.length > 1 ? 20 : 25} fill={col.onBand}>{letters}</text>
        )}
      </svg>
      {c.hasLogo && <div style={{ position: "relative", display: "flex" }}>{c.logo(54, col.band, { plate: true })}</div>}
    </div>
  );
}

export const emerald: PremiumDesign = {
  padX: 48,
  footerSkin: (tk) => {
    const col = emeraldColors(tk.accent, tk.paper);
    return { band: col.band, line: col.goldDeep, title: col.onBand, text: "#D9E4DF", link: "#FFFFFF", radius: 10 };
  },
  sheet: (tk) => tk.paper,
  table: ({ accent, paper, s }) => {
    const col = emeraldColors(accent, paper);
    const rule = `2px solid ${col.band}`;
    return {
      headRow: { background: "transparent", color: col.band, borderTop: rule, borderBottom: rule },
      head: () => ({ letterSpacing: "0.16em", paddingBlock: s(9) }),
      row: () => ({ borderBottom: `1px solid ${col.rule}` }),
      cell: (ci, n) => ({ paddingBlock: s(10), ...(ci === n - 1 ? { color: col.band, fontWeight: 800 } : ci === 0 ? { fontFamily: '"Invotick Serif", Georgia, serif' } : {}) }),
    };
  },
  render: (c) => {
    const col = emeraldColors(c.tk.accent, c.paper);
    const t = c.data.toggles;
    const name: string = t.sender ? c.data.business?.name ?? "" : "";
    const parts = name.split("&");
    const number: string = c.data.invoiceNumber;

    const head = (
      <div data-header>
        <div style={{ background: col.band, position: "relative", overflow: "hidden", minHeight: 206, paddingInline: c.padX, paddingTop: c.s(24), paddingBottom: c.s(40), display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <Art id="lace" w={W} h={237} a={col.goldLight} b={col.goldLight} gain={1} style={{ position: "absolute", left: 0, top: 0 }} />
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
            {crest(c, col)}
            {name && (
              <p style={{ fontFamily: c.headingFont, fontSize: namePx(name, 640, c.f(38), 0.55), fontWeight: 400, color: col.onBand, lineHeight: 1.22, marginTop: c.s(10), maxWidth: "100%", ...c.wrap }}>
                {parts.map((p, i) => (
                  <span key={i}>
                    {i > 0 && <em style={{ color: col.goldLight }}>&amp;</em>}
                    {p}
                  </span>
                ))}
              </p>
            )}
          </div>
          <div aria-hidden data-layer style={{ position: "absolute", left: c.padX, right: c.padX, bottom: 12, height: 5, borderTop: `2px solid ${col.goldLight}`, borderBottom: `1px solid ${col.goldLight}` }} />
        </div>
        <div style={{ display: "flex", justifyContent: "center", position: "relative", marginTop: -22 }}>
          <div style={{ minHeight: 44, maxWidth: W - c.padX * 2, paddingInline: c.s(30), paddingBlock: c.s(6), display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: c.s(15), background: c.paper, border: `2px solid ${col.goldDeep}`, boxShadow: `0 0 0 4px ${c.paper}, 0 0 0 5px ${col.goldDeep}` }}>
            {t.title && <span data-title style={{ fontFamily: c.headingFont, fontSize: fitPx(c.titleText, 300, c.f(17), 0.95), fontWeight: 700, letterSpacing: `${c.tracking(0.3)}em`, color: col.band, whiteSpace: "nowrap" }}>{c.titleText}</span>}
            {t.title && <span aria-hidden data-layer style={{ width: 7, height: 7, background: col.goldDeep, transform: "rotate(45deg)" }} />}
            <span data-docno style={{ fontFamily: c.headingFont, fontSize: fitPx(number, 320, c.f(14.5), 0.62), color: col.goldInk, whiteSpace: "nowrap" }}>{c.iso(number)}</span>
          </div>
        </div>
      </div>
    );

    const look = { labelColor: col.goldInk, color: col.band, width: 206, base: 15.5 } as const;
    const labelStyle = { letterSpacing: `${c.tracking(0.22)}em` };
    const [issued, ...more] = [...dates(c)];
    const columns = [
      party(c, "b", { ...look, labelStyle }),
      party(c, "c", { ...look, labelStyle }),
      <div key="d" style={{ minWidth: 0 }}>
        <p style={{ ...c.labelStyle(col.goldInk), ...labelStyle }}>{c.labels.invoiceDetails}</p>
        {issued && <p style={{ fontFamily: c.headingFont, fontSize: c.f(15.5), fontWeight: 700, color: col.band, marginTop: c.s(3), lineHeight: 1.25 }}>{c.iso(issued[1])}</p>}
        {more.map(([k, v]) => (
          <p key={k} style={{ fontSize: c.f(11.5), color: c.muted, lineHeight: 1.45, marginTop: c.s(2), ...c.wrap }}>{k}{c.sep}{c.iso(v)}</p>
        ))}
      </div>,
    ].filter(Boolean);
    const parties = (
      <div style={{ display: "grid", gridTemplateColumns: columns.map(() => "minmax(0,1fr)").join(" "), marginTop: c.s(30) }}>
        {columns.map((col1, i) => (
          <div key={i} style={{ minWidth: 0, paddingInline: c.s(18), borderInlineStart: i ? `1px solid ${col.gold}` : undefined, textAlign: i === 0 ? "start" : i === columns.length - 1 ? "end" : "center", ...(i === 0 ? { paddingInlineStart: 0 } : {}), ...(i === columns.length - 1 ? { paddingInlineEnd: 0 } : {}) }}>
            {col1}
          </div>
        ))}
      </div>
    );

    const totalsW = 290;
    const totals = totalsBox(c, totalsW, (r) =>
      r.kind === "hero"
        ? totalLine(c, r, { width: totalsW, pad: c.s(16), size: c.f(23), color: col.goldLight, labelSize: c.f(11.5), labelStyle: { letterSpacing: `${c.tracking(0.22)}em` }, valueStyle: { color: "#FFFFFF", fontFamily: c.headingFont }, style: { background: col.band, borderTop: `3px solid ${col.goldDeep}`, minHeight: c.s(48), alignItems: "center", marginTop: c.s(4) } })
        : totalLine(c, r, { width: totalsW, pad: c.s(16), size: c.f(15), color: c.ink, style: { borderBottom: `1px solid ${col.rule}` } }),
    );
    const card = payCard(c, {
      width: W - c.padX * 2 - totalsW - c.s(20), border: col.goldDeep, background: col.card, qrSize: 82, chrome: 32,
      boxStyle: { borderRadius: 0, borderWidth: 1, boxShadow: `inset 0 0 0 4px ${c.paper}, inset 0 0 0 5px ${col.goldDeep}`, padding: "15px 16px 15px 18px" },
      headingStyle: { fontSize: "calc(11px * var(--fit))", letterSpacing: `${c.tracking(0.22)}em`, textTransform: "uppercase", marginBottom: 2 },
    }, { headingColor: col.goldInk });

    const short = compact(c, { rule: col.goldDeep, title: col.band, name: col.band });
    return page(c, {
      head,
      short,
      children: (
        <>
          {body(c, { parties, summary: summary(c, card, totals) })}
          {foot(c, {
            thanks: thanks(c, { color: col.band, size: 46, style: { fontStyle: "italic", fontWeight: 400 } }),
            line: col.goldDeep,
            color: c.muted,
          })}
        </>
      ),
    });
  },
};
