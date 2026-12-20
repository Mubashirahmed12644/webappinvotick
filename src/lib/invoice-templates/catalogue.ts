import type { Family, LayoutId, TemplateEntry, TemplateTokens, Tier } from "./types";

/**
 * The template catalogue: 56 templates (10 of today's, 46 new) plus one reserved slot.
 *
 * Tier split: 15 free (today's 10, never taken away or changed, + 5 new, each print/low-ink friendly) and
 * 41 premium. Every family has at least one free member, so nobody is pushed to pay for a whole kind of
 * look; the premium ones are the ones with real design work in them (sidebars, serif mastheads, hero
 * amounts, angled shapes, tax summaries, job-sheet grids).
 *
 * The ids are stable forever: an invoice stores `templateKey`, a shared snapshot freezes it, and events
 * carry it as `template_id`. Rename a name, never an id.
 */

// ── Token presets per layout engine (each entry overrides what makes it itself) ─────────────────────

const base: TemplateTokens = {
  accent: "#0D4DC0",
  ink: "#1c1b1f",
  muted: "#5b5f66",
  paper: "#ffffff",
  font: "sans",
  titleSize: 44,
  titleWeight: 900,
  titleCase: "upper",
  titleTracking: 0.02,
  labelCase: "upper",
  labelTracking: 0.08,
  table: "zebra",
  tableHead: "filled",
  totals: "box",
  radius: 0,
  ornament: "none",
  showSn: true,
  padRows: false,
  logoSize: 72,
};

const preset: Record<Exclude<LayoutId, "legacy">, Partial<TemplateTokens>> = {
  banner: { titleSize: 46, table: "zebra", tableHead: "filled", totals: "ladder" },
  split: { titleSize: 50, titleWeight: 800, table: "lines", tableHead: "underline", totals: "lines", font: "geist" },
  sidebar: { titleSize: 40, table: "lines", tableHead: "tint", totals: "box", font: "geist", radius: 4 },
  centered: { font: "serif", headingFont: "serif", numberFont: "serif", titleSize: 40, titleWeight: 600, titleTracking: 0.28, table: "lines", tableHead: "underline", totals: "lines", ornament: "rule", showSn: false },
  receipt: { font: "mono", headingFont: "mono", numberFont: "mono", titleSize: 30, titleWeight: 700, titleTracking: 0.18, table: "plain", tableHead: "ink", totals: "lines", ornament: "none" },
  hero: { titleSize: 34, table: "lines", tableHead: "tint", totals: "box", font: "geist", radius: 6 },
  cards: { titleSize: 40, table: "zebra", tableHead: "tint", totals: "box", radius: 8, font: "geist" },
  grid: { titleSize: 38, table: "grid", tableHead: "filled", totals: "box", padRows: true, font: "sans" },
  tax: { titleSize: 36, table: "boxed", tableHead: "filled", totals: "box", font: "geist" },
  angled: { titleSize: 48, table: "lines", tableHead: "underline", totals: "band", font: "geist" },
  minimal: { font: "geist", titleSize: 54, titleWeight: 300, titleCase: "none", titleTracking: -0.01, table: "plain", tableHead: "underline", totals: "lines", showSn: false, labelTracking: 0.12 },
};

function entry(
  id: string,
  name: string,
  family: Family,
  layoutId: Exclude<LayoutId, "legacy">,
  tier: Tier,
  forWho: string,
  reason: string,
  tokens: Partial<TemplateTokens>,
  best?: number,
): TemplateEntry {
  return { id, name, family, layoutId, tier, forWho, reason, tokens: { ...base, ...preset[layoutId], ...tokens }, best };
}

function legacy(n: number, name: string, color: string | null, header: number | null, forWho: string): TemplateEntry {
  return {
    id: `legacy-${String(n).padStart(2, "0")}`,
    name,
    family: "classic",
    layoutId: "legacy",
    tier: "free",
    forWho,
    reason: "Today's seeded template, kept exactly as it draws now (never taken away or changed).",
    legacy: {
      templateId: `00000000-0000-0000-0001-${String(n).padStart(12, "0")}`,
      templateStyle: n,
      color,
      headerId: header == null ? null : `00000000-0000-0000-0002-${String(header).padStart(12, "0")}`,
    },
  };
}

export const CATALOGUE: TemplateEntry[] = [
  // ── Today's ten (TemplateSeeder.kt), unchanged — the legacy renderer draws them ─────────────────────
  legacy(1, "Classic Professional", "#0D4DC0", 4, "Everyone: today's default, used on 92% of invoices."),
  legacy(2, "Modern Minimal", null, 1, "Anyone who wants today's look with a light photo header."),
  legacy(3, "Corporate Blue", "#9269FF", null, "Offices and agencies that like a solid colour band."),
  legacy(4, "Creative Green", "#95C7D5", 6, "Small studios and shops with a fresh, light header."),
  legacy(5, "Elegant Brown", "#663E37", 5, "Boutiques and caterers who want a warm header."),
  legacy(6, "Simple White", null, 2, "Anyone who prints a lot and wants a quiet header."),
  legacy(7, "Modern Gray", "#50535A", 3, "Workshops and B2B suppliers: neutral and sober."),
  legacy(8, "Navy Blue", "#01224C", 8, "Consultants and firms that want a dark, formal header."),
  legacy(9, "Warm Orange", "#AD4800", 7, "Food, events and retail: warm and friendly."),
  legacy(10, "Burgundy Red", "#702D3D", 9, "Legal, real estate and premium services."),

  // ── Classic / corporate ─────────────────────────────────────────────────────────────────────────────
  entry("clean-split", "Clean Split", "classic", "split", "free",
    "Any small business that wants a crisp, modern invoice without colour blocks.",
    "Low ink: one blue rule and blue labels, everything else on white.",
    { accent: "#1D4ED8", font: "geist" }, 6),
  entry("harbour", "Harbour", "classic", "banner", "premium",
    "Consultants, logistics and B2B suppliers.",
    "A deep teal band with a stepped totals ladder: confident without being loud.",
    { accent: "#0F5E6B", totals: "ladder" }, 3),
  entry("boardroom", "Boardroom", "classic", "split", "premium",
    "Law firms, accountants and corporate services.",
    "Navy and serif headings over a sans body: formal, readable, bank-ready.",
    { accent: "#1E2A4A", headingFont: "serif", titleWeight: 600, titleTracking: 0.12, table: "zebra", tableHead: "filled", totals: "box" }),

  // ── Modern minimal ─────────────────────────────────────────────────────────────────────────────────
  entry("plain-paper", "Plain Paper", "modern", "minimal", "free",
    "Anyone printing on a home or office printer.",
    "Black ink only, hairlines, no fills: the lowest-ink invoice in the set, perfect in greyscale.",
    { accent: "#1c1b1f", muted: "#55595f" }),
  entry("whisper", "Whisper", "modern", "minimal", "premium",
    "Designers, photographers, freelancers.",
    "A light title, wide margins and one soft accent: calm, gallery-like.",
    { accent: "#7C5CBF", titleWeight: 200, titleSize: 58 }, 8),
  entry("swiss-grid", "Swiss Grid", "modern", "minimal", "premium",
    "Architects, engineers, tech freelancers.",
    "A strict grid, bold sans title and a red accent rule, in the International Style.",
    { accent: "#D7261E", titleWeight: 800, titleCase: "upper", titleTracking: -0.02, titleSize: 50, ornament: "rule" }),
  entry("hairline", "Hairline", "modern", "minimal", "premium",
    "Consultants and coaches who send PDFs, rarely print.",
    "Thin rules in slate with a numbered table and a precise totals column.",
    { accent: "#334155", showSn: true, table: "lines", titleWeight: 400 }),
  entry("studio", "Studio", "modern", "split", "premium",
    "Creative studios and software freelancers.",
    "Graphite type, a mint accent and generous space; the title carries the page.",
    { accent: "#0F766E", titleWeight: 300, titleCase: "none", titleSize: 56, titleTracking: -0.02 }),

  // ── Bold / colour block ─────────────────────────────────────────────────────────────────────────────
  entry("amount-first", "Amount First", "bold", "hero", "premium",
    "Anyone who chases payments: the client sees what to pay before anything else.",
    "The balance due is the biggest thing on the page, in a colour block with the due date.",
    { accent: "#2B59C3" }, 1),
  entry("bold-indigo", "Bold Indigo", "bold", "hero", "premium",
    "Agencies and marketing freelancers.",
    "Indigo block, round corners and a confident figure: modern and energetic.",
    { accent: "#4338CA", radius: 12 }),
  entry("sunrise", "Sunrise", "bold", "hero", "premium",
    "Restaurants, bakeries, event planners.",
    "A warm amber block with dark text: friendly, food-and-hospitality warmth.",
    { accent: "#C2410C", radius: 10 }),
  entry("saffron-band", "Saffron Band", "bold", "banner", "premium",
    "Retail shops, textile traders, wholesalers.",
    "A saffron band with dark title text, made for markets that love colour.",
    { accent: "#E8A317", totals: "ladder" }),
  entry("coral-band", "Coral Band", "bold", "banner", "premium",
    "Beauty salons, boutiques, florists.",
    "A coral band and soft zebra rows: lively but tidy.",
    { accent: "#D9485F", table: "zebra" }),

  // ── Trades and services ─────────────────────────────────────────────────────────────────────────────
  entry("tradesman", "Tradesman", "trades", "grid", "free",
    "Electricians, plumbers, mechanics, any job-sheet trade.",
    "A ruled job sheet in charcoal: greyscale-safe and low ink, every line easy to fill and check.",
    { accent: "#374151" }, 7),
  entry("workshop", "Workshop", "trades", "grid", "premium",
    "Mechanics and auto workshops.",
    "Safety orange header rows on a strong grid: labour and parts read at a glance.",
    { accent: "#C2410C", font: "geist" }),
  entry("volt", "Volt", "trades", "grid", "premium",
    "Electrical contractors and installers.",
    "Black and electric yellow: unmistakably an electrical trade.",
    { accent: "#111827", accent2: "#FACC15", headerBg: "#111827", font: "geist" }, 9),
  entry("builder", "Builder", "trades", "grid", "premium",
    "Home builders, masons, renovation contractors.",
    "Concrete grey with a brick-red accent and a stamp-friendly bottom area.",
    { accent: "#9A3412", headerBg: "#44403C" }),
  entry("solar", "Solar", "trades", "grid", "premium",
    "Solar installers and energy contractors.",
    "Deep green with a sun-yellow edge: clean energy, professional finish.",
    { accent: "#166534", accent2: "#EAB308", headerBg: "#14532D" }),
  entry("pharmacy", "Pharmacy Clean", "trades", "grid", "premium",
    "Pharmacies, clinics, medical suppliers.",
    "Clinical green on white, quiet grid, no ornament: careful and trustworthy.",
    { accent: "#047857", table: "lines", padRows: false, font: "geist" }),

  // ── Elegant / serif ─────────────────────────────────────────────────────────────────────────────────
  entry("maison", "Maison", "elegant", "centered", "premium",
    "Interior designers, jewellers, wedding planners.",
    "A centred serif masthead with a gold rule: quiet luxury.",
    { accent: "#8A6A1F", paper: "#FFFDF8" }, 2),
  entry("heritage", "Heritage", "elegant", "centered", "premium",
    "Law chambers, notaries, heritage brands.",
    "A double frame round the page and a burgundy serif title: formal and timeless.",
    { accent: "#7A1F2B", ornament: "double-frame" }),
  entry("ivory", "Ivory", "elegant", "centered", "premium",
    "Bridal, couture and fine-dining businesses.",
    "Warm ivory paper, soft taupe ink and spaced capitals.",
    { accent: "#7A6650", paper: "#FBF7EF", ink: "#2B2620", muted: "#635A4E" }),
  entry("atelier-noir", "Atelier Noir", "elegant", "centered", "premium",
    "Fashion labels, galleries, high-end studios.",
    "Black serif title and a black totals band: a stark, couture look.",
    { accent: "#111111", totals: "band", ornament: "rule" }, 10),

  // ── Compact receipt ─────────────────────────────────────────────────────────────────────────────────
  entry("ledger-receipt", "Ledger Receipt", "receipt", "receipt", "free",
    "Shops, pharmacies, kiosks that issue many small bills.",
    "Dense mono figures and dotted totals: many lines per page, very low ink.",
    { accent: "#1c1b1f", muted: "#55595f" }),
  entry("thermal", "Thermal", "receipt", "receipt", "premium",
    "Cafés, mobile shops, repair counters.",
    "A till-slip look with a dashed tear line and a boxed grand total.",
    { accent: "#0F172A", totals: "box", ornament: "dots" }),
  entry("kiosk", "Kiosk", "receipt", "receipt", "premium",
    "Market stalls and wholesale counters with long item lists.",
    "Receipt density with a teal accent and numbered lines for quick checking.",
    { accent: "#0E7490", table: "zebra", font: "geist" }),

  // ── Creative / agency ───────────────────────────────────────────────────────────────────────────────
  entry("prism", "Prism", "creative", "angled", "premium",
    "Creative agencies, video and photo studios.",
    "Two overlapping angled shapes in violet and magenta: playful but organised.",
    { accent: "#6D28D9", accent2: "#DB2777" }, 4),
  entry("agency-slash", "Agency Slash", "creative", "angled", "premium",
    "Marketing and branding agencies.",
    "A single bold slash of electric blue across the corner.",
    { accent: "#1D4ED8", accent2: "#0EA5E9" }),
  entry("terracotta", "Terracotta", "creative", "angled", "premium",
    "Craft studios, potters, cafés with character.",
    "Earthy terracotta and sage on warm paper.",
    { accent: "#B4532A", accent2: "#6B8F71", paper: "#FFFCF7" }),
  entry("lagoon", "Lagoon", "creative", "angled", "premium",
    "Travel agents, tour operators, resorts.",
    "Sea teal and sand angles, with a band total.",
    { accent: "#0E7C86", accent2: "#E9B872" }),

  // ── Tax-forward ─────────────────────────────────────────────────────────────────────────────────────
  entry("tax-simple", "Tax Simple", "tax", "tax", "free",
    "Any registered business that must show tax clearly (GST, VAT, sales tax).",
    "Tax column always shown and a tax summary by rate; charcoal, low ink.",
    { accent: "#374151", tableHead: "tint" }),
  entry("gst-ready", "GST Ready", "tax", "tax", "premium",
    "GST-registered traders in India, Malaysia, Pakistan (sales tax) and beyond.",
    "Tax id under the business name, a rate-by-rate tax summary and a strong grand total.",
    { accent: "#1E40AF" }, 5),
  entry("vat-pro", "VAT Pro", "tax", "tax", "premium",
    "VAT-registered companies in Africa, the Gulf and Europe.",
    "A green VAT summary block and boxed table: audit-friendly.",
    { accent: "#15803D", table: "lines" }),

  // ── Bilingual-friendly / RTL-first ──────────────────────────────────────────────────────────────────
  entry("noor", "Noor", "bilingual", "centered", "premium",
    "Arabic, Urdu and Farsi documents, and bilingual businesses in the Gulf.",
    "Symmetric layout that mirrors perfectly right to left; a teal-and-gold rule.",
    { accent: "#0F5E5A", font: "sans", headingFont: "sans", numberFont: "sans", titleWeight: 800, titleTracking: 0.06 }),
  entry("bilingual-duo", "Bilingual Duo", "bilingual", "cards", "premium",
    "Businesses that invoice in two languages (French/English, Arabic/English).",
    "Two equal party cards and a meta strip: nothing depends on reading direction.",
    { accent: "#0F766E", radius: 6, font: "sans" }),

  // ── Logo-forward ────────────────────────────────────────────────────────────────────────────────────
  entry("logo-stage", "Logo Stage", "logo", "banner", "premium",
    "Brands whose logo is their identity: salons, cafés, schools.",
    "A white band that puts the logo centre stage, with a thin colour rule under it.",
    { accent: "#0D4DC0", headerBg: "#ffffff", logoSize: 96 }),
  entry("brand-mark", "Brand Mark", "logo", "split", "premium",
    "Companies with a strong mark and long legal names.",
    "A large logo beside the business name, title set small and precise.",
    { accent: "#B91C1C", logoSize: 92, titleSize: 34, titleWeight: 700 }),

  // ── Dark header ─────────────────────────────────────────────────────────────────────────────────────
  entry("midnight", "Midnight", "dark", "banner", "premium",
    "Tech companies, studios, night-economy businesses.",
    "A near-black band with a cyan accent: dramatic on screen, still clean on paper.",
    { accent: "#0891B2", headerBg: "#0B1220", totals: "ladder" }),
  entry("carbon", "Carbon", "dark", "hero", "premium",
    "Car dealers, gyms, premium trades.",
    "A carbon-black amount block with a lime-green due line.",
    { accent: "#3F6212", headerBg: "#18181B", radius: 0 }),

  // ── Two-column ──────────────────────────────────────────────────────────────────────────────────────
  entry("paper-cards", "Paper Cards", "two-column", "cards", "premium",
    "Service businesses with long client details.",
    "From and Bill To as soft cards side by side, a meta strip and a boxed total.",
    { accent: "#2563EB" }),
  entry("mint-cards", "Mint Cards", "two-column", "cards", "premium",
    "Wellness, education, tutoring.",
    "Mint cards, rounded corners and zebra rows: gentle and clear.",
    { accent: "#0D9488", radius: 12 }),
  entry("graphite-cards", "Graphite Cards", "two-column", "cards", "premium",
    "IT services and wholesalers.",
    "Graphite cards and a sharp table: dense information, neat columns.",
    { accent: "#3F3F46", radius: 2, table: "lines" }),

  // ── Sidebar ─────────────────────────────────────────────────────────────────────────────────────────
  entry("slate-rail", "Slate Rail", "sidebar", "sidebar", "premium",
    "Consultants and agencies with a lot of contact detail.",
    "A slate column holds sender, client and dates; the items get a clean page of their own.",
    { accent: "#334155", headerBg: "#1E293B" }),
  entry("emerald-column", "Emerald Column", "sidebar", "sidebar", "premium",
    "Green businesses, landscapers, organic shops.",
    "An emerald column with white type and a soft tinted table head.",
    { accent: "#047857", headerBg: "#065F46" }),
  entry("plum-rail", "Plum Rail", "sidebar", "sidebar", "premium",
    "Beauty, fashion and lifestyle brands.",
    "A plum column and rounded totals: refined and personal.",
    { accent: "#7E22CE", headerBg: "#581C87", radius: 10 }),
  entry("sand-sidebar", "Sand Sidebar", "sidebar", "sidebar", "premium",
    "Real estate, hospitality, architecture.",
    "A light sand column with dark text: elegant and very print-friendly.",
    { accent: "#92400E", headerBg: "#F5EBDD", font: "sans" }),

  // ── Reserved: the customer's own design (he will send the logo and the invoice) ─────────────────────
  {
    id: "customer-inspired-01",
    name: "Customer design (reserved)",
    family: "logo",
    layoutId: "banner",
    tier: "premium",
    forWho: "Reserved for the template inspired by the customer's invoice the owner will send.",
    reason: "Slot kept so the catalogue order and ids do not move when it arrives.",
    reserved: true,
  },
];

export const TEMPLATE_BY_ID: Record<string, TemplateEntry> = Object.fromEntries(CATALOGUE.map((e) => [e.id, e]));

/** Templates that draw something (the reserved slot does not). */
export const RENDERABLE = CATALOGUE.filter((e) => !e.reserved);
