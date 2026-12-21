import { contrast, mix } from "./colors.ts";
import type { TemplateTokens } from "./types";

/**
 * The person's own Header and Background on a catalogue design (owner, 2026-12-21: "the new templates must offer Header and
 * Background too, image, or a plain or gradient colour, and the user may leave them off").
 *
 * Both are DECORATION LAYERS that no text sits on, so they cannot make a design unreadable:
 *  - the header is a full-bleed strip drawn above the design's own masthead, on page 1 only (a picture, a plain colour or a gradient);
 *  - the background is a wash behind the whole page, painted under the content. A colour wash is thinned until the design's ink and
 *    its muted text still read at 4.5:1 on the darkest point of it; a picture is held to a gentle opacity.
 * Nothing chosen means nothing drawn: the design is exactly as it was.
 */

export const USER_HEADER_IMAGE_H = 96;
export const USER_HEADER_FILL_H = 48;
/** A picture behind the page never goes above this, whatever the slider says: text on top must stay readable. */
export const USER_PAGE_IMAGE_MAX = 0.3;
/** What a plain or gradient page fill starts from when the document gives no strength of its own. */
export const USER_PAGE_FILL_DEFAULT = 0.18;

const HEX = /^#[0-9a-fA-F]{6}$/;

/** "#RRGGBB" -> [c]; "#RRGGBB>#RRGGBB" -> [from, to]; anything else -> null (nothing is drawn). */
export function parseFill(v: string | null | undefined): string[] | null {
  if (!v) return null;
  const parts = v.split(">").map((x) => x.trim());
  if (parts.length < 1 || parts.length > 2 || !parts.every((x) => HEX.test(x))) return null;
  return parts.map((x) => x.toLowerCase());
}

/** The CSS background of a parsed fill: one colour, or a top-to-bottom gradient. */
export function fillCss(stops: string[]): string {
  return stops.length === 1 ? stops[0] : `linear-gradient(180deg, ${stops[0]} 0%, ${stops[1]} 100%)`;
}

/**
 * The strength (0..1) a colour wash may have on `paper` so that `ink` and `muted` keep 4.5:1 on the darkest stop. Starts from `want`
 * and gives it up in steps of 0.02 until both read; never negative.
 */
export function washStrength(stops: string[], paper: string, ink: string, muted: string, want: number): number {
  let a = Math.max(0, Math.min(1, want));
  const ok = (t: number) => stops.every((c) => {
    const under = mix(paper, c, t);
    return contrast(ink, under) >= 4.5 && contrast(muted, under) >= 4.5;
  });
  while (a > 0 && !ok(a)) a = Math.round((a - 0.02) * 100) / 100;
  return Math.max(0, a);
}

export interface UserLayers {
  header: { kind: "image"; url: string; height: number } | { kind: "fill"; css: string; height: number } | null;
  page: { kind: "image"; url: string; opacity: number } | { kind: "fill"; css: string; opacity: number } | null;
}

export interface UserLayerInput {
  headerImage?: string | null;
  backgroundImage?: string | null;
  backgroundOpacity?: number | null;
}

/** What to draw for this document, or null when the person chose neither (the design is untouched). `proxy` maps an image to its URL. */
export function userLayersOf(data: UserLayerInput, tk: TemplateTokens, proxy: (u: string | null | undefined) => string | null): UserLayers | null {
  const hStops = parseFill(tk.userHeaderFill);
  const pStops = parseFill(tk.userPageFill);
  const hUrl = hStops ? null : proxy(data.headerImage);
  const pUrl = pStops ? null : proxy(data.backgroundImage);
  const header: UserLayers["header"] = hStops
    ? { kind: "fill", css: fillCss(hStops), height: USER_HEADER_FILL_H }
    : hUrl ? { kind: "image", url: hUrl, height: USER_HEADER_IMAGE_H } : null;
  const want = data.backgroundOpacity != null && data.backgroundOpacity > 0 && data.backgroundOpacity <= 1 ? data.backgroundOpacity : USER_PAGE_FILL_DEFAULT;
  const page: UserLayers["page"] = pStops
    ? { kind: "fill", css: fillCss(pStops), opacity: washStrength(pStops, tk.paper, tk.ink, tk.muted, Math.min(want, 0.5)) }
    : pUrl ? { kind: "image", url: pUrl, opacity: Math.min(want, USER_PAGE_IMAGE_MAX) } : null;
  const drawn = page && page.opacity > 0 ? page : null;
  return header || drawn ? { header, page: drawn } : null;
}

