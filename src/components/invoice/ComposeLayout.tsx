/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CSSProperties, ReactNode } from "react";
import { formatMoney } from "@/lib/format";
import { contrast, inkOn, isLight, mix, readableOn, rotate, tint } from "@/lib/invoice-templates/colors";
import type { ComposeSpec, HeaderKind } from "@/lib/invoice-templates/types";
import { SummaryLeftFitted } from "./SummaryLeftFitted";
import { PREMIUM_MIN_FIT } from "@/lib/invoice-templates/type-scale";
import { paymentQrOf } from "@/lib/payment-qr";
import { Art } from "./art";
import { FootBlock } from "./FootBlock";
import { GOLD, regalColors } from "@/lib/invoice-templates/regal";
import { LABELS } from "@/lib/invoice-labels";

/**
 * The composing engine of the advanced templates. One function turns a ComposeSpec (header x body x totals x
 * art x furniture) into a page, using the same pieces as every other layout (the items table, the totals rows,
 * the summary beside the totals, the compact page-2 header) so pagination, stamp placement, density and
 * right-to-left behave exactly as they do for the older engines.
 *
 * Colour: a template never names one. The user's accent colour comes in as `accent`; the zone (header block),
 * the second colour and the art colours are DERIVED from it, so any accent gives a finished palette.
 *
 * Text colour rule the audit checks: any text on a coloured shape is a DOM descendant of that shape, so its
 * background is the shape's, not the page's.
 */

const W = 794;

export const RAIL_W = 200;
export const SPINE_W = 72;

/** The design's second colour, derived from its one accent by the design's palette rule. */
export function secondColor(palette: ComposeSpec["palette"], accent: string): string {
  return palette === "analog" ? rotate(accent, 38) : palette === "complement" ? rotate(accent, 180, 0.8) :
    palette === "gold" ? "#C8A24A" : palette === "ink" ? "#1c1b1f" : mix(accent, "#ffffff", 0.32);
}

/** What each header already prints, so the body does not say it twice. */
export const HEADER_HAS: Record<HeaderKind, { contact: boolean; meta: boolean }> = {
  band: { contact: true, meta: false }, cut: { contact: true, meta: false }, card: { contact: true, meta: false },
  spine: { contact: true, meta: false }, crest: { contact: true, meta: false }, editorial: { contact: false, meta: true },
  halves: { contact: true, meta: true }, arch: { contact: true, meta: false }, ribbon: { contact: true, meta: true },
  strip: { contact: true, meta: false }, darkhero: { contact: true, meta: true }, orb: { contact: true, meta: false },
  folder: { contact: true, meta: false }, ticker: { contact: true, meta: true }, modular: { contact: true, meta: false },
  layered: { contact: false, meta: true }, index: { contact: true, meta: true }, echo: { contact: true, meta: false },
  seal: { contact: true, meta: false }, "split-rule": { contact: true, meta: false },
  regal: { contact: false, meta: false },
  // The Premium designs of premium/ draw their whole page themselves; nothing here reads these.
  emerald: { contact: false, meta: true }, poster: { contact: true, meta: true }, navyrail: { contact: true, meta: true },
  terracotta: { contact: false, meta: true }, blueprint: { contact: true, meta: true }, tearoff: { contact: false, meta: true },
  frontpage: { contact: true, meta: true }, auroraglow: { contact: true, meta: true },
};

export function composeTotalsWidth(kind: string): number {
  return kind === "giant" ? 300 : kind === "stub" || kind === "tab" ? 320 : kind === "donut" || kind === "goldpill" ? 340 : 330;
}

export function renderCompose(c: any): ReactNode {
  const cs: ComposeSpec = c.cs;
  const { tk, data, f, s, ink, paper, muted, line, labels, rtl, dir, padX, contentW, hasLogo, logo, isEstimate, titleText } = c;
  const has = HEADER_HAS[cs.header];
  const inset = cs.header === "spine" ? SPINE_W : 0;
  const padS = padX + inset; // padding at the start edge
  const b = data.business;
  const money = c.money as (n: number) => string;
  /** A width inside a box that is itself scaled by the density (`s()`): scaled the same way. */
  const ds = (n: number) => Math.round(n * c.D.space);

  // ── The palette, derived from the one accent ──
  // A colour that carries text on it (a band, a pill, a total) must clear 4.6:1 with white or with the ink;
  // mid-tones (sky blue, orange) clear neither, so they are deepened a step at a time until one does.
  const solidSafe = (col: string): string => {
    let x = col;
    for (let i = 0; i < 14; i++) {
      if (Math.max(contrast("#ffffff", x), contrast(ink, x)) >= 4.6) return x;
      x = mix(x, "#000000", 0.07);
    }
    return x;
  };
  const accent: string = solidSafe(c.accent);
  const raw: string = accent;
  const acc2: string = secondColor(cs.palette, accent);
  const deepZone = mix(raw, "#06080f", 0.8);
  const zone = cs.zone === "accent" ? accent : cs.zone === "deep" ? deepZone : cs.zone === "soft" ? tint(accent, 0.1, paper) : paper;
  const zoneInk = inkOn(zone, ink);
  const zoneDark = zoneInk === "#ffffff";
  const zoneMuted = zoneDark ? readableOn("#cfd5e0", zone, 4.6) : readableOn(muted, zone, 4.6);
  // The colour for emphasis ON the zone, and for emphasis on the paper.
  const hiBase = cs.palette === "gold" ? "#D9B65C" : zoneDark ? mix(rotate(raw, 0, 1.1, 1.5), "#ffffff", 0.45) : accent;
  const hi = readableOn(hiBase, zone, 4.6);
  const onPaper = c.accentText as string;
  const onZoneLight = cs.zone === "paper" || cs.zone === "soft";
  const artA = onZoneLight ? mix(zone, accent, 0.9) : zoneDark ? mix(zone, hiBase, 0.85) : mix(zone, "#ffffff", 0.8);
  const artB = onZoneLight ? mix(zone, acc2, 0.75) : zoneDark ? mix(zone, hiBase, 0.5) : mix(zone, "#000000", 0.45);
  const onPaperArtA = mix(paper, accent, 0.85), onPaperArtB = mix(paper, acc2, 0.6);
  const faint = mix(paper, accent, 0.07);
  const rtlArt = { rtl };

  // Absolutely-placed art, in logical coordinates so a right-to-left page mirrors it.
  const artBox = (id: any, w: number, h: number, pos: CSSProperties, fade: any, colors: [string, string] = [artA, artB], seed = 3) => (
    <div data-layer aria-hidden style={{ position: "absolute", ...pos, width: w, height: h, overflow: "hidden", pointerEvents: "none" }}>
      <Art id={id} w={w} h={h} a={colors[0]} b={colors[1]} fade={fade} seed={seed} {...rtlArt} />
    </div>
  );

  const zoneLogo = (size: number) => (hasLogo ? logo(size, zone) : null);
  const initial = (b?.name ?? "").trim().charAt(0).toUpperCase();

  /** The business: name + (optionally) address lines, on `bg`. */
  const biz = (o: { color: string; sub: string; size?: number; contact?: boolean; align?: "start" | "center" | "end"; inline?: boolean }) => (
    <div data-party="b" style={{ minWidth: 0, textAlign: o.align ?? "start" }}>
      {data.toggles.sender && (
        <>
          <p style={{ fontSize: f(o.size ?? 19), fontWeight: 800, color: o.color, fontFamily: c.headingFont, lineHeight: 1.22, ...c.wrap }}>{b?.name ?? "—"}</p>
          {o.contact !== false && <div style={{ marginTop: s(4) }}>{c.contactLines("b", o.sub, 11.5, !!o.inline)}</div>}
        </>
      )}
    </div>
  );
  const dueText = isEstimate ? money(data.total) : c.dueText;
  const dueLabel = isEstimate ? c.totalLabel : c.dueLabelText;
  const metaCells = c.metaRows as [string, string][];

  // ── Headers ──
  const H = (kids: ReactNode, style: CSSProperties = {}) => (
    <div data-header style={{ position: "relative", ...style }}>{kids}</div>
  );
  let header: ReactNode = null;
  const zh = s(190);

  const regal = cs.header === "regal" ? regalColors(accent, paper) : null;

  switch (cs.header) {
    case "regal": {
      const r = regal!;
      const words = String(b?.name ?? "").trim().split(/\s+/).filter(Boolean);
      const initials = words.slice(0, 2).map((w) => [...w][0] ?? "").join("").toUpperCase();
      const badge = s(100);
      header = H(
        <>
          {artBox(cs.art, W, s(214), { top: 0, insetInlineStart: 0 }, "none", [GOLD.light, "#ffffff"])}
          <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: s(20), paddingInline: padX, paddingTop: s(28), paddingBottom: s(58), minHeight: s(212), boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(18), minWidth: 0 }}>
              {data.toggles.logo !== false && (hasLogo || initials) && (
                <div data-badge style={{ width: badge, height: badge, flex: "none", boxSizing: "border-box", borderRadius: "50%", border: "3px solid #FFF3C9", background: GOLD.badge, boxShadow: "0 5px 20px rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {hasLogo ? (
                    <div style={{ width: s(82), height: s(82), borderRadius: "50%", background: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                      {logo(s(72), "#ffffff")}
                    </div>
                  ) : (
                    <span style={{ fontFamily: c.headingFont, fontSize: f(32), fontWeight: 900, color: r.onGold }}>{initials}</span>
                  )}
                </div>
              )}
              {data.toggles.sender && <p style={{ fontSize: f(25), fontWeight: 900, color: "#ffffff", fontFamily: c.headingFont, lineHeight: 1.22, ...c.wrap }}>{b?.name ?? "—"}</p>}
            </div>
            <div style={{ textAlign: "end", flex: "none", maxWidth: "52%" }}>
              {data.toggles.title && c.title(GOLD.light, contentW * 0.5, "end")}
              <p data-docno style={{ marginTop: s(6), fontSize: c.fit(data.invoiceNumber, 260, f(15)), fontWeight: 700, letterSpacing: `${c.tracking(0.04)}em`, color: r.lavender, whiteSpace: "nowrap" }}>{c.iso(data.invoiceNumber)}</p>
            </div>
          </div>
          {/* The gold wave: the paper rises into the header, edged in gold. The colour stops short of the header's
              own edge (backgroundSize below), or a fractional scale leaves a hairline of it under the wave. */}
          <svg data-layer aria-hidden width="100%" height={s(52)} viewBox="0 0 300 20" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: -1, display: "block", transform: rtl ? "scaleX(-1)" : undefined }}>
            <path d="M0 14C60 2 120 2 170 10s90 9 130-6v16H0z" fill={paper} />
            <path d="M0 14C60 2 120 2 170 10s90 9 130-6" fill="none" stroke={GOLD.mid} strokeWidth="6" vectorEffect="non-scaling-stroke" />
          </svg>
        </>,
        { background: `radial-gradient(${s(250)}px ${s(190)}px at ${rtl ? "12%" : "88%"} 0, ${r.glow}aa, transparent), ${r.head}`, backgroundSize: "100% calc(100% - 3px)", backgroundRepeat: "no-repeat", overflow: "hidden" },
      );
      break;
    }

    case "band":
      header = H(
        <>
          {artBox(cs.art, 560, zh, { top: 0, insetInlineEnd: 0 }, "start")}
          <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: s(20) }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(14), minWidth: 0 }}>
              {zoneLogo(Math.round(tk.logoSize * 0.9 * c.D.font))}
              {biz({ color: zoneInk, sub: zoneMuted })}
            </div>
            <div style={{ textAlign: "end", flex: "none", maxWidth: "50%" }}>
              {data.toggles.title && c.title(zoneInk, contentW * 0.46, "end")}
              {c.numberLine(zoneMuted)}
            </div>
          </div>
        </>,
        { background: zone, paddingInline: padX, paddingBlock: s(30), overflow: "hidden" },
      );
      break;

    case "cut": {
      const clip = rtl ? "polygon(0 0, 100% 0, 100% 100%, 22% 100%)" : "polygon(0 0, 100% 0, 78% 100%, 0 100%)";
      header = H(
        <>
          <div style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: 0, width: "66%", background: zone, clipPath: clip }}>
            {artBox(cs.art, 520, s(220), { top: 0, insetInlineStart: 0 }, "end")}
            <div style={{ position: "relative", paddingInlineStart: padX, paddingTop: s(28), maxWidth: 360 }}>
              {data.toggles.title && c.title(zoneInk, 330, "start", tk.titleSize * 1.05)}
              <p data-docno style={{ marginTop: s(8), fontSize: c.fit(`${labels.invoiceNo}: ${data.invoiceNumber}`, 300, f(12.5)), fontWeight: 700, color: zoneMuted, whiteSpace: "nowrap" }}>{c.iso(`${labels.invoiceNo}${c.sep}${data.invoiceNumber}`)}</p>
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", justifyContent: "flex-end", paddingInline: padX, paddingTop: s(24), minHeight: s(168) }}>
            <div style={{ width: "34%", minWidth: 0, textAlign: "end", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: s(8) }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.66 * c.D.font), paper)}
              {biz({ color: ink, sub: muted, size: 16, align: "end" })}
            </div>
          </div>
        </>,
      );
      break;
    }

    case "card":
      header = H(
        <>
          <div style={{ background: zone, height: s(112), position: "relative", overflow: "hidden" }}>
            {artBox(cs.art, W, s(112), { top: 0, insetInlineStart: 0 }, "none")}
          </div>
          <div style={{ position: "relative", marginTop: -s(50), marginInline: padX, background: paper, border: `1px solid ${line}`, borderRadius: 12, boxShadow: "0 6px 22px rgba(0,0,0,.14)", paddingInline: s(22), paddingBlock: s(14), display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(20) }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(14), minWidth: 0 }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.9 * c.D.font), paper)}
              {biz({ color: ink, sub: muted })}
            </div>
            <div style={{ textAlign: "end", flex: "none", maxWidth: "46%" }}>
              {data.toggles.title && c.title(onPaper, contentW * 0.4, "end", tk.titleSize * 0.9)}
              {c.numberLine(muted)}
            </div>
          </div>
        </>,
        { paddingTop: 0 },
      );
      break;

    case "spine":
      header = H(
        <div style={{ paddingInlineStart: padS, paddingInlineEnd: padX, paddingTop: s(34), display: "flex", justifyContent: "space-between", gap: s(20), alignItems: "flex-start" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: s(14), minWidth: 0 }}>
            {hasLogo && logo(Math.round(tk.logoSize * 0.9 * c.D.font), paper)}
            {biz({ color: ink, sub: muted })}
          </div>
          <div style={{ textAlign: "end", flex: "none", maxWidth: "40%" }}>{c.numberLine(onPaper, 13)}</div>
        </div>,
      );
      break;

    case "crest":
      header = H(
        <>
          {artBox(cs.art, 380, s(64), { top: 0, insetInlineStart: (W - 380) / 2 }, "none", [onPaperArtA, onPaperArtB])}
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: s(10), paddingInline: padX }}>
            <div style={{ width: s(54), height: s(54), borderRadius: "50%", background: paper, border: `2px solid ${accent}`, boxShadow: `0 0 0 6px ${paper}, 0 0 0 7px ${acc2}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {hasLogo ? logo(Math.round(34 * c.D.font), paper) : <span style={{ fontFamily: c.headingFont, fontSize: f(24), fontWeight: 700, color: onPaper }}>{initial}</span>}
            </div>
            <div style={{ marginTop: s(6), textAlign: "center" }}>{biz({ color: ink, sub: muted, size: 18, align: "center", inline: true })}</div>
            <div style={{ marginTop: s(4), display: "flex", alignItems: "center", gap: s(14), width: "100%" }}>
              <div aria-hidden data-layer style={{ flex: 1, borderTop: `1px solid ${accent}` }} />
              {data.toggles.title && c.title(onPaper, 300, "center", tk.titleSize * 0.66)}
              <div aria-hidden data-layer style={{ flex: 1, borderTop: `1px solid ${accent}` }} />
            </div>
            {c.numberLine(muted, 12)}
          </div>
        </>,
      );
      break;

    case "editorial": {
      const micro: CSSProperties = { fontSize: f(10.5), letterSpacing: `${c.tracking(0.16)}em`, textTransform: "uppercase", fontWeight: 700, color: muted };
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(22) }}>
          <div style={{ borderTop: `4px double ${ink}`, paddingTop: s(8), display: "flex", justifyContent: "space-between", gap: s(12) }}>
            <span style={micro}>{c.iso(`N° ${data.invoiceNumber}`)}</span>
            <span style={micro}>{c.iso(metaCells[1]?.[1] ?? "")}</span>
            <span style={micro}>{metaCells[2] ? c.iso(`${metaCells[2][0]} ${metaCells[2][1]}`) : ""}</span>
          </div>
          <div style={{ position: "relative", marginTop: s(10), display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: s(20) }}>
            {data.toggles.title && c.title(ink, contentW * 0.62, "start", tk.titleSize * 1.45)}
            <div style={{ display: "flex", alignItems: "center", gap: s(12), minWidth: 0, flex: "none", maxWidth: "36%" }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.8 * c.D.font), paper)}
              <p style={{ fontSize: f(14), fontWeight: 800, color: ink, fontFamily: c.headingFont, ...c.wrap }}>{b?.name}</p>
            </div>
          </div>
          <div style={{ position: "relative", marginTop: s(8), height: s(40), borderTop: `1px solid ${ink}`, borderBottom: `1px solid ${line}`, overflow: "hidden" }}>
            {artBox(cs.art, contentW, s(40), { top: 0, insetInlineStart: 0 }, "start", [onPaperArtA, onPaperArtB])}
          </div>
        </div>,
      );
      break;
    }

    case "halves":
      header = H(
        <div style={{ display: "flex", alignItems: "stretch" }}>
          <div style={{ width: "52%", background: zone, position: "relative", overflow: "hidden", paddingInlineStart: padX, paddingInlineEnd: s(24), paddingBlock: s(20) }}>
            {artBox(cs.art, 420, s(260), { bottom: 0, insetInlineEnd: 0 }, "start")}
            <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: s(8) }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.72 * c.D.font), zone)}
              {biz({ color: zoneInk, sub: zoneMuted })}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, paddingInlineStart: s(26), paddingInlineEnd: padX, paddingTop: s(22), display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            {data.toggles.title && c.title(onPaper, contentW * 0.4, "end")}
            <div style={{ marginTop: s(14) }}>{c.meta({ align: "end" })}</div>
          </div>
        </div>,
      );
      break;

    case "arch":
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(22), display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(22) }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            {data.toggles.title && c.title(onPaper, contentW * 0.5, "start", tk.titleSize * 1.1)}
            {c.numberLine(muted, 13)}
            <div style={{ marginTop: s(14) }}>{biz({ color: ink, sub: muted, size: 17 })}</div>
          </div>
          <div style={{ width: s(140), height: s(168), flex: "none", background: zone, borderRadius: `${s(70)}px ${s(70)}px 0 0`, overflow: "hidden", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {artBox(cs.art, s(140), s(168), { top: 0, insetInlineStart: 0 }, "none")}
            <div style={{ position: "relative" }}>
              {hasLogo ? logo(Math.round(70 * c.D.font), zone, { plate: true }) : <span style={{ fontFamily: c.headingFont, fontSize: f(54), fontWeight: 700, color: zoneInk }}>{initial}</span>}
            </div>
          </div>
        </div>,
      );
      break;

    case "ribbon":
      header = H(
        <div style={{ paddingInline: padX, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(24) }}>
          <div style={{ width: 236, flex: "none", background: zone, color: zoneInk, position: "relative", overflow: "hidden", clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 91%, 0 100%)", paddingInline: s(14), paddingTop: s(24), paddingBottom: s(46) }}>
            {artBox(cs.art, 236, s(240), { top: 0, insetInlineStart: 0 }, "bottom")}
            <div style={{ position: "relative" }}>
              {data.toggles.title && c.title(zoneInk, 190, "start", tk.titleSize * 0.6)}
              <div style={{ marginTop: s(10) }}>{c.meta({ color: zoneInk, labelColor: zoneMuted, width: 168 })}</div>
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, paddingTop: s(30), display: "flex", flexDirection: "column", alignItems: "flex-end", gap: s(10) }}>
            {hasLogo && logo(Math.round(tk.logoSize * 0.9 * c.D.font), paper)}
            {biz({ color: ink, sub: muted, size: 20, align: "end" })}
          </div>
        </div>,
      );
      break;

    case "strip":
      header = H(
        <>
          <div style={{ height: s(26), background: zone, position: "relative", overflow: "hidden" }}>{artBox(cs.art, W, s(26), { top: 0, insetInlineStart: 0 }, "none")}</div>
          <div style={{ paddingInline: padX, paddingTop: s(26), display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(20) }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(14), minWidth: 0 }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.9 * c.D.font), paper)}
              {biz({ color: ink, sub: muted })}
            </div>
            <div style={{ textAlign: "end", flex: "none", maxWidth: "46%" }}>
              {data.toggles.title && c.title(onPaper, contentW * 0.42, "end")}
              {c.numberLine(muted)}
            </div>
          </div>
        </>,
      );
      break;

    case "darkhero":
      header = H(
        <>
          {artBox(cs.art, 460, s(300), { top: 0, insetInlineEnd: 0 }, "start")}
          <div style={{ position: "relative", paddingInline: padX, paddingTop: s(16), paddingBottom: s(12) }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(14) }}>
              {zoneLogo(Math.round(tk.logoSize * 0.7 * c.D.font))}
              {biz({ color: zoneInk, sub: zoneMuted, size: 16 })}
            </div>
            <div style={{ marginTop: s(8) }}>{data.toggles.title && c.title(hi, contentW * 0.7, "start", tk.titleSize * 1.05)}</div>
            <div style={{ marginTop: s(8), display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr", columnGap: s(18), borderTop: `1px solid ${mix(zone, zoneInk, 0.3)}`, paddingTop: s(8) }}>
              {[[dueLabel, dueText, true], [metaCells[2]?.[0] ?? labels.issueDate, metaCells[2]?.[1] ?? metaCells[1][1], false], [labels.invoiceNo, data.invoiceNumber, false]].map(([k, v, big], i) => (
                <div key={i} style={{ minWidth: 0 }}>
                  <p style={c.labelStyle(zoneMuted)}>{k as string}</p>
                  <p data-money={big ? "" : undefined} style={{ marginTop: s(3), fontSize: c.fit(v as string, big ? 230 : 150, f(big ? 25 : 14)), fontWeight: 800, color: big ? hi : zoneInk, whiteSpace: "nowrap", fontFamily: c.numberFont, fontVariantNumeric: "tabular-nums" }}>{c.iso(v as string)}</p>
                </div>
              ))}
            </div>
          </div>
        </>,
        { background: zone, overflow: "hidden" },
      );
      break;

    case "orb":
      header = H(
        <>
          <div style={{ position: "absolute", top: -s(118), insetInlineEnd: -s(64), width: 300, height: 300, borderRadius: "50%", background: zone, overflow: "hidden" }}>
            {artBox(cs.art, 300, 300, { top: 0, insetInlineStart: 0 }, "none")}
            <div style={{ position: "absolute", top: s(150), insetInlineStart: s(40), width: 158, display: "flex", flexDirection: "column", gap: s(6) }}>
              {data.toggles.title && c.title(zoneInk, 156, "start", tk.titleSize * 0.7)}
              <p data-docno style={{ fontSize: c.fit(data.invoiceNumber, 154, f(12.5)), fontWeight: 700, color: zoneInk, whiteSpace: "nowrap" }}>{c.iso(data.invoiceNumber)}</p>
            </div>
          </div>
          <div style={{ position: "relative", paddingInline: padX, paddingTop: s(28), minHeight: s(176), display: "flex", flexDirection: "column", gap: s(8), maxWidth: "62%" }}>
            {hasLogo && logo(Math.round(tk.logoSize * 0.8 * c.D.font), paper)}
            {biz({ color: ink, sub: muted, size: 20 })}
          </div>
        </>,
      );
      break;

    case "folder":
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(26) }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: s(20) }}>
            <div style={{ position: "relative", overflow: "hidden", background: zone, color: zoneInk, borderRadius: "14px 14px 0 0", paddingInline: s(22), paddingTop: s(14), paddingBottom: s(10), minWidth: s(230) }}>
              {artBox(cs.art, s(230), s(70), { top: 0, insetInlineStart: 0 }, "start")}
              <div style={{ position: "relative" }}>
                {data.toggles.title && c.title(zoneInk, 210, "start", tk.titleSize * 0.62)}
                <p data-docno style={{ marginTop: 2, fontSize: c.fit(data.invoiceNumber, 200, f(11.5)), color: zoneMuted, fontWeight: 700, whiteSpace: "nowrap" }}>{c.iso(data.invoiceNumber)}</p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: s(12), paddingBottom: s(8), minWidth: 0, textAlign: "end" }}>
              {biz({ color: ink, sub: muted, size: 17, align: "end" })}
              {hasLogo && logo(Math.round(tk.logoSize * 0.8 * c.D.font), paper)}
            </div>
          </div>
          <div aria-hidden data-layer style={{ height: 5, background: zone }} />
        </div>,
      );
      break;

    case "ticker": {
      const tick: CSSProperties = { fontFamily: c.FONTS.mono, fontSize: f(10), letterSpacing: `${c.tracking(0.03)}em`, color: zoneInk, fontWeight: 700, whiteSpace: "nowrap" };
      header = H(
        <>
          <div style={{ background: zone, paddingInline: padX, paddingBlock: s(9), display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: s(10), rowGap: s(4) }}>
            <span style={{ ...tick, color: hi }}>{titleText.toUpperCase()}</span>
            {metaCells.map(([k, v]: [string, string]) => (
              <span key={k} style={tick}><span style={{ color: zoneMuted, fontWeight: 400 }}>{k}{c.sep}</span>{c.iso(v)}</span>
            ))}
          </div>
          <div style={{ position: "relative", paddingInline: padX, paddingTop: s(30), paddingBottom: s(6), overflow: "hidden" }}>
            {artBox(cs.art, 130, s(150), { top: s(10), insetInlineEnd: padX }, "start", [onPaperArtA, onPaperArtB])}
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: s(16), minWidth: 0, paddingInlineEnd: 146 }}>
              {hasLogo && logo(Math.round(tk.logoSize * 0.95 * c.D.font), paper)}
              {biz({ color: ink, sub: muted, size: 26 })}
            </div>
          </div>
        </>,
      );
      break;
    }

    case "modular":
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(14) }}>
          <div style={{ display: "flex", alignItems: "stretch", height: s(92) }}>
            <div style={{ width: s(150), flex: "none", border: `2px solid ${ink}`, display: "flex", alignItems: "center", justifyContent: "center", background: paper, overflow: "hidden" }}>
              {hasLogo ? logo(Math.round(46 * c.D.font), paper) : <span style={{ fontFamily: c.headingFont, fontSize: f(58), fontWeight: 800, color: onPaper }}>{initial}</span>}
            </div>
            <div style={{ flex: 1, minWidth: 0, background: zone, color: zoneInk, paddingInline: s(22), display: "flex", flexDirection: "column", justifyContent: "center" }}>
              {data.toggles.title && c.title(zoneInk, contentW * 0.5, "start", tk.titleSize * 1.1)}
              <p data-docno style={{ marginTop: s(6), fontSize: c.fit(data.invoiceNumber, 250, f(13)), color: zoneMuted, fontWeight: 700, whiteSpace: "nowrap" }}>{c.iso(`${labels.invoiceNo}${c.sep}${data.invoiceNumber}`)}</p>
            </div>
            <div style={{ width: s(170), flex: "none", background: mix(paper, acc2, 0.3), position: "relative", overflow: "hidden" }}>
              {artBox(cs.art, s(170), s(92), { top: 0, insetInlineStart: 0 }, "none", [accent, acc2])}
            </div>
          </div>
          <div style={{ marginTop: s(8) }}>{biz({ color: ink, sub: muted, size: 17, inline: true })}</div>
        </div>,
      );
      break;

    case "layered":
      header = H(
        <>
          <div style={{ background: zone, position: "relative", overflow: "hidden", paddingInline: padX, paddingBlock: s(24), display: "flex", alignItems: "center", justifyContent: "space-between", gap: s(18) }}>
            {artBox(cs.art, 520, s(130), { top: 0, insetInlineStart: 0 }, "end")}
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: s(12), minWidth: 0 }}>
              {zoneLogo(Math.round(tk.logoSize * 0.7 * c.D.font))}
              <p style={{ fontSize: f(19), fontWeight: 800, color: zoneInk, fontFamily: c.headingFont, ...c.wrap }}>{b?.name}</p>
            </div>
            <div style={{ position: "relative", flex: "none" }}>{data.toggles.title && c.title(zoneInk, contentW * 0.4, "end")}</div>
          </div>
          <div style={{ background: tint(accent, 0.1, paper), paddingInline: padX, paddingBlock: s(11), display: "flex", justifyContent: "space-between", gap: s(12) }}>
            {metaCells.map(([k, v]: [string, string]) => (
              <div key={k} style={{ minWidth: 0 }}>
                <p style={c.labelStyle(readableOn(muted, tint(accent, 0.1, paper), 4.6))}>{k}</p>
                <p style={{ fontSize: c.fit(v, 150, f(12.5)), fontWeight: 800, color: ink, whiteSpace: "nowrap" }}>{c.iso(v)}</p>
              </div>
            ))}
          </div>
        </>,
      );
      break;

    case "index":
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(22) }}>
          <div style={{ display: "flex", alignItems: "stretch", border: `1.5px solid ${ink}` }}>
            <div style={{ width: 190, flex: "none", background: zone, color: zoneInk, position: "relative", overflow: "hidden", padding: s(14), display: "flex", flexDirection: "column", justifyContent: "space-between", gap: s(18) }}>
              {artBox(cs.art, 190, s(160), { bottom: 0, insetInlineStart: 0 }, "top")}
              <div style={{ position: "relative" }}>{data.toggles.title && c.title(zoneInk, 150, "start", tk.titleSize * 0.7)}</div>
              <p data-docno style={{ position: "relative", fontSize: c.fit(data.invoiceNumber, 140, f(12)), fontWeight: 700, whiteSpace: "nowrap", color: zoneInk }}>{c.iso(data.invoiceNumber)}</p>
            </div>
            <div style={{ flex: 1, minWidth: 0, padding: s(16), borderInlineEnd: `1px solid ${ink}` }}>
              {hasLogo && <div style={{ marginBottom: s(8) }}>{logo(Math.round(tk.logoSize * 0.6 * c.D.font), paper)}</div>}
              {biz({ color: ink, sub: muted, size: 15 })}
            </div>
            <div style={{ width: s(190), flex: "none", padding: s(16) }}>
              <div style={{ display: "grid", rowGap: s(8) }}>
                {metaCells.slice(1).map(([k, v]: [string, string]) => (
                  <div key={k}><p style={c.labelStyle()}>{k}</p><p style={{ fontSize: c.fit(v, ds(150), f(12.5)), fontWeight: 800, color: ink, whiteSpace: "nowrap" }}>{c.iso(v)}</p></div>
                ))}
              </div>
            </div>
          </div>
        </div>,
      );
      break;

    case "echo":
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(16), paddingBottom: s(6), overflow: "hidden" }}>
          <div data-layer aria-hidden style={{ position: "absolute", top: s(58), insetInlineStart: padX - 4, fontFamily: c.headingFont, fontWeight: 900, fontSize: f(104), lineHeight: 0.9, letterSpacing: "-0.03em", color: faint, whiteSpace: "nowrap", textTransform: "uppercase", pointerEvents: "none" }}>{titleText}</div>
          {artBox(cs.art, 280, s(130), { top: s(14), insetInlineEnd: padX }, "start", [onPaperArtA, onPaperArtB])}
          <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(20) }}>
            <div style={{ minWidth: 0 }}>
              {data.toggles.title && c.title(onPaper, contentW * 0.6, "start", tk.titleSize * 1.1)}
              {c.numberLine(muted, 13)}
            </div>
            {hasLogo && logo(Math.round(tk.logoSize * 0.95 * c.D.font), paper)}
          </div>
          <div style={{ position: "relative", marginTop: s(20) }}>{biz({ color: ink, sub: muted, size: 17, inline: true })}</div>
        </div>,
      );
      break;

    case "seal":
      header = H(
        <div style={{ paddingInline: padX, paddingTop: s(24), display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: s(24) }}>
          <div style={{ display: "flex", flexDirection: "column", gap: s(8), minWidth: 0, flex: 1 }}>
            {hasLogo && logo(Math.round(tk.logoSize * 0.8 * c.D.font), paper)}
            {biz({ color: ink, sub: muted, size: 21 })}
          </div>
          <div style={{ flex: "none", textAlign: "center" }}>
            <div style={{ width: s(132), height: s(132), borderRadius: "50%", background: zone, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
              {artBox(cs.art, s(132), s(132), { top: 0, insetInlineStart: 0 }, "none")}
              <div style={{ position: "relative", width: s(112), textAlign: "center" }}>
                {data.toggles.title && c.title(zoneInk, 108, "center", 16)}
                <p style={{ marginTop: 2, fontSize: f(10.5), color: zoneMuted, fontWeight: 700, whiteSpace: "nowrap" }}>{c.iso(metaCells[1]?.[1] ?? "")}</p>
              </div>
            </div>
            <p data-docno style={{ marginTop: s(8), fontSize: c.fit(data.invoiceNumber, 200, f(12.5)), fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>{c.iso(`${labels.invoiceNo}${c.sep}${data.invoiceNumber}`)}</p>
          </div>
        </div>,
      );
      break;

    case "split-rule":
      header = H(
        <>
          <div style={{ height: s(12), background: zone, position: "relative", overflow: "hidden" }}>{artBox(cs.art, W, s(12), { top: 0, insetInlineStart: 0 }, "none")}</div>
          <div style={{ paddingInline: padX, paddingTop: s(28) }}>
            <div style={{ display: "flex", alignItems: "stretch", gap: s(20) }}>
              <div style={{ flex: 1.35, minWidth: 0, display: "flex", alignItems: "center", gap: s(12) }}>
                {hasLogo && logo(Math.round(tk.logoSize * 0.8 * c.D.font), paper)}
                <p style={{ fontSize: f(18), fontWeight: 800, color: ink, fontFamily: c.headingFont, lineHeight: 1.2, ...c.wrap }}>{b?.name}</p>
              </div>
              <div aria-hidden data-layer style={{ width: 3, background: accent }} />
              <div style={{ flex: 1, minWidth: 0 }}>{c.contactLines("b", muted, 11.5)}</div>
            </div>
            <div style={{ marginTop: s(20), borderTop: `1px solid ${ink}`, borderBottom: `1px solid ${ink}`, paddingBlock: s(10), display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(16) }}>
              {data.toggles.title && c.title(onPaper, contentW * 0.5, "start", tk.titleSize * 0.8)}
              <span data-docno style={{ fontSize: c.fit(data.invoiceNumber, 260, f(14)), fontWeight: 800, color: ink, whiteSpace: "nowrap" }}>{c.iso(`${labels.invoiceNo}${c.sep}${data.invoiceNumber}`)}</span>
            </div>
          </div>
        </>,
      );
      break;
  }

  // ── Parties under the header ──
  const showFrom = !has.contact && data.toggles.sender;
  const showMeta = !has.meta;
  const partyTo = c.party("c", { nameSize: cs.body === "billhero" ? 24 : 15 });
  const partyFrom = showFrom ? c.party("b") : null;
  const metaNode = showMeta ? c.meta({ heading: cs.body !== "centred" && cs.body !== "timeline" && cs.body !== "billhero", width: cs.body.startsWith("rail") ? RAIL_W - 36 : 230 }) : null;
  const cells: { key: string; node: ReactNode }[] = [
    ...(partyFrom ? [{ key: "from", node: partyFrom }] : []),
    ...(data.toggles.receiver ? [{ key: "to", node: partyTo }] : []),
    ...(metaNode ? [{ key: "meta", node: metaNode }] : []),
  ];
  const nCells = Math.max(cells.length, 1);
  const num = (i: number) => String(i + 1).padStart(2, "0");

  const rail = (pos: "start" | "end") => (
    <aside data-rail style={{ width: RAIL_W, flex: "none", background: tint(accent, 0.07, paper), borderInlineStart: pos === "start" ? `4px solid ${accent}` : undefined, borderInlineEnd: pos === "end" ? `4px solid ${accent}` : undefined, borderRadius: tk.radius, padding: s(16), display: "flex", flexDirection: "column", gap: s(18), alignSelf: "flex-start" }}>
      {cells.map((x) => <div key={x.key} style={{ minWidth: 0 }}>{x.node}</div>)}
    </aside>
  );

  let partiesNode: ReactNode = null;
  switch (cs.body) {
    case "three":
      partiesNode = (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${nCells}, minmax(0,1fr))`, columnGap: s(24), alignItems: "start" }}>
          {cells.map((x) => <div key={x.key} style={{ minWidth: 0 }}>{x.node}</div>)}
        </div>
      );
      break;
    case "form":
      partiesNode = (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${nCells}, minmax(0,1fr))`, border: `1.5px solid ${ink}` }}>
          {cells.map((x, i) => <div key={x.key} style={{ minWidth: 0, padding: s(14), borderInlineStart: i ? `1px solid ${ink}` : undefined, background: i === 0 ? tint(accent, 0.05, paper) : undefined }}>{x.node}</div>)}
        </div>
      );
      break;
    case "numbered":
      partiesNode = (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${nCells}, minmax(0,1fr))`, columnGap: s(26) }}>
          {cells.map((x, i) => (
            <div key={x.key} style={{ minWidth: 0, borderTop: `2px solid ${i === 0 ? accent : line}`, paddingTop: s(8) }}>
              <p aria-hidden data-layer style={{ fontFamily: c.headingFont, fontSize: f(34), fontWeight: 200, lineHeight: 1, color: mix(paper, accent, 0.4), marginBottom: s(6) }}>{num(i)}</p>
              {x.node}
            </div>
          ))}
        </div>
      );
      break;
    case "centred":
      partiesNode = (
        <div style={{ textAlign: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: s(2) }}>{cells.filter((x) => x.key !== "meta").map((x) => <div key={x.key} style={{ minWidth: 0, textAlign: "center" }}>{x.node}</div>)}</div>
          {showMeta && (
            <div style={{ marginTop: s(14), borderTop: `1px solid ${line}`, borderBottom: `1px solid ${line}`, paddingBlock: s(8), display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: s(22) }}>
              {metaCells.map(([k, v]: [string, string]) => <span key={k} style={{ fontSize: f(11.5), color: muted, whiteSpace: "nowrap" }}>{k}{c.sep}<b style={{ color: ink }}>{c.iso(v)}</b></span>)}
            </div>
          )}
        </div>
      );
      break;
    case "billhero":
      partiesNode = (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: s(22), alignItems: "flex-start" }}>
            <div style={{ minWidth: 0, flex: 1 }}>{partyTo}</div>
            {partyFrom && <div style={{ width: "34%", minWidth: 0 }}>{partyFrom}</div>}
          </div>
          {showMeta && (
            <div style={{ marginTop: s(14), display: "flex", flexWrap: "wrap", gap: s(8) }}>
              {metaCells.map(([k, v]: [string, string]) => <span key={k} style={{ background: tint(accent, 0.1, paper), color: readableOn(ink, tint(accent, 0.1, paper), 4.6), borderRadius: 999, paddingInline: s(14), paddingBlock: s(5), fontSize: f(11.5), whiteSpace: "nowrap" }}>{k}{c.sep}<b>{c.iso(v)}</b></span>)}
            </div>
          )}
        </div>
      );
      break;
    case "timeline": {
      const pts = metaCells.slice(1, 3);
      partiesNode = (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: s(22), alignItems: "flex-start" }}>
            <div style={{ minWidth: 0, flex: 1 }}>{partyTo}</div>
            {partyFrom && <div style={{ width: "36%", minWidth: 0 }}>{partyFrom}</div>}
          </div>
          {showMeta && (
            <div style={{ marginTop: s(18), position: "relative", display: "flex", justifyContent: "space-between", paddingTop: s(14) }}>
              <div aria-hidden data-layer style={{ position: "absolute", top: s(5), insetInline: 4, borderTop: `2px dotted ${accent}` }} />
              {[metaCells[0], ...pts].map(([k, v]: [string, string], i: number) => (
                <div key={k} style={{ position: "relative", minWidth: 0, textAlign: i === 0 ? "start" : i === pts.length ? "end" : "center" }}>
                  <span aria-hidden data-layer style={{ position: "absolute", top: -s(14), ...(i === 0 ? { insetInlineStart: 0 } : i === pts.length ? { insetInlineEnd: 0 } : { insetInlineStart: "50%" }), width: 11, height: 11, borderRadius: "50%", background: i === pts.length ? accent : paper, border: `2px solid ${accent}` }} />
                  <p style={c.labelStyle()}>{k}</p>
                  <p style={{ fontSize: c.fit(v, 170, f(13)), fontWeight: 800, color: ink, whiteSpace: "nowrap" }}>{c.iso(v)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      );
      break;
    }
    case "rule2":
      partiesNode = (
        <div style={{ display: "flex", alignItems: "stretch", borderTop: `1px solid ${ink}`, borderBottom: `1px solid ${ink}` }}>
          <div style={{ flex: 1, minWidth: 0, paddingBlock: s(14), paddingInlineEnd: s(20) }}>{partyTo}{partyFrom && metaNode && <div style={{ marginTop: s(14) }}>{partyFrom}</div>}</div>
          {metaNode && <><div aria-hidden data-layer style={{ width: 1, background: ink }} /><div style={{ width: "42%", paddingBlock: s(14), paddingInlineStart: s(20) }}>{metaNode}</div></>}
          {/* The header already printed the dates: the second column is the sender, not an empty half page. */}
          {!metaNode && partyFrom && <><div aria-hidden data-layer style={{ width: 1, background: ink }} /><div style={{ flex: 1, minWidth: 0, paddingBlock: s(14), paddingInlineStart: s(20) }}>{partyFrom}</div></>}
        </div>
      );
      break;
    case "cards":
      partiesNode = (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${nCells}, minmax(0,1fr))`, gap: s(12) }}>
          {cells.map((x, i) => <div key={x.key} style={{ minWidth: 0, background: tint(i === 1 ? acc2 : accent, 0.08, paper), borderRadius: tk.radius || 8, padding: s(14) }}>{x.node}</div>)}
        </div>
      );
      break;
    default:
      break;
  }

  // ── Totals ──
  const rows = c.rows as { key: string; label: string; value: string; kind: string }[];
  const tw = composeTotalsWidth(cs.totals);
  const lbl = (r: any, color: string, extra: CSSProperties = {}) => (
    <span data-total-label data-stamp-anchor={r.key === "subtotal" ? "" : undefined} style={{ fontSize: r.kind === "hero" ? f(12) : f(11), fontWeight: r.kind === "hero" || r.kind === "total" ? 800 : 700, letterSpacing: `${c.tracking(0.06)}em`, textTransform: c.upper(tk.labelCase === "upper"), color, whiteSpace: "nowrap", ...extra }}>{r.label}</span>
  );
  const val = (r: any, color: string, avail: number, base: number, extra: CSSProperties = {}) => (
    <span data-money style={{ fontSize: c.fit(r.value, avail, base), fontWeight: r.kind === "hero" || r.kind === "total" ? 800 : 600, color, fontFamily: c.numberFont, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", lineHeight: 1.2, ...extra }}>{c.iso(r.value)}</span>
  );
  const inner = (kind: string) => {
    switch (kind) {
      case "goldpill": {
        const r0 = regal ?? regalColors(accent, paper);
        return { wrap: {} as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), background: GOLD.pill, color: r0.onGold, borderRadius: 999, paddingInline: s(20), paddingBlock: s(11), display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), boxShadow: "0 4px 14px rgba(217,164,52,0.4)" }}>
            {lbl(r, r0.onGold, { fontSize: f(13.5), fontWeight: 900 })}{val(r, r0.onGold, tw - 40 - 130, f(19), { fontWeight: 900 })}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(4), paddingInline: s(20) }}>
            {lbl(r, r.kind === "total" ? ink : muted, r.kind === "total" ? { fontSize: f(14), fontWeight: 900 } : {})}{val(r, ink, tw - 40 - 100, r.kind === "total" ? f(15.5) : f(13), r.kind === "total" ? { fontWeight: 900 } : {})}
          </div>) };
      }
      case "ink": {
        const bg = deepZone, fg = inkOn(bg, ink), hl = readableOn(mix(raw, "#ffffff", 0.5), bg, 4.6);
        return { wrap: { background: bg, borderRadius: Math.max(tk.radius, 12), padding: s(16), color: fg } as CSSProperties,
          row: (r: any, i: number) => (
            <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: r.kind === "hero" ? s(10) : s(4), marginTop: r.kind === "hero" ? s(6) : 0, borderTop: r.kind === "hero" ? `1px solid ${mix(bg, fg, 0.3)}` : undefined, color: r.kind === "hero" ? hl : fg }}>
              {lbl(r, r.kind === "hero" ? hl : readableOn("#cfd5e0", bg, 4.6))}{val(r, r.kind === "hero" ? hl : fg, tw - 32 - 90, r.kind === "hero" ? f(21) : f(12.5))}
            </div>) };
      }
      case "pill":
        return { wrap: {} as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), background: accent, color: inkOn(accent, ink), borderRadius: 999, paddingInline: s(20), paddingBlock: s(10), display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10) }}>
            {lbl(r, inkOn(accent, ink))}{val(r, inkOn(accent, ink), tw - 40 - 100, f(18))}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(4), paddingInline: s(6) }}>
            {lbl(r, muted)}{val(r, ink, tw - 12 - 90, f(12.5))}
          </div>) };
      case "double":
        return { wrap: { borderTop: `2px solid ${ink}` } as CSSProperties, row: (r: any, i: number) => (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", alignItems: "baseline", gap: s(8), paddingBlock: r.kind === "hero" ? s(8) : s(4), borderBottom: r.kind === "hero" ? `4px double ${ink}` : undefined, marginTop: r.kind === "hero" ? s(4) : 0 }}>
            {lbl(r, r.kind === "hero" ? onPaper : ink)}
            <span aria-hidden data-layer style={{ flex: 1, borderBottom: `1px dotted ${tint(ink, 0.5, paper)}`, transform: "translateY(-3px)" }} />
            {val(r, r.kind === "hero" ? onPaper : ink, tw - 100, r.kind === "hero" ? f(19) : f(12.5))}
          </div>) };
      case "panel": {
        const bg = tint(accent, 0.08, paper);
        return { wrap: { background: bg, borderInlineStart: `5px solid ${accent}`, borderRadius: `0 ${tk.radius}px ${tk.radius}px 0`, padding: s(14) } as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), border: `2px solid ${accent}`, background: paper, borderRadius: tk.radius, paddingInline: s(12), paddingBlock: s(8) }}>
            <p data-total-label style={{ ...c.labelStyle(onPaper) }}>{r.label}</p>
            {val(r, onPaper, tw - 28 - 28, f(22), { display: "block", marginTop: 2 })}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(3) }}>
            {lbl(r, readableOn(muted, bg, 4.6))}{val(r, readableOn(ink, bg, 4.6), tw - 28 - 100, f(12.5))}
          </div>) };
      }
      case "giant":
        return { wrap: { textAlign: "end" } as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(12), paddingTop: s(10), borderTop: `3px solid ${accent}` }}>
            {lbl(r, onPaper, { display: "block" })}
            {val(r, ink, tw, f(34), { fontWeight: 300, display: "block", marginTop: 2 })}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(2) }}>
            {lbl(r, muted)}{val(r, ink, tw - 100, f(12))}
          </div>) };
      case "tab":
        return { wrap: { border: `1.5px solid ${ink}`, position: "relative", marginTop: s(14) } as CSSProperties, row: (r: any, i: number) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ borderTop: `1.5px solid ${ink}`, background: tint(accent, 0.09, paper), paddingInline: s(14), paddingBlock: s(10), textAlign: "end" }}>
            {lbl(r, onPaper, { display: "block", textAlign: "start" })}
            {val(r, onPaper, tw - 30, f(24), { display: "block" })}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingInline: s(14), paddingBlock: s(5), borderTop: i ? `1px solid ${line}` : undefined }}>
            {lbl(r, muted)}{val(r, ink, tw - 28 - 100, f(12.5))}
          </div>) };
      case "split":
        return { wrap: {} as CSSProperties, row: (r: any, i: number) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), display: "flex", alignItems: "stretch" }}>
            <span style={{ background: accent, color: inkOn(accent, ink), paddingInline: s(12), display: "flex", alignItems: "center" }}>{lbl(r, inkOn(accent, ink))}</span>
            <span style={{ flex: 1, background: tint(accent, 0.12, paper), paddingInline: s(12), paddingBlock: s(9), textAlign: "end", minWidth: 0 }}>{val(r, readableOn(ink, tint(accent, 0.12, paper), 4.6), tw - 150, f(19))}</span>
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(4), borderBottom: `1px solid ${line}` }}>
            {lbl(r, muted)}{val(r, ink, tw - 100, f(12.5))}
          </div>) };
      case "chips":
        return { wrap: {} as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), background: accent, color: inkOn(accent, ink), borderRadius: tk.radius + 8, paddingInline: s(14), paddingBlock: s(10), display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10) }}>
            {lbl(r, inkOn(accent, ink))}{val(r, inkOn(accent, ink), tw - 28 - 100, f(19))}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(10), paddingBlock: s(3) }}>
            <span data-total-label data-stamp-anchor={r.key === "subtotal" ? "" : undefined} style={{ background: tint(accent, 0.12, paper), color: readableOn(accent, tint(accent, 0.12, paper), 4.6), borderRadius: 999, paddingInline: s(10), paddingBlock: s(2), fontSize: f(10.5), fontWeight: 800, letterSpacing: `${c.tracking(0.06)}em`, textTransform: c.upper(tk.labelCase === "upper"), whiteSpace: "nowrap" }}>{r.label}</span>
            {val(r, ink, tw - 130, f(12.5))}
          </div>) };
      case "dash":
        return { wrap: { border: `1.5px dashed ${ink}`, padding: s(12), fontFamily: c.FONTS.mono } as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(6), paddingTop: s(8), borderTop: `1.5px dashed ${ink}`, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10) }}>
            {lbl(r, ink)}{val(r, ink, tw - 24 - 100, f(19))}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(2) }}>
            {lbl(r, ink)}{val(r, ink, tw - 24 - 100, f(12.5))}
          </div>) };
      case "donut": {
        // The ring sits INSIDE the balance row, before its label. (It used to hang above the box at a fixed offset and
        // landed on the last line of the table's amount column.)
        const paidShare = data.total ? Math.max(0, Math.min(1, (data.amountPaid ?? 0) / data.total)) : 0;
        const R = 24, C2 = 2 * Math.PI * R;
        const ring = (
          <svg data-layer aria-hidden width="38" height="38" viewBox="0 0 60 60" style={{ flex: "none" }}>
            <circle cx="30" cy="30" r={R} fill="none" stroke={tint(accent, 0.18, paper)} strokeWidth="8" />
            <circle cx="30" cy="30" r={R} fill="none" stroke={accent} strokeWidth="8" strokeDasharray={`${C2 * paidShare} ${C2}`} transform="rotate(-90 30 30)" />
          </svg>
        );
        return { wrap: {} as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), borderTop: `2px solid ${accent}`, paddingTop: s(8), display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(10) }}>
            <span style={{ display: "flex", alignItems: "center", gap: s(8) }}>{ring}{lbl(r, onPaper)}</span>{val(r, onPaper, tw - 100 - 70, f(21))}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(3) }}>
            {lbl(r, muted)}{val(r, ink, tw - 70 - 100, f(12.5))}
          </div>) };
      }
      case "stack":
        return { wrap: { textAlign: "center", borderTop: `1px solid ${ink}`, borderBottom: `1px solid ${ink}`, paddingBlock: s(6) } as CSSProperties, row: (r: any) => (
          <div key={r.key} data-total-row={r.key} style={{ paddingBlock: r.kind === "hero" ? s(6) : s(1), marginTop: r.kind === "hero" ? s(4) : 0, background: r.kind === "hero" ? tint(accent, 0.1, paper) : undefined }}>
            {lbl(r, r.kind === "hero" ? onPaper : muted, { display: "block", fontSize: f(10) })}
            {val(r, r.kind === "hero" ? onPaper : ink, tw - 20, r.kind === "hero" ? f(23) : f(13), { display: "block" })}
          </div>) };
      case "stub":
        return { wrap: { border: `1.5px dashed ${accent}`, background: tint(accent, 0.06, paper), borderRadius: 10, padding: s(14), position: "relative" } as CSSProperties, row: (r: any) => r.kind === "hero" ? (
          <div key={r.key} data-total-row={r.key} style={{ marginTop: s(8), borderTop: `2px dashed ${accent}`, paddingTop: s(10), display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10) }}>
            {lbl(r, onPaper)}{val(r, onPaper, tw - 28 - 100, f(21))}
          </div>) : (
          <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingBlock: s(3) }}>
            {lbl(r, readableOn(muted, tint(accent, 0.06, paper), 4.6))}{val(r, ink, tw - 28 - 100, f(12.5))}
          </div>) };
      default: { // ladder
        return { wrap: {} as CSSProperties, row: (r: any) => {
          const hero = r.kind === "hero", total = r.kind === "total";
          const bg = hero ? accent : total ? tint(accent, 0.16, paper) : r.kind === "paid" ? tint(accent, 0.3, paper) : tint(accent, 0.04, paper);
          const col = hero ? inkOn(accent, ink) : readableOn(total ? accent : ink, bg, 4.6);
          return (
            <div key={r.key} data-total-row={r.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: s(10), paddingInline: s(14), paddingBlock: hero ? s(10) : s(5), background: bg, color: col }}>
              {lbl(r, col)}{val(r, col, tw - 28 - 100, hero ? f(18) : f(12.5))}
            </div>);
        } };
      }
    }
  };
  const tkind = inner(cs.totals);
  const totalsNode = data.toggles.total ? (
    <div data-totals style={{ width: tw, flex: "none", position: "relative", fontFamily: c.font, ...tkind.wrap }}>
      {cs.totals === "stub" && [0, 1].map((i) => (
        <span key={i} aria-hidden data-layer style={{ position: "absolute", top: "50%", insetInlineStart: -8, ...(i ? { insetInlineStart: undefined, insetInlineEnd: -8 } : {}), width: 14, height: 14, marginTop: -7, borderRadius: "50%", background: paper, border: `1.5px dashed ${accent}` }} />
      ))}
      {rows.map((r, i) => tkind.row(r, i))}
    </div>
  ) : null;
  const t = data.toggles;
  // Beside a rail the main column is too narrow for the notes block AND the totals side by side, so for a rail body the
  // rail stands beside the table only, and this row (text left, totals right) runs the full width UNDER both. It used to
  // sit inside the narrow column with the text stacked above the totals: 300px taller, and a three-line invoice was
  // pushed to a second page for it.
  // Regalia's payment box: a framed card beside the totals, with a clear gap between the two.
  const payCard = regal ? { heading: labels.paymentMethod || LABELS.paymentMethod, width: contentW - tw - s(36), border: GOLD.cardLine, background: GOLD.cardFill, qrSize: 124 } : undefined;
  const summaryRow = (t.total || (t.payment && data.paymentInstructions) || (t.terms && data.terms) || paymentQrOf(data)) && !c.hideSummary && (
    <div data-block style={{ marginTop: s(regal ? 24 : 14), display: "flex", flexDirection: cs.flip ? "row-reverse" : "row", alignItems: "flex-start", justifyContent: "space-between", gap: s(regal ? 36 : 24) }}>
      <SummaryLeftFitted data={data} labels={labels} moved={c.movedText} onMoved={c.onMovedText} headingColor={regal ? regal.onGold : onPaper} textColor={ink} headingFont={c.headingFont} room={Math.round((regal ? 270 : 230) * c.D.space)} minFit={PREMIUM_MIN_FIT} card={payCard} />
      {totalsNode}
    </div>
  );

  // Regalia's foot of the summary page: the sign-off on one margin, the signature line on the other, level with each
  // other. The signature itself is the person's own mark, placed over the line by the paging frame. An estimate has
  // not been worked for yet, so its sign-off says nothing about having worked together.
  const foot = regal && !c.hideSummary && !c.continuation ? (
    <>
      {!c.footerThanks && <FootBlock side="start" inset={padX} bottom={22}>
        <div data-thankyou>
          <p style={{ fontFamily: c.headingFont, fontSize: f(30), fontWeight: 900, fontStyle: "italic", lineHeight: 1.2, color: onPaper }}>{labels.thankYou || LABELS.thankYou}</p>
          {!isEstimate && <p style={{ marginTop: 2, fontSize: f(12), fontWeight: 600, lineHeight: 1.3, color: muted }}>{labels.thankYouNote || LABELS.thankYouNote}</p>}
        </div>
      </FootBlock>}
      {c.signLine && (
        <FootBlock side="end" inset={padX} bottom={22} width={260}>
          <div data-sign-line style={{ borderTop: `1.5px solid ${GOLD.deep}` }} />
          <p style={{ paddingTop: 5, textAlign: "end", fontSize: f(11.5), lineHeight: 1.25, color: muted }}>{labels.authorizedSignature}</p>
        </FootBlock>
      )}
    </>
  ) : null;

  // ── Furniture (behind everything) ──
  const furn = (continued: boolean): ReactNode => {
    const layers: ReactNode[] = [];
    const L = (k: string, el: ReactNode) => <div key={k} data-layer aria-hidden style={{ position: "absolute", pointerEvents: "none", ...(el as any)?.props?.style }} />;
    void L;
    if (cs.header === "spine") {
      layers.push(
        <div key="spine" data-layer={continued ? "" : undefined} style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: 0, width: SPINE_W, background: zone, overflow: "hidden", color: zoneInk }}>
          {artBox(cs.art, SPINE_W, 1123, { top: 0, insetInlineStart: 0 }, "none")}
          {!continued && data.toggles.title && (
            <div style={{ position: "absolute", top: s(34), insetInlineStart: 0, width: SPINE_W, display: "flex", justifyContent: "center" }}>
              <p data-title style={{ writingMode: "vertical-rl", transform: rtl ? undefined : "rotate(180deg)", fontFamily: c.headingFont, fontSize: c.fit(titleText, 420, f(20)), fontWeight: tk.titleWeight, letterSpacing: `${c.tracking(0.14)}em`, textTransform: c.upper(tk.titleCase === "upper"), color: zoneInk, whiteSpace: "nowrap", lineHeight: 1.6 }}>{titleText}</p>
            </div>
          )}
        </div>,
      );
    }
    const F = cs.furniture;
    const edge = (style: CSSProperties, k: string) => <div key={k} data-layer aria-hidden style={{ position: "absolute", pointerEvents: "none", ...style }} />;
    if (F === "brackets") {
      for (const [k, st] of [["tl", { top: 16, insetInlineStart: 16 + inset, borderTop: `2px solid ${accent}`, borderInlineStart: `2px solid ${accent}` }], ["tr", { top: 16, insetInlineEnd: 16, borderTop: `2px solid ${accent}`, borderInlineEnd: `2px solid ${accent}` }], ["bl", { bottom: 16, insetInlineStart: 16 + inset, borderBottom: `2px solid ${accent}`, borderInlineStart: `2px solid ${accent}` }], ["br", { bottom: 16, insetInlineEnd: 16, borderBottom: `2px solid ${accent}`, borderInlineEnd: `2px solid ${accent}` }]] as [string, CSSProperties][])
        layers.push(edge({ width: 30, height: 30, ...st }, k));
    } else if (F === "frame") {
      layers.push(edge({ inset: 14, insetInlineStart: 14 + inset, border: `1px solid ${accent}` }, "f1"), edge({ inset: 19, insetInlineStart: 19 + inset, border: `1px solid ${tint(accent, 0.4, paper)}` }, "f2"));
    } else if (F === "ruler") {
      const ticks = Array.from({ length: 56 }, (_, i) => i);
      layers.push(
        <div key="ruler" data-layer aria-hidden style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: inset + 8, width: 12, pointerEvents: "none", overflow: "hidden" }}>
          {ticks.map((i) => <div key={i} style={{ position: "absolute", top: 40 + i * 19, insetInlineStart: 0, width: i % 5 === 0 ? 12 : 6, height: 1, background: tint(accent, i % 5 === 0 ? 0.8 : 0.45, paper) }} />)}
        </div>,
      );
    } else if (F === "footerband") {
      layers.push(edge({ bottom: 0, insetInline: 0, height: 9, background: zone === paper ? accent : zone }, "fb"), edge({ bottom: 9, insetInline: 0, height: 2, background: acc2 }, "fb2"));
    } else if (F === "sidetab") {
      for (let i = 0; i < 3; i++) layers.push(edge({ top: 330 + i * 46, insetInlineEnd: 0, width: 14 - i * 3, height: 34, background: i === 1 ? acc2 : accent, borderRadius: "6px 0 0 6px" }, `t${i}`));
    } else if (F === "watermark") {
      layers.push(
        <div key="wm" data-layer aria-hidden style={{ position: "absolute", insetInlineEnd: 0, bottom: 0, width: 520, height: 420, overflow: "hidden", pointerEvents: "none" }}>
          <Art id={cs.art} w={520} h={420} a={mix(paper, accent, 0.1)} b={mix(paper, acc2, 0.08)} fade="end" seed={9} {...rtlArt} />
        </div>,
      );
    } else if (F === "corners") {
      layers.push(edge({ bottom: 0, insetInlineEnd: 0, width: 150, height: 150, background: tint(accent, 0.12, paper), borderStartStartRadius: 150 }, "c1"), edge({ bottom: 0, insetInlineEnd: 0, width: 92, height: 92, background: tint(acc2, 0.22, paper), borderStartStartRadius: 92 }, "c2"));
    } else if (F === "topline") {
      layers.push(edge({ top: 0, insetInline: 0, height: 5, background: accent }, "tl"), edge({ bottom: 22, insetInline: padS, height: 1, background: line }, "bl"));
    } else if (F === "gutter") {
      layers.push(edge({ top: 0, bottom: 0, insetInlineStart: padS - 14, width: 1, background: tint(accent, 0.3, paper) }, "g"));
      const diamonds = [];
      for (let i = 0; i < 6; i++) diamonds.push(edge({ top: 120 + i * 170, insetInlineStart: padS - 18, width: 9, height: 9, background: i % 2 ? acc2 : accent, transform: "rotate(45deg)" }, `d${i}`));
      // With the person's own header strip the page body is shorter, and a diamond past its end would be measured as the page
      // overflowing: they are drawn inside a box that ends where the body does (only then, so an untouched design is as it was).
      if (c.paperless) layers.push(<div key="dm" data-layer aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>{diamonds}</div>);
      else layers.push(...diamonds);
    }
    return layers;
  };

  const rootStyle: CSSProperties = c.rootStyle;
  const rootAttrs = c.rootAttrs;
  const bodyPad: CSSProperties = { paddingInlineStart: padS, paddingInlineEnd: padX, display: "flex", flexDirection: "column", position: "relative" };

  // Continued pages and the moved-text pages: the compact header, then the table or the text.
  if (c.continued || c.continuation) {
    return (
      <div {...rootAttrs} style={rootStyle}>
        {furn(true)}
        <div data-continued style={{ paddingInlineStart: padS, paddingInlineEnd: padX, paddingTop: s(26) }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: s(16), paddingBottom: s(8), borderBottom: `2px solid ${accent}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: s(10), minWidth: 0 }}>
              {hasLogo && logo(Math.round(28 * c.D.font), paper)}
              <p style={{ fontSize: f(14), fontWeight: 800, color: ink, fontFamily: c.headingFont, ...c.wrap }}>{b?.name ?? ""}</p>
            </div>
            <div style={{ textAlign: "end", flex: "none" }}>
              <p style={{ ...c.labelStyle(onPaper), fontSize: f(11) }}>{titleText}</p>
              <p data-docno style={{ fontSize: c.fit(data.invoiceNumber, 220, f(12)), fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>{c.iso(data.invoiceNumber)}</p>
            </div>
          </div>
        </div>
        <div style={bodyPad}>
          {c.table}
          {c.flowBlock}
          {summaryRow}
          {c.notesBlock}
          {c.inlineMarks}
        </div>
        {foot}
        {c.footer}
      </div>
    );
  }

  const isRail = cs.body === "railstart" || cs.body === "railend";
  const main = (
    <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column" }}>
      {c.remarksInBillTo ? null : c.remarksBlock()}
      {c.table}
      {isRail ? null : summaryRow}
      {isRail ? null : c.notesBlock}
      {isRail ? null : c.inlineMarks}
    </div>
  );
  const topPad = cs.header === "spine" ? s(12) : s(18);
  return (
    <div {...rootAttrs} style={rootStyle}>
      {furn(false)}
      {header}
      <div style={{ ...bodyPad, paddingTop: topPad }}>
        {isRail ? (
          <>
            <div style={{ display: "flex", gap: s(22), alignItems: "flex-start", flexDirection: cs.body === "railend" ? "row-reverse" : "row" }}>
              {rail(cs.body === "railend" ? "end" : "start")}
              {main}
            </div>
            {summaryRow}
            {c.notesBlock}
            {c.inlineMarks}
          </>
        ) : (
          <>
            {partiesNode}
            {c.remarksInBillTo ? null : c.remarksBlock()}
            {c.table}
            {summaryRow}
            {c.notesBlock}
            {c.inlineMarks}
          </>
        )}
      </div>
      {foot}
      {c.footer}
    </div>
  );
}

void formatMoney; void contrast; void isLight;
