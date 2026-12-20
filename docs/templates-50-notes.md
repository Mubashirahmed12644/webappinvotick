# Templates 50 — working notes (2026-12-21)

Running log of the decisions made while building `feat/templates-50`. The report is `docs/templates-50.md`.

- **Legacy safety by construction.** A document with no `templateKey` (every invoice and every shared snapshot that
  exists today) never reaches the new code: `resolveTemplate` returns null and `InvoiceDocument` takes its old path.
  The 17 existing render checks (`scripts/checks/run-*.mjs`, including the English golden) pass unchanged.
- **Today's ten are catalogue entries, not re-implementations.** `legacy-01`…`legacy-10` carry the seeder's
  template id, colour and header id, and render through the old path, so their look cannot drift.
- **Columns are sized from all the lines, not the page's lines,** so a multi-page table keeps one set of columns.
- **Tax per rate is shown only from `taxBreakdown`** computed by the app; without it the tax layout shows the rates
  as chips and one tax total. The renderer never computes money.
- **Zero rows hidden** (discount, tax, shipping, paid) in the new templates; the tax layout always shows tax.
- **Colour safety is computed, not chosen:** a fill that carries white text is deepened until white reads at 4.6:1;
  accent text is judged against the deepest accent tint it sits on. Found by the audit on Coral Band (4.16:1) and
  Mint Cards (4.17:1).
- **Nothing below 9 px.** Figures shrink to 9 px, then cell padding tightens, then the description gives up width.
  Found by the audit: sidebar tables went to 7 px with Disc and Tax columns on a narrow page.
- **Stamp / signature default spot (new templates only):** the first spot that covers no text and no table, totals
  or summary box, nearest the totals; on a page with no free spot, the least-covered one. A saved position always
  wins. Today's ten keep their own rule.
- **The audit checks itself first:** it plants four defects (contrast, 7 px text, overlapping rows, cut money) on a
  page and refuses to run if any is missed.
- **Generated-logo text is part of a picture** (SVG), so it is excluded from text checks; it was raising false
  "text over image" and contrast failures.
- **No font was downloaded.** Geist and Geist Mono come from the installed `next` package.
