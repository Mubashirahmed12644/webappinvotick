/**
 * Templates as DATA (north star, AGENTS.md §3): one renderer, and each template is a `layoutId` (one of a
 * small set of layout engines in TemplateDocument.tsx) plus design tokens. A new template is a new entry —
 * colours, type, table and totals style, ornament — and needs no new code, so it can ship from a server
 * catalogue later without an app release.
 *
 * `layoutId: "legacy"` is today's renderer (InvoiceDocument.tsx, untouched): the ten seeded templates keep
 * drawing exactly as they do now, because a document with no template key never reaches the new engines.
 */

/** The layout engines. Each one arranges the same sections (header, parties, items, totals) differently. */
export type LayoutId =
  | "legacy" // today's renderer, byte for byte (the ten seeded templates)
  | "banner" // full-width colour band: logo + title, parties below
  | "split" // logo + business on one side, a large title + meta on the other, a rule under both
  | "sidebar" // a coloured column down the page's start edge holding sender, meta and client
  | "centered" // symmetric masthead, serif, ornament rules: elegant and mirror-safe (RTL-first)
  | "receipt" // dense, mono figures, dashed rules, dotted totals: a till slip at A4 size
  | "hero" // the amount due is the first, largest thing on the page, in a colour block
  | "cards" // two party cards side by side and a meta strip across the page
  | "grid" // job-sheet: every cell ruled, ruled blank rows, labour/parts feel for trades
  | "tax" // tax-forward: tax id, a tax summary block by rate, tax column always shown
  | "angled" // creative: an angled colour shape across the top corner
  | "minimal" // typography only: hairlines, generous whitespace, no fills
  | "compose"; // the advanced set: a header composition + a body grid + a totals treatment + drawn art (see ComposeSpec)

/** How the top of page 1 is built (each is a different composition, not a different colour). */
export type HeaderKind =
  | "band" | "cut" | "card" | "spine" | "crest" | "editorial" | "halves" | "arch" | "ribbon" | "strip"
  | "darkhero" | "orb" | "folder" | "ticker" | "modular" | "layered" | "index" | "echo" | "seal" | "split-rule"
  /** The whole "Regalia" set (regal.ts): header, table head, payment card, sign-off, signature line and marks. */
  | "regal"
  /** Premium designs that draw their whole page (src/components/invoice/premium). */
  | "emerald" | "poster" | "navyrail" | "terracotta" | "blueprint" | "tearoff" | "frontpage" | "auroraglow";

/** How the parties, the dates and the table are arranged under the header. */
export type BodyKind =
  | "three" | "railstart" | "railend" | "form" | "numbered" | "centred" | "billhero" | "timeline" | "rule2" | "cards";

/** How the totals are drawn. */
export type TotalsKind =
  | "ladder" | "ink" | "pill" | "stub" | "double" | "panel" | "giant" | "tab" | "split" | "chips" | "dash" | "donut" | "stack" | "goldpill";

/** Page-level extras, drawn behind everything (never over text). */
export type Furniture =
  | "none" | "brackets" | "frame" | "ruler" | "footerband" | "sidetab" | "watermark" | "corners" | "topline" | "gutter";

export type ZoneTone = "accent" | "deep" | "soft" | "paper";
export type Palette = "mono" | "analog" | "complement" | "gold" | "ink";

/**
 * The advanced templates are DATA over one composing engine: `header` x `body` x `totals` x `art` x `furniture`.
 * Two templates may share one of those; no two share all of them (scripts/template-audit/structure.mjs fails the
 * build otherwise, and prints the table). Colour is never a field here: the user's accent colour decides every
 * colour, and the palette rule only says how a second colour is derived from it.
 */
export interface ComposeSpec {
  header: HeaderKind;
  body: BodyKind;
  totals: TotalsKind;
  art: import("@/components/invoice/art").ArtId;
  furniture: Furniture;
  zone: ZoneTone;
  palette: Palette;
  /** Summary (payment, terms) beside the totals: totals at the start edge instead of the end. */
  flip?: boolean;
}

export type Density = "compact" | "normal" | "large";

/** `book` is the bundled Noto Serif subset, `poster` the bundled narrow heavy face; `serif` stays the phone's own serif. */
export type FontKey = "sans" | "geist" | "serif" | "mono" | "book" | "poster";

export interface TemplateTokens {
  /** Brand colour: rules, header fills, the totals' emphasis. */
  accent: string;
  /** A second colour some layouts use (angled shape, sidebar edge). Defaults to the accent. */
  accent2?: string;
  /** Body text. */
  ink: string;
  /** Secondary text (labels, addresses). Must read at 4.5:1 on `paper`. */
  muted: string;
  /** The sheet's colour behind the content (white, or a warm ivory). */
  paper: string;
  /** The header block's fill where the layout has one. Defaults to the accent. */
  headerBg?: string;
  font: FontKey;
  headingFont?: FontKey;
  /** Figures (table and totals). Defaults to `font`. */
  numberFont?: FontKey;
  /** Title size in sheet px at normal density. */
  titleSize: number;
  titleWeight: number;
  titleCase: "upper" | "none";
  /** Letter spacing of the title, in em. */
  titleTracking: number;
  labelCase: "upper" | "none";
  labelTracking: number;
  table: "zebra" | "lines" | "grid" | "plain" | "boxed" | "pills" | "dotted" | "ticks" | "cols";
  tableHead: "filled" | "tint" | "underline" | "ink";
  totals: "box" | "ladder" | "lines" | "band" | "hero";
  radius: number;
  ornament: "none" | "frame" | "double-frame" | "corner" | "dots" | "stripe" | "watermark" | "rule";
  /** Show the S# column. */
  showSn: boolean;
  /** Pad the table with ruled blank rows (job-sheet look). */
  padRows: boolean;
  /** Logo height in sheet px at normal density. */
  logoSize: number;
  /**
   * The person's OWN header fill for a design: "#RRGGBB" (plain) or "#RRGGBB>#RRGGBB" (a gradient, top to bottom). Never set by a
   * catalogue entry, only by the document (`templateTokens`). When set, a colour strip is drawn above the design's masthead.
   */
  userHeaderFill?: string;
  /** The person's OWN page fill, same two forms. Drawn behind the whole page as a wash (see userLayers.ts for the clamp). */
  userPageFill?: string;
}

export type Family =
  | "classic"
  | "modern"
  | "bold"
  | "trades"
  | "elegant"
  | "receipt"
  | "creative"
  | "tax"
  | "bilingual"
  | "logo"
  | "dark"
  | "two-column"
  | "sidebar"
  | "editorial" | "geometric" | "heritage" | "tech" | "artisan" | "corporate" | "trades2" | "playful" | "regional" | "statement";

export type Tier = "free" | "premium";

export interface TemplateEntry {
  /** Stable id: what the app stores on the invoice (`templateKey`) and what events carry as `template_id`. */
  id: string;
  name: string;
  family: Family;
  layoutId: LayoutId;
  tier: Tier;
  /** Who it is for, in one line, for the picker and the owner's gallery. */
  forWho: string;
  /** Why it exists / why someone would pick it, in one line. */
  reason: string;
  /** Design tokens. Absent only on legacy entries, which draw from the invoice's own colour/header. */
  tokens?: TemplateTokens;
  /** Legacy entries: the seeded template they stand for (TemplateSeeder.kt), unchanged. */
  legacy?: { templateId: string; templateStyle: number; color: string | null; headerId: string | null };
  /** Gallery order for the owner's "best ten" block (1 = first). */
  best?: number;
  /** A catalogue slot kept for a template still to be designed (it renders nothing yet). */
  reserved?: boolean;
  /** `layoutId: "compose"` only: the structure (header, body, totals, art, furniture). */
  compose?: ComposeSpec;
  /** Checklist score (docs/templates-research.md) behind the free/premium suggestion. */
  score?: number;
}

/** A resolved template, ready for the renderer. */
export interface ResolvedTemplate {
  entry: TemplateEntry;
  tokens: TemplateTokens;
  density: Density;
}
