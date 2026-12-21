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

- Echo / Typeset: the ghost word behind the title reads as "OICE" (the front title hides the start of it). By design, but it may look like a bug.
- Terminal: on very long business names the name runs over the barcode art (still readable).
- Rosette: the guilloche art is slightly off-centre behind the crest.
- Cell / Brick / Mohar / Pennant: busy art blocks beside small text; contrast passes the audit, taste is the owner's call.
- 12-line invoices put the last row + totals alone on page 2 in all designs (the summary travels with the last row by rule), so page 2 is mostly empty.
- Lint: two existing `set-state-in-effect` errors in `A4PagedFrame.tsx` (lines ~861 and ~864) are old code, not from this change.
- Not checked on a real phone or in the app's WebView, only desktop headless Chrome. The legacy (non-composed) templates were not re-audited here; the audit's RTL profile was part of the 3,050 cases.

## Remaining code work (NOT done here)

1. Rebuild the offline bundle: `npx vite build --config renderer/vite.config.ts` and copy `dist` into the app's assets.
2. Deploy the web with the same commit (offline and online HTML must change together).
3. Picker wiring in the app (the 50 designs are not yet selectable there).
4. Shared-invoice snapshots are frozen: old links do not pick up the new layout until re-shared.
