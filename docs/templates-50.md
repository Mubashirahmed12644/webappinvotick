# 56 invoice templates — catalogue, renderer, audit (branch `feat/templates-50`, 2026-12-21)

Not pushed, not deployed, nothing in the app repo. Base: `gitlab/main` c2e13e5.

## What there is

| | |
|---|---|
| Catalogue entries | **57**: 10 of today's templates + 46 new + 1 reserved slot (`customer-inspired-01`, for the customer's logo invoice) |
| Renderable templates | **56** |
| Layout engines | **11** new (`banner`, `split`, `sidebar`, `centered`, `receipt`, `hero`, `cards`, `grid`, `tax`, `angled`, `minimal`) + today's (`legacy`) |
| Families | 13 + today's ten |
| Tier (suggested) | **15 free** (today's 10 + 5 new low-ink ones), **41 premium** (+ the reserved slot) |

Files: `src/lib/invoice-templates/{types,catalogue,resolve,colors}.ts`, `src/components/invoice/TemplateDocument.tsx`.
A template is **data**: `{ id, name, family, layoutId, tier, forWho, reason, tokens }`. Tokens are colours, fonts,
title style, label case, table style, totals style, corner radius, ornament, serial column, blank rows, logo size.
A server can send a whole new spec (`templateSpec`) for an existing engine: new design, no app release.

| Family | n | Templates (free marked) |
|---|---|---|
| Today's ten | 10 | Classic Professional, Modern Minimal, Corporate Blue, Creative Green, Elegant Brown, Simple White, Modern Gray, Navy Blue, Warm Orange, Burgundy Red (all free, look unchanged) |
| Classic | 3 | Clean Split (free), Harbour, Boardroom |
| Modern minimal | 5 | Plain Paper (free), Whisper, Swiss Grid, Hairline, Studio |
| Bold | 5 | Amount First, Bold Indigo, Sunrise, Saffron Band, Coral Band |
| Trades and services | 6 | Tradesman (free), Workshop, Volt, Builder, Solar, Pharmacy Clean |
| Elegant | 4 | Maison, Heritage, Ivory, Atelier Noir |
| Receipt | 3 | Ledger Receipt (free), Thermal, Kiosk |
| Creative | 4 | Prism, Agency Slash, Terracotta, Lagoon |
| Tax ready | 3 | Tax Simple (free), GST Ready, VAT Pro |
| Bilingual | 2 | Noor, Bilingual Duo |
| Logo first | 3 | Logo Stage, Brand Mark, reserved customer slot |
| Dark header | 2 | Midnight, Carbon |
| Cards | 3 | Paper Cards, Mint Cards, Graphite Cards |
| Sidebar | 4 | Slate Rail, Emerald Column, Plum Rail, Sand Sidebar |

**Free / premium reasoning.** Free keeps everything a user has today plus one clean low-ink choice in the families a
first-time user looks for (classic, minimal, trades, receipt, tax), so nobody's first real invoice (G1) waits on a
paywall. Premium is what a business pays for to look established: brand colour bands, elegant serif layouts, dark
headers, sidebars, bilingual and tax-detail layouts.

## Density

`templateDensity` = `compact` | `normal` | `large` (absent = normal). Text × 0.90 / 1 / 1.14; spacing × 0.72 / 1 / 1.12.
Nothing is ever drawn below 9 px: money and ids shrink to fit their box (never wrap, never cut) down to 9 px, then cell
padding tightens, then the description column gives up width.

## Multi-page rules (new templates)

- Page 1 has the full header; later pages a **compact continuation header** (logo, business name, "Invoice", number).
- Rows are measured one by one and never split; page 1 and later pages are measured separately (`paginate-rows.ts`
  gains optional `laterRoom*`; absent = old behaviour).
- **Totals only on the last page**, never split; the summary (payment instructions, terms) sits beside the totals
  and may be taller than them, up to a cap; what still does not fit moves below, never cut.
- Column widths come from **all** lines, so every page has the same columns. Page numbers stay as today.
- Stamp and signature: a saved position always wins. With none, a new template puts each in the nearest spot that
  covers no text, table, totals or summary; on a full page, the least-covered spot. Positions are fractions of the
  sheet, so they stay valid on every page size.

## Data fields added (additive; absent = today's rendering)

| Web `InvoiceRenderData` | Kotlin `InvoiceSnapshot` (to add — not edited) |
|---|---|
| `templateKey?: string` | `templateKey: String? = null` |
| `templateDensity?: string` | `templateDensity: String? = null` |
| `templateTokens?: Partial<TemplateTokens>` | `templateTokens: JsonObject? = null` |
| `templateSpec?: Partial<TemplateEntry>` | `templateSpec: JsonObject? = null` |
| `taxBreakdown?: {rate, taxable, tax, name?}[]` | `taxBreakdown: List<TaxLine>? = null` (computed by the app) |
| `business.taxId?: string` | `business.taxId: String? = null` |

## The audit (`scripts/template-audit/`)

`node scripts/template-audit/run.mjs` builds the offline bundle (the same `A4PagedFrame` + `InvoiceDocument`), opens it
in headless Chrome and, for every case, reads the laid-out page. Report: `docs/template-audit/report.json`.

- Matrix: 46 new templates × 3 densities × {1, 6, 25, 70 lines} × 4 profiles, + one estimate each; today's ten at
  normal density. Profiles: **plain** (no logo, no extras), **full** (logo, discount, tax, shipping, part-paid,
  stamp, signature, long notes, payment instructions and five clauses of terms), **rtl** (Arabic, SAR),
  **stress** (very long names and e-mails, a 12-digit amount, Nigerian naira, generated logo).
- Checks: text off the page / into the footer / clipped by a box / outside its own box; overlapping text; text over
  the logo; money wrapped or cut; every line shown exactly once, in order, whole on one page; totals once, whole;
  blocks whole; stamp and signature on the sheet; contrast ≥ 4.5:1 (3:1 large); text ≥ 9 px; 20 px side margins;
  page count sane.
- **Self-test first:** it plants four defects (pale text, 7 px text, overlapping rows, cut money) and stops if any is
  missed.

| Run | New-template cases | Failed |
|---|---|---|
| First (normal density only) | 414 | **110** (contrast, 8.6 px ids, 7 px sidebar tables, false logo hits) |
| First full matrix | 2,254 | **64** (sidebar margins at compact) |
| Final | 2,254 | **0** |

**Accepted residuals.** Today's ten fail **40 of 170** cases, all in the stress profile: a 12-digit amount runs into
the discount column and a very long e-mail runs out of its box. That is today's look, which this work may not change;
the new templates handle the same data. Not audited: Devanagari, Thai and Chinese scripts (fallback fonts only),
real photos as logos, and a phone's real WebView (Chrome only).

The existing 17 render checks (`scripts/checks/run-*.mjs`, including the English golden and paged rows), `npm test`
(214/214) and `tsc` pass. `eslint` on the touched files shows only two errors that are already on `gitlab/main`.

## Fonts

| Font | Licence | Source | Size |
|---|---|---|---|
| Geist | SIL Open Font License 1.1 (Vercel) | copied from the installed `next` package | 28 KB woff2 |
| Geist Mono | SIL Open Font License 1.1 (Vercel) | same | 31 KB woff2 |

Both are inlined in the offline bundle (`renderer/fonts/`) and served from `public/fonts/` on the web. Serif templates
use the phone's own serif (Noto Serif on Android, Georgia elsewhere); no file added. Nothing was downloaded.

## What the app needs before this ships

1. **Snapshot:** the six fields above in `InvoiceSnapshot` + `InvoiceSnapshotMapper`; store the choice in the
   invoice's presentation JSON (`templateKey`, `templateDensity`, colour → `templateTokens.accent`), never a column.
2. **Bundle:** `npx vite build --config renderer/vite.config.ts`, copy `dist` into the app's assets, and deploy the
   web at the same time (invariant 1). Old shared links stay as they were (frozen snapshots).
3. **Picker:** thumbnails grouped by family, a compact / normal / large switch, and the catalogue either bundled
   (`catalogue.ts` as JSON) or served by the backend so new specs need no release.
4. **Premium:** premium templates open the paywall with a new `entry` value through the existing PaywallEntry; free
   users can preview every template on their own data.
5. **Events:** `template_id` and `layout_id` (and `density`) as parameters on the existing save and share events,
   plus the picker's own taps; a panel section measuring picks, premium conversions from the picker, and shares per
   template (the "not done until the panel measures it" rule, `docs/measurement-definition-of-done.md`).
6. **Verify on a phone** at font scale 1.5 and in the Android WebView; port to iOS.

**Estimate:** 8–12 working days (snapshot + mapper 1, picker 3, catalogue delivery 1–2, paywall 1, events + panel 2,
device checks + iOS 1–2).
