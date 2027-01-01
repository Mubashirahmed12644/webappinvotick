import type { ArtId } from "@/components/invoice/art";
import type { BodyKind, ComposeSpec, Family, Furniture, HeaderKind, Palette, TemplateEntry, TemplateTokens, Tier, TotalsKind, ZoneTone } from "./types";

/**
 * The advanced set: 51 templates, each a different composition of header x body x totals x art.
 *
 * Colour is NOT a design variable here. Every entry carries one default accent (so the picker has something to
 * show); the user's own accent colour replaces it (`templateTokens.accent`) and the engine derives the rest
 * (zone, second colour, art colours). No two entries share header + body + totals, and every one has its own art
 * motif: `scripts/template-audit/structure.mjs` prints the table and fails if that stops being true.
 *
 * All of them are Premium (owner, 2026-12-21). `scoreOf` (below) only ranks them, best first, for the app's strip.
 */

export const BASE_TOKENS: TemplateTokens = {
  accent: "#0D4DC0", ink: "#1c1b1f", muted: "#5b5f66", paper: "#ffffff", font: "geist", titleSize: 40, titleWeight: 800,
  titleCase: "upper", titleTracking: 0.04, labelCase: "upper", labelTracking: 0.08, table: "lines", tableHead: "underline",
  totals: "box", radius: 6, ornament: "none", showSn: true, padRows: false, logoSize: 72,
};

type Opt = Partial<TemplateTokens> & { furniture?: Furniture; zone?: ZoneTone; palette?: Palette; flip?: boolean; taxSummary?: boolean };

function adv(
  id: string, name: string, family: Family, forWho: string, reason: string,
  header: HeaderKind, body: BodyKind, totals: TotalsKind, art: ArtId, o: Opt = {},
): TemplateEntry {
  const { furniture = "none", zone = "accent", palette = "mono", flip, taxSummary: _t, ...tokens } = o;
  void _t;
  const compose: ComposeSpec = { header, body, totals, art, furniture, zone, palette, flip };
  const t: TemplateTokens = { ...BASE_TOKENS, ...tokens };
  const score = scoreOf(compose, t);
  return { id, name, family, layoutId: "compose", tier: tierOf(compose, score), forWho, reason, tokens: t, compose, score };
}

/** The checklist score (0-9) in docs/templates-research.md, computed from the structure so it cannot drift. */
export function scoreOf(c: ComposeSpec, t: TemplateTokens): number {
  let n = 0;
  n += c.zone === "accent" || c.zone === "deep" ? 2 : 1; // drawn art on a solid colour zone is the most work; on paper it is still drawn art
  if (c.body !== "three") n += 1; // a body that is not the default three columns
  if (c.totals !== "ladder") n += 1; // a purpose-made totals treatment
  if (c.furniture !== "none") n += 1; // page furniture
  if ((t.headingFont && t.headingFont !== t.font) || t.font === "mono" || t.font === "serif") n += 1; // a type pairing, not one face
  if (c.palette !== "mono") n += 1; // a derived second colour
  if (["darkhero", "editorial", "halves", "ribbon", "layered", "index", "ticker", "seal"].includes(c.header)) n += 1; // due/meta built into the header
  if (c.header === "spine" || c.header === "orb" || c.header === "arch" || c.header === "cut" || c.header === "crest") n += 1; // a header shape a template maker draws by hand
  return Math.min(9, n);
}

/** Owner, 2026-12-21: all the advanced designs are Premium (the free looks are the four plainest legacy ones). */
function tierOf(_c: ComposeSpec, _score: number): Tier {
  return "premium";
}

const S = (x: Partial<TemplateTokens>) => x;
void S;

export const ADVANCED: TemplateEntry[] = [
  adv("aurora", "Aurora", "corporate", "Consultancies and B2B suppliers.", "A full colour band with drawn waves, three clean columns and a stepped totals ladder.",
    "band", "three", "ladder", "waves", { accent: "#0E7490", palette: "analog", table: "zebra", tableHead: "filled" }),
  adv("meridian", "Meridian", "corporate", "Property, logistics and construction firms.", "A city-skyline band, a tinted client rail beside the lines, centred stacked totals.",
    "band", "railstart", "stack", "skyline", { accent: "#1E3A8A", furniture: "footerband", table: "lines", tableHead: "tint" }),
  adv("tideline", "Tideline", "corporate", "Agencies and service firms.", "Ribbon-wave band, soft client cards, and a boxed total with a label tab.",
    "band", "cards", "tab", "ribbons", { accent: "#0F766E", palette: "complement", table: "pills", tableHead: "filled", radius: 10 }),
  adv("contour", "Contour", "geometric", "Surveyors, architects and engineers.", "A corner cut across the page carrying topographic lines; numbered sections; one giant balance.",
    "cut", "numbered", "giant", "topo", { accent: "#166534", furniture: "topline", table: "cols", tableHead: "underline", titleWeight: 300, titleCase: "none", titleTracking: -0.01 }),
  adv("slipstream", "Slipstream", "tech", "Software and IT freelancers.", "A cut corner with flow lines, a client rail on the far side, and a split label/value total.",
    "cut", "railend", "split", "flow", { accent: "#6D28D9", palette: "analog", table: "ticks", tableHead: "tint" }),
  adv("terrace", "Terrace", "geometric", "Designers and fit-out studios.", "A cut corner of low-poly facets, a ruled form for the parties, chip-labelled totals.",
    "cut", "form", "chips", "lowpoly", { accent: "#C2410C", palette: "complement", table: "zebra", tableHead: "filled", radius: 4 }),
  adv("portico", "Portico", "statement", "Boutiques, event planners and caterers.", "A halftone colour zone with a white card laid over it; the client's name set large; a pill total.",
    "card", "billhero", "pill", "halftone", { accent: "#BE185D", palette: "complement", table: "lines", tableHead: "tint", titleWeight: 700, radius: 12 }),
  adv("plateau", "Plateau", "corporate", "IT and wholesale suppliers.", "An isometric-cube zone under a floating card, a two-column rule layout, an ink totals block.",
    "card", "rule2", "ink", "cubes", { accent: "#334155", table: "dotted", tableHead: "underline", radius: 8 }),
  adv("linen", "Linen", "heritage", "Tailors, furnishers and craft workshops.", "A woven-cloth zone with a card, a dated timeline instead of a meta box, double-rule totals.",
    "card", "timeline", "double", "weave", { accent: "#7C5A3A", palette: "gold", font: "serif", headingFont: "serif", numberFont: "serif", table: "lines", tableHead: "underline", radius: 6, titleCase: "none", titleWeight: 600 }),
  adv("archive", "Archive", "heritage", "Solicitors, accountants and notaries.", "A full-height spine with the title set vertically, hex-lattice art, a margin ruler, double-rule totals.",
    "spine", "three", "double", "hexgrid", { accent: "#1F2937", furniture: "ruler", table: "cols", tableHead: "underline", font: "serif", headingFont: "geist" }),
  adv("marginalia", "Marginalia", "artisan", "Writers, translators and researchers.", "A spine with a mosaic edge, numbered sections and a perforated ticket-stub total.",
    "spine", "numbered", "stub", "mosaic", { accent: "#9A3412", furniture: "gutter", palette: "analog", table: "ticks", tableHead: "underline" }),
  adv("rosette", "Rosette", "heritage", "Law chambers, jewellers and fine dining.", "A guilloche rosette crest (the pattern on banknotes), a centred client block, a ticket total, a double frame.",
    "crest", "centred", "stub", "guilloche", { accent: "#7A1F2B", zone: "paper", palette: "gold", furniture: "frame", font: "serif", headingFont: "serif", numberFont: "serif", titleCase: "upper", titleWeight: 600, titleTracking: 0.22, table: "lines", tableHead: "underline", showSn: false }),
  adv("laurel", "Laurel", "artisan", "Florists, nurseries and organic shops.", "A crest wreathed in vines, a ruled form, a donut ring showing how much is paid, soft corner shapes.",
    "crest", "form", "donut", "vines", { accent: "#166534", zone: "soft", palette: "analog", furniture: "corners", font: "geist", headingFont: "serif", table: "dotted", tableHead: "tint", titleCase: "none", titleWeight: 500, titleTracking: 0.04 }),
  adv("gazette", "Gazette", "editorial", "Publishers, consultants and writers.", "A newspaper masthead (double rule, small caps, an enormous title) over a spirograph engraving.",
    "editorial", "rule2", "double", "spiro", { accent: "#111827", zone: "paper", palette: "ink", font: "serif", headingFont: "serif", numberFont: "serif", titleWeight: 300, titleCase: "none", titleTracking: -0.02, table: "lines", tableHead: "ink", showSn: false }),
  adv("broadsheet", "Broadsheet", "editorial", "Studios and agencies with an editorial voice.", "A cross-hatched masthead strip, a timeline of dates and a shaded panel total.",
    "editorial", "timeline", "panel", "crosshatch", { accent: "#7F1D1D", zone: "soft", furniture: "gutter", headingFont: "serif", font: "sans", titleWeight: 400, titleCase: "none", table: "lines", tableHead: "underline" }),
  adv("folio", "Folio", "editorial", "Designers, photographers and architects.", "A light oversized title over a bar-chart strip, numbered sections, a donut showing how much is paid.",
    "editorial", "numbered", "donut", "bars", { accent: "#0369A1", zone: "paper", palette: "analog", titleWeight: 200, titleCase: "none", titleTracking: -0.03, table: "cols", tableHead: "underline", showSn: false }),
  adv("duo", "Duo", "playful", "Shops, salons and tutors.", "Two halves: a colour block with chevrons for who you are, a white half for the invoice; client cards; chip totals.",
    "halves", "cards", "chips", "chevrons", { accent: "#DB2777", palette: "analog", table: "pills", tableHead: "filled", radius: 10 }),
  adv("facet", "Facet", "geometric", "Product studios and engineers.", "A hatched colour half, plain three columns, a tinted panel total.",
    "halves", "three", "panel", "hatch", { accent: "#2563EB", palette: "complement", table: "zebra", tableHead: "tint", radius: 4 }),
  adv("harbourside", "Harbourside", "regional", "Travel, shipping and trading houses.", "Sea-scale pattern half, a centred client block, a tab-labelled total.",
    "halves", "centred", "tab", "seigaiha", { accent: "#0E7490", palette: "gold", table: "dotted", tableHead: "underline" }),
  adv("mihrab", "Mihrab", "regional", "Gulf, Pakistani and Arab businesses.", "An arch of eight-point Islamic star lattice holding the logo, a ruled form, a shaded panel total; mirrors perfectly right to left.",
    "arch", "form", "panel", "islamic", { accent: "#0F5E5A", palette: "gold", furniture: "brackets", font: "serif", headingFont: "serif", numberFont: "geist", titleWeight: 600, titleTracking: 0.1, table: "lines", tableHead: "tint" }),
  adv("rainbow", "Rainbow Arch", "playful", "Nurseries, tutors and kids' brands.", "A rainbow arch frames the logo; three columns; a pill total.",
    "arch", "three", "pill", "rainbow", { accent: "#EA580C", palette: "analog", table: "pills", tableHead: "tint", radius: 12, titleWeight: 900 }),
  adv("bookmark", "Bookmark", "trades2", "Guides, trainers and consultants.", "A hanging ribbon bookmark that carries the title and dates over a mountain range; a client rail; tab total.",
    "ribbon", "railend", "tab", "mountains", { accent: "#1D4ED8", palette: "analog", table: "lines", tableHead: "tint" }),
  adv("pennant", "Pennant", "statement", "Sports clubs, events and promoters.", "A ribbon pennant with art-deco fans; the client's name enormous; a dashed boxed total.",
    "ribbon", "billhero", "dash", "decofan", { accent: "#B91C1C", palette: "gold", table: "boxed", tableHead: "filled", radius: 0 }),
  adv("pinline", "Pinline", "tech", "Developers and technical writers.", "A chequered flag strip on top, a dated timeline, split label/value totals, mono figures.",
    "strip", "timeline", "split", "checker", { accent: "#2563EB", zone: "soft", palette: "complement", furniture: "footerband", numberFont: "mono", table: "ticks", tableHead: "ink" }),
  adv("quilt", "Quilt", "artisan", "Bakers, quilters and home businesses.", "A plaid ribbon on top, numbered sections, pill total.",
    "strip", "numbered", "pill", "plaid", { accent: "#9D174D", palette: "complement", table: "dotted", tableHead: "tint", radius: 8 }),
  adv("kilim", "Kilim", "regional", "Rug, textile and handicraft traders.", "A woven zigzag border, three columns, chip-labelled totals.",
    "strip", "three", "chips", "zigzag", { accent: "#B45309", palette: "analog", furniture: "sidetab", table: "pills", tableHead: "filled", radius: 6 }),
  adv("nocturne", "Nocturne", "statement", "Executives, studios and premium services.", "A dark hero with the amount due set large inside it, sunburst rays, an ink totals block.",
    "darkhero", "three", "ink", "sunburst", { accent: "#2B4FB8", zone: "deep", palette: "gold", table: "lines", tableHead: "ink", titleWeight: 300, titleCase: "upper", titleTracking: 0.3 }),
  adv("obsidian", "Obsidian", "tech", "Agencies and cyber or cloud firms.", "A dark hero with circuit traces, a client rail, one giant balance.",
    "darkhero", "railstart", "giant", "circuit", { accent: "#0891B2", zone: "deep", palette: "analog", table: "ticks", tableHead: "ink" }),
  adv("eclipse", "Eclipse", "corporate", "Banks, funds and professional firms.", "A dark hero with concentric rings, soft cards, a donut of what has been paid.",
    "darkhero", "cards", "donut", "rings", { accent: "#7C3AED", zone: "deep", palette: "complement", table: "pills", tableHead: "filled" }),
  adv("orbit", "Orbit", "playful", "Studios, creators and event teams.", "A giant circle bleeds off the corner carrying the title over a starburst; numbered sections; panel total.",
    "orb", "numbered", "panel", "starburst", { accent: "#EA580C", palette: "analog", table: "ticks", tableHead: "tint", titleWeight: 900 }),
  adv("bubble", "Bubble", "playful", "Cleaners, laundries and spas.", "A circle of bubbles in the corner, two-column rule layout, chip-labelled totals.",
    "orb", "rule2", "chips", "bubbles", { accent: "#0284C7", palette: "analog", table: "pills", tableHead: "tint", radius: 14 }),
  adv("dossier", "Dossier", "trades2", "Engineers, surveyors and contractors.", "A manila-folder tab over blueprint paper, a ruled form, double-rule totals, a page frame.",
    "folder", "form", "double", "blueprint", { accent: "#0F4C81", furniture: "frame", table: "cols", tableHead: "tint", radius: 0, font: "sans" }),
  adv("indextab", "Index Tab", "corporate", "Accountants and bookkeepers.", "A folder tab on a graph-paper rule, three columns, a perforated ticket total.",
    "folder", "three", "stub", "graph", { accent: "#15803D", zone: "soft", table: "zebra", tableHead: "filled", radius: 4, furniture: "ruler" }),
  adv("terminal", "Terminal", "tech", "Developers, hardware and electronics.", "A mono ticker bar with the numbers and dates, a barcode over the name, dashed till totals.",
    "ticker", "three", "dash", "barcode", { accent: "#0F766E", zone: "deep", font: "mono", headingFont: "geist", numberFont: "mono", table: "dotted", tableHead: "ink", radius: 0 }),
  adv("fintech", "Fintech", "tech", "Payment, SaaS and fintech start-ups.", "A ticker bar over a rising-sun chart, client cards, split totals.",
    "ticker", "cards", "split", "risingsun", { accent: "#4F46E5", zone: "deep", palette: "complement", table: "pills", tableHead: "tint", radius: 10 }),
  adv("bauhaus", "Bauhaus", "geometric", "Architects, art directors and printers.", "Three modules (logo, title, a Bauhaus block); a client rail; a ladder total.",
    "modular", "railstart", "ladder", "bauhaus", { accent: "#DC2626", palette: "complement", table: "cols", tableHead: "filled", radius: 0, titleWeight: 900 }),
  adv("brick", "Brick", "geometric", "Builders and interior contractors.", "Three modules with a Truchet-arc tile, a ruled form, a tab total.",
    "modular", "form", "tab", "truchet", { accent: "#B91C1C", palette: "ink", table: "boxed", tableHead: "filled", radius: 0, furniture: "brackets" }),
  adv("cell", "Cell", "geometric", "Labs, clinics and research suppliers.", "Three modules with a stippled cell, a dated timeline, an ink totals block.",
    "modular", "timeline", "ink", "stipple", { accent: "#0F172A", zone: "soft", palette: "analog", table: "lines", tableHead: "tint", radius: 8 }),
  adv("stratum", "Stratum", "artisan", "Landscapers, potters and sculptors.", "Two stacked bands (name above, dates below) over paper-cut layers, split totals.",
    "layered", "three", "split", "papercut", { accent: "#047857", palette: "analog", table: "zebra", tableHead: "tint" }),
  adv("parterre", "Parterre", "artisan", "Garden designers and wedding florists.", "Two stacked bands with a petal rosette, numbered sections, dashed totals.",
    "layered", "numbered", "dash", "petals", { accent: "#BE123C", palette: "analog", table: "dotted", tableHead: "tint", font: "sans", headingFont: "serif" }),
  adv("catalogue", "Catalogue", "regional", "Wholesalers and bazaar traders.", "A library index card (title, business, dates in three cells) over a mashrabiya lattice; pill total.",
    "index", "rule2", "pill", "mashrabiya", { accent: "#0F766E", zone: "soft", palette: "gold", table: "cols", tableHead: "underline", radius: 0 }),
  adv("passport", "Passport", "statement", "Travel agents and visa consultants.", "An index card with a wireframe globe, a centred client block and a stepped ladder total.",
    "index", "centred", "ladder", "sphere", { accent: "#1D4ED8", palette: "gold", furniture: "corners", table: "boxed", tableHead: "filled", radius: 0, showSn: false }),
  adv("docket", "Docket", "trades2", "Pharmacies, clinics and wholesalers.", "An index card over capsule shapes, soft cards, a perforated ticket total.",
    "index", "cards", "stub", "capsules", { accent: "#059669", zone: "soft", table: "zebra", tableHead: "tint", radius: 6 }),
  adv("echoname", "Echo", "statement", "Brands, boutiques and creators.", "A faint oversized echo of the word behind the real title, a brush stroke, one giant balance.",
    "echo", "three", "giant", "brush", { accent: "#DC2626", zone: "paper", palette: "ink", table: "lines", tableHead: "underline", titleWeight: 900, radius: 8 }),
  adv("typeset", "Typeset", "editorial", "Printers, publishers and copywriters.", "The echoed word, sparkles, numbered sections, an ink totals block.",
    "echo", "numbered", "ink", "sparkle", { accent: "#7C3AED", zone: "paper", palette: "analog", font: "serif", headingFont: "serif", table: "cols", tableHead: "underline", titleWeight: 800, titleCase: "none", showSn: false }),
  adv("sealcraft", "Sealcraft", "heritage", "Notaries, schools and associations.", "A round wax-seal badge carries the title and date; scale pattern; a ruled form; split totals.",
    "seal", "form", "split", "scales", { accent: "#1E40AF", palette: "gold", font: "serif", headingFont: "serif", table: "lines", tableHead: "tint", furniture: "frame" }),
  adv("mohar", "Mohar", "regional", "Government suppliers and traditional firms.", "A seal with swirl art, a client rail on the far side, double-rule totals (mohar = seal in Urdu).",
    "seal", "railend", "double", "swirl", { accent: "#B91C1C", palette: "gold", furniture: "sidetab", table: "dotted", tableHead: "underline", font: "serif", headingFont: "serif" }),
  adv("letterhead", "Letterhead", "corporate", "Solicitors and small firms that send letters too.", "Pinstripe edge, business and contact split by a coloured rule, stacked totals.",
    "split-rule", "three", "stack", "pinstripe", { accent: "#334155", zone: "soft", table: "lines", tableHead: "underline", furniture: "topline" }),
  adv("notary", "Notary", "heritage", "Auditors, notaries and registrars.", "A DNA-helix hairline on top, a centred client block, an ink totals block.",
    "split-rule", "centred", "ink", "helix", { accent: "#7A1F2B", zone: "paper", palette: "gold", font: "serif", headingFont: "serif", table: "lines", tableHead: "ink", showSn: false }),
  adv("stationer", "Stationer", "editorial", "Small studios with a lot of contact detail.", "A confetti ribbon over a letterhead, a tinted client rail, a shaded panel total.",
    "split-rule", "railstart", "panel", "confetti", { accent: "#0F766E", zone: "soft", palette: "complement", table: "ticks", tableHead: "tint" }),
  // Owner, 2027-01-01: the Premium sample he liked in the paywall mockup, made real. Its gold is fixed; the indigo and
  // violet follow the accent (regal.ts).
  adv("regalia", "Regalia", "statement", "Studios, consultants and anyone whose invoice should look special.", "A night-sky header with a gold wave and round badge, a gradient table head, a gold balance pill and a framed payment box.",
    "regal", "three", "goldpill", "royal", { accent: "#6B27A8", palette: "gold", zone: "deep", table: "zebra", tableHead: "filled", radius: 14, showSn: false, titleSize: 52, titleTracking: 0.14, titleWeight: 900 }),
  // The eight Premium designs that draw their own page (owner, 2027-01-01, from approved mock-ups). Each takes one
  // colour and derives the rest from it (premium-palettes.ts); its default accent is the mock-up's colour.
  adv("emerald", "Emerald Heritage", "heritage", "Interior designers, boutiques and consultants.", "A deep band with a gold crest and centred name, a gold plaque, three ruled columns and a framed payment box.",
    "emerald", "centred", "double", "lace", { accent: "#0E3B31", paper: "#FBF7EC", ink: "#1D2B27", muted: "#55645E", font: "sans", headingFont: "book", palette: "gold", zone: "deep", table: "lines", tableHead: "underline", showSn: false, radius: 0 }),
  adv("poster", "Bold Poster", "statement", "Print shops, agencies and gyms.", "A flat colour masthead with a page-wide headline, a black strip of facts, numbered black rules and a heavy balance block.",
    "poster", "billhero", "ink", "none", { accent: "#FFD60A", ink: "#0B0B0B", muted: "#4A4A4A", font: "geist", headingFont: "geist", palette: "mono", zone: "accent", table: "lines", tableHead: "filled", showSn: true, radius: 0 }),
  adv("navyrail", "Navy Side Rail", "corporate", "IT services, consultants and accountants.", "A deep side column holding the sender and how to pay, a large headline, and a bright balance bar.",
    "navyrail", "railstart", "pill", "railarcs", { accent: "#111C3D", ink: "#111A33", muted: "#5D6580", font: "geist", headingFont: "geist", palette: "complement", zone: "deep", table: "lines", tableHead: "underline", showSn: false, radius: 12 }),
  adv("terracotta", "Terracotta Arch", "artisan", "Salons, studios, cafes and florists.", "Warm paper, an italic serif headline, the amount inside an arch with a rising sun, and soft numbered rows.",
    "terracotta", "cards", "pill", "sunarch", { accent: "#B1451F", paper: "#FCF1E8", ink: "#3B2018", muted: "#6A4A3F", font: "sans", headingFont: "book", palette: "analog", zone: "accent", table: "plain", tableHead: "underline", showSn: true, radius: 18 }),
  adv("blueprint", "Blueprint", "tech", "Builders, architects and repair trades.", "Grid paper, a ruled title block, mono figures, a dimension line under the headline and a bright balance box.",
    "blueprint", "form", "ladder", "draftsheet", { accent: "#0A47A6", ink: "#0A2552", muted: "#36507D", font: "geist", headingFont: "mono", numberFont: "mono", palette: "complement", zone: "accent", table: "grid", tableHead: "filled", showSn: true, radius: 0 }),
  adv("tearoff", "Tear-off Slip", "playful", "Freelancers who want to be paid quickly.", "A ticket for a header and a slip to tear off at the foot with how to pay, the code and the balance.",
    "tearoff", "timeline", "stub", "tearstripes", { accent: "#C01455", ink: "#2A0E1B", muted: "#6B505B", font: "sans", headingFont: "sans", palette: "analog", zone: "accent", table: "lines", tableHead: "filled", showSn: false, radius: 12 }),
  adv("frontpage", "Front Page", "editorial", "Writers, photographers and media.", "A newspaper masthead with your name, the amount set as the headline, a red halftone block and ruled columns.",
    "frontpage", "rule2", "giant", "halftonecorner", { accent: "#C7290F", paper: "#FFFCF6", ink: "#141210", muted: "#55504A", font: "book", headingFont: "book", palette: "mono", zone: "accent", table: "lines", tableHead: "underline", showSn: false, radius: 0 }),
  adv("auroraglow", "Aurora Glow", "tech", "Apps, agencies and digital studios.", "A glowing night-sky header with the figures floating over its edge, rounded rows and a soft payment card.",
    "auroraglow", "cards", "panel", "aurorawaves", { accent: "#0A6675", ink: "#062A2C", muted: "#476365", font: "geist", headingFont: "geist", numberFont: "geist", palette: "analog", zone: "deep", table: "plain", tableHead: "filled", showSn: false, radius: 14 }),
];
