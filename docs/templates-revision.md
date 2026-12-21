# Advanced templates, revision 1 (2026-12-21)

Owner's request: check all 50 advanced designs one by one; several top headers were much taller than they should be, and other small faults
get corrected per design. Branch `feat/templates-advanced`, local only (nothing pushed, no Remote Config).

## Numbers (headless Chrome, the real web renderer)

| | Before | After |
|:--|--:|--:|
| Typical header (3-line invoice), average of 50 | 210 px | 180 px |
| Tallest typical header | 316 px (28%: Nocturne, Obsidian, Eclipse, Rosette, Laurel) | 241 px (21%, the dark heroes) |
| Tallest header with very long business/client names | 336 px | 241 px |
| Designs whose 3-line invoice spilled onto page 2 | 7 (Meridian, Slipstream, Bookmark, Obsidian, Bauhaus, Mohar, Stationer) | 0 |
| Stamp/signature sitting on text, S+M+L scenarios, 50 designs | 64 | 0 |
| `structure.mjs` (no two templates share a structure) | 50 distinct | 50 distinct |
| Full audit, `run.mjs --layout compose` | not re-run on this revision | 3,050 cases, 0 failed (see "How the audit was run") |

Per-design before/after (header, pages, overlaps): `docs/template-audit/revision-checklist.md`.

## What changed

| Area | Fault | Fix |
|:--|:--|:--|
| Header height, all 20 header kinds | top padding and art/title/logo sizes too generous | shared top padding 18 px (12 px for spine); per-kind padding, title and art sizes cut. Normal headers now <= 211 px (Bookmark/Pennant 200, Rosette/Laurel 206), dark heroes 241 px |
| Rail bodies (Meridian, Slipstream, Bookmark, Obsidian, Bauhaus, Mohar, Stationer) | terms and totals stacked inside the narrow rail column, 300 px taller | one full-width summary row (terms left, totals right) under the rail + table; 3-line invoices stay on one page |
| Stamp / signature | placed over the terms text on dense pages; placed before the terms text had finished fitting | text gets 6 px of air; a second "text only" pass runs when no spot is clear of whole blocks; placement re-runs when a summary block changes size (`A4PagedFrame.tsx`) |
| `rule2` body (Gazette, Broadsheet, Catalogue, Bubble) | right half of the parties row empty | seller on the right with a thin vertical rule |
| Donut totals (Laurel, Folio, Eclipse) | ring hung above the balance box at a fixed offset and landed on the last table amount | ring sits inside the balance row, left of its label |
| Orb header (Orbit, Bubble) | circle too big, long invoice number ran into the right margin (audit `margin` failure) | 300 px circle, narrower title/number box |
| Ticker header (Terminal, Fintech) | long business name wrapped to three lines | name size 26 |
| Crest header (Rosette, Laurel) | decorative art ran through the business name | art box cut to 64 px high, logo ring 54 px |
| Modular (Bauhaus, Brick, Cell), Echo (Echo, Typeset) | tallest of the normal headers (255 / 273 px) | 189 px and 188 px |

## How the audit was run (honest)

The one-shot full run hung at case ~2,800 of 3,050 (the same transient hang seen once earlier on a different template; a re-run of the same
cases passed). So the audit was run in 5 groups of 10 designs, each with a time guard: 3,050 cases, first pass 8 failures (Orbit and Bubble,
large density, stress profile: invoice number 7 px into the right margin). Fixed, then Orbit + Bubble (122 cases) and Rosette + Laurel
(122 cases, after the crest change) were re-run: 0 failures. The other 46 designs' code paths were not touched after their group ran.
The self-test (4 planted defects caught) passed on every run. The cause of the transient hang is not found.

## Still weak (what I saw in the sheets)

- Rosette: the guilloche art is slightly off-centre behind the crest.
- Echo / Typeset: the ghost word is now drawn whole, under the title (it is very faint on purpose).
- Cell / Brick / Mohar / Pennant: busy art blocks beside small text; contrast passes the audit, taste is the owner's call.
- 12-line invoices put the last row + totals alone on page 2 in all designs (the summary travels with the last row by rule), so page 2 is mostly empty.
- Lint: two existing `set-state-in-effect` errors in `A4PagedFrame.tsx` (lines ~861 and ~864) are old code, not from this change.
- Not checked on a real phone or in the app's WebView, only desktop headless Chrome. The legacy (non-composed) templates were not re-audited here; the audit's RTL profile was part of the 3,050 cases.

## Revision 1b (2026-12-21, strip assets)

| Design | Fault | Fix |
|:--|:--|:--|
| Echo, Typeset | ghost word read "OICE" (the front title covered "INV") | ghost sits under the title, whole, size 104 |
| Terminal (and Fintech, same header) | barcode art ran under the business name | art 130 px wide, name block keeps 146 px clear at the end edge |
| Rosette, Laurel | header 206 px, 4 px over target | top padding 14 -> 10 |

Re-audit of Terminal, Fintech, Echo, Typeset, Rosette, Laurel (all densities, line counts and content profiles incl. RTL and stress): 366 cases, 0 failed. `structure.mjs`: 50 distinct.
The other 44 designs' code paths were not touched. No design is held (`hold` is absent from the manifest). All 50 are `premium: true`.
Strip assets: `docs/template-audit/strip-manifest.json` (id, name, premium, order, group, score; best first by `scoreOf`) and `thumbs/<id>.webp`
(240x340, WebP q75, all under 15 KB), made by `node scripts/template-audit/strip-assets.mjs`.

## How the app selects a new design

**Field and value.** The app sends one thing: the document's presentation JSON holds `templateKey`, and the snapshot carries it as
`InvoiceSnapshot.templateKey` (web: `InvoiceRenderData.templateKey`, `src/lib/data.ts`). The value is the design's catalogue id, exactly as in
`strip-manifest.json` `id` (for example `"mihrab"`, `"echoname"`). The web resolves it with `resolveTemplate()` (`src/lib/invoice-templates/resolve.ts`):
`TEMPLATE_BY_ID[templateKey]`; a legacy look has no `templateKey` (null / absent) and draws with today's renderer, byte for byte. An unknown key
also falls back to today's renderer, so a build that does not know a design never shows a blank page.

**New snapshot field needed? No** for choosing the design: `templateKey` already exists on both sides (app `InvoiceSnapshotMapper.kt`
`templateKey`, web `data.ts`). Nothing else has to be sent for the 50 designs to draw.

**Two optional fields that are NOT in the app's snapshot yet** (add on both sides only if wanted; the web side already reads them):
- `templateTokens` (e.g. `{ "accent": "#RRGGBB" }`): lets the user's own colour replace the design's default accent. Today a new design always draws in
  its own default accent, because the composing engine reads `templateTokens.accent`, not the invoice's `color`. Colour customisation therefore needs
  this field on the app's `InvoiceSnapshot` (web needs nothing).
- `templateDensity` (`compact|normal|large`): absent = `normal`.

**What must ship together.** (1) the offline bundle (`renderer/dist-staging/invoice-renderer.html`, copied into the app's `invoice-renderer.html`
assets, Android and the iOS copy), (2) the web deploy of the same commit (online preview, `/i/{token}`, `/embed/render`), (3) the app build that offers the
designs. A design chosen on a build whose bundle lacks it draws as the legacy look; a web without it does the same on the share link.

**Frozen links.** A shared link's snapshot is captured at share time: links shared before the web deploy keep their old look and a design chosen
afterwards only shows on a link shared (or re-shared) after the deploy. Saved invoices keep their stored `templateKey` and draw with it on every surface.

## Remaining code work (NOT done here)

1. Offline bundle rebuilt and staged in `renderer/dist-staging/` (not copied into the app): copy it to the app's assets.
2. Deploy the web with the same commit (offline and online HTML must change together).
3. Picker wiring in the app (the 50 designs are not yet selectable there).
4. Shared-invoice snapshots are frozen: old links do not pick up the new layout until re-shared.

## Legacy looks: the logo is a circle too (2026-12-21)

The owner's rule is "the primary logo in every header is a circle; a square is something the user would apply himself". The 50 new designs got it first (9f6c4d2); the ten legacy looks (`InvoiceDocument.tsx`) now follow, through the same two shared pieces:
`GeneratedLogo round` (the app's initials mark) and `UploadedLogo` (an uploaded picture held whole in a round box, never cropped to fill). No square option exists in the presentation JSON, so none is honoured.

* Before: legacy generated mark = square tile 109x109; uploaded picture = unclipped `<img>` up to 112 px tall.
* After: both a circle 109x109 (`node scripts/template-audit/logos.mjs --legacy`). A wide wordmark now sits whole inside the circle, so it is smaller than before.
* Legacy audit, same bundle before and after: 170 cases, 40 failed, the same 40 (out-of-box 1,010, overlap 40): not one more. Paged-rows guard: 314 documents OK. Structure: 50 distinct.
* The footer's own-logo tile (the "own footer" band at the page bottom) is not the primary header logo and is unchanged.
* The english-golden files (`scripts/checks/golden`) were rewritten once: the only difference is the print paper-frame CSS added in f134235 (14 lines in each `paged`/`share` file; the bare `document` files, which carry no logo, are unchanged). They had been failing since f134235.
* Already-saved invoices with a legacy look show the circle logo when reopened or re-exported in the app; share links already sent stay frozen until re-shared.
