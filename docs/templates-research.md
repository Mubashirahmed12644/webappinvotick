# Invoice templates, second attempt: research, verdicts and the advanced set

Branch `feat/templates-advanced` (from `feat/templates-50`). Nothing pushed, nothing deployed, no Remote Config, no app change.
Colour is **not** a design variable in this set: every template takes the user's own accent colour and derives its second colour,
its art colours and its tints from that one value.

## 1. Numbers

| | |
|:--|:--|
| Sources actually opened (page read) | 17 (+ 1 opened and discarded as irrelevant, the HubSpot home page) |
| Search queries run (result lists only) | 7 |
| Sources that refused or failed | 9 (listed in section 2) |
| Previous templates judged | 46: keep 4, rework 12, drop 30 |
| New templates | 50, all structurally unique (section 7) |
| Of the 50 | 13 suggested Free, 37 suggested Premium (section 4) |
| Audit (headless Chrome, the app's own bundle) | 3,050 cases on the 50 new templates (3 densities x 1/6/25/70 lines x plain/full/Arabic/stress text, estimates, and 6 stress accent colours: yellow, sky blue, near-black, red, teal, orange). Self-test of 4 planted defects: all caught. First full run: 68 failed; after fixes 12 failed (3 templates, compact density, long invoice number); those 3 were fixed and re-run: 183 cases, 0 failed. The whole 3,050 were **not** re-run in one piece after the last fix. |

## 2. Sources

Benchmark is the market (invoice apps, paid template markets, design writing), not Invotick's own ten templates.
Every row below was opened and read in this session; the right column is the one thing I took from it.

| # | Source | What I learned |
|--:|:--|:--|
| 1 | https://docs.stripe.com/invoicing/customize | The market leader lets the account owner set one brand colour, a logo and an icon, applied to invoice PDFs: colour belongs to the user, not to a template. |
| 2 | https://invoiceninja.com/?p=885 | Invoice Ninja ships 11 designs: 4 free (Plain, Clean, Bold, Modern) and 7 paid (Business, Calm, Creative, Elegant, Hipster, Playful, Tech). Paid ones are named for a personality, not a colour. Primary and secondary colour and font are user settings. "Plain" is sold as printing well in black and white. |
| 3 | https://invoicequickly.com/guides/invoice-design-guide | Hierarchy: total due and due date first, parties and number next, lines and notes last. One or two type families, totals never smaller than body text. Contrast at least 4.5:1. Right-align amounts, constant decimals. One payment block. |
| 4 | https://blog.hubspot.com/marketing/invoice-samples | Best samples: logo in a predictable corner, one accent colour, split sections for contact and payment, amount due the largest element (large type or a banner). |
| 5 | https://www.adobe.com/express/discover/how-to/invoice | Adobe's own advice: minimal, plenty of whitespace, brand colour sparingly, avoid decoration that distracts. This is the counter-weight to "advanced art": art must stay out of the reading area. |
| 6 | https://practicaltypography.com/tables.html | Table design (Butterick): start with no borders and add back only the rules that help; add cell padding before adding lines. |
| 7 | https://practicaltypography.com/alternate-figures.html | Use tabular (fixed-width) figures in columns of numbers so digits line up. |
| 8 | https://practicaltypography.com/line-spacing.html | Line spacing 120 to 145 % of the font size. |
| 9 | https://www.smashingmagazine.com/2009/11/05/invoice-like-a-pro/ | Old (2009) article: brand the invoice, keep spacing consistent, check the details. Little design content; low weight. |
| 10 | https://www.waveapps.com/invoice-templates | Wave sells "flexible layouts" and one "elegantly designed" option: the free-tool market is one or two looks, not a catalogue. |
| 11 | https://www.zoho.com/invoice/templates/ | Zoho: logo, signature, custom font colour, editable labels, customer's language, a template per customer. So right-to-left and per-language labels are table stakes. |
| 12 | https://creativemarket.com/deviserpark/2636577-Invoice | Paid market listing: A4 with bleed, CMYK, 300 dpi, a free font (Raleway), sold in two colour versions for 14 USD. The market sells recolours as separate products; the owner rejected that, so colour here is the user's. |
| 13 | https://elements.envato.com/creative-geometric-invoice-F4E2YYJ | Envato Elements: layered vector Illustrator template, A4 with bleed, CMYK, "print-ready". Art is vector, not photo. |
| 14 | https://elements.envato.com/fancy-bold-food-invoice-E8M2KT4 | Same pattern (layered AI/EPS, free fonts, print-ready); a themed template per trade (food). |
| 15 | https://elements.envato.com/urban-style-invoice-MVJSDKC | Same pattern again; confirms the paid market is mostly one structure per file with art in the header. |
| 16 | https://elements.envato.com/professional-invoice-template-with-teal-header-9ZYBE6J | The "teal header" standard invoice: the baseline everyone sells (band, table, totals). That is the structure Aurora starts from and has to beat. |
| 17 | https://invoice-generator.com/ | The most-used free tool is a form with a plain table and total fields: the floor, not the target. |

Search queries run (I read the result lists, then fetched the pages above): "Envato GraphicRiver invoice template best selling print ready";
"invoice design best practices layout hierarchy typography whitespace"; "Stripe invoice customization branding accent color logo PDF invoice template";
"Invoice Ninja invoice designs Clean Modern Bold Plain Playful Business layouts"; "Xero invoice branding themes customise layout logo header colour";
"Template.net invoice templates premium Adobe Stock invoice template vector design what buyers want".

**Sources that failed or refused (not used, nothing invented from them):** Canva invoice design guide (403), SitePoint "design an invoice" (403),
FreshBooks templates (403), Shutterstock 25 invoice examples (403), Billdu templates (403), Invoice Simple templates (403),
invoiceninja.github.io designs page (404), QuickBooks customise-invoices help article (404), Square invoice design article (404).
Xero and Template.net were only searched, never opened.

**What I could not get:** sales or download rankings for any template market. "Premium" below therefore means "costs a template maker
real design effort and shows it", scored by a checklist, not "sells best". Anyone who needs the second claim needs market data I do not have.

## 3. Principles (what I designed to)

1. **The amount due is the loudest thing on the page** (sources 3, 4). Three headers (the dark heroes: Nocturne, Obsidian, Eclipse) print the balance due inside the header; every totals treatment sets the balance due as its biggest line.
2. **Colour is the user's** (sources 1, 2, 12). One accent token; the engine derives the zone, the second colour, the art colours and the tints. Colour variants are not templates.
3. **A mid-tone accent must still be readable.** Any colour that carries text is deepened until it clears 4.6:1 (white or ink), so sky blue, orange or yellow work. Audited with six stress colours.
4. **Decoration stays out of the reading area** (source 5). Art lives in header zones, margins and corners, fades out, and is marked `data-layer` so the audit never counts it as content.
5. **Table: rules only where they help** (source 6). Seven table treatments are used (lines, zebra, dotted, ticks, pills, cols, boxed); none draws a full grid.
6. **Tabular figures for money** (source 7). Money uses fixed-width figures and never wraps or truncates; it shrinks to fit.
7. **Line spacing 120-145 %** (source 8). The shared text styles already run at 1.3-1.45; I did not change them.
8. **One or two type families** (source 3). Geist, plus a system serif or mono for a few; no downloaded fonts.
9. **Contrast 4.5:1 minimum** (source 3). Checked on 3,050 laid-out pages (full matrix, see section 1) from the actual DOM, not from the design.
10. **Logo in a predictable place and no bigger than the total** (sources 3, 4). It sits in the header zone, sized by `logoSize`.
11. **One payment block** (sources 3, 4). Payment instructions and terms always sit next to the totals, in one block.
12. **Right-to-left is a layout, not a translation** (source 11). Every header, body grid and art motif mirrors; the audit renders Arabic for each.
13. **Free is the quiet end, premium is the drawn end** (source 2). Invoice Ninja's free tier is the four simplest; here free means paper or tinted header, little ink, a lower checklist score.
14. **Print first** (sources 2, 12, 13). A4 at 794 x 1123, 20 px side margin minimum, nothing under 9 px, art light enough to print.

## 4. What makes a template "premium" (the checklist, and how Free/Premium is decided)

Each template gets 0-9 points, computed from its own structure by `scoreOf()` in `src/lib/invoice-templates/catalogue-advanced.ts`,
so the label cannot drift from the design:

| Point(s) | Test |
|:--|:--|
| 2 or 1 | Drawn art on a solid colour zone (2) or on paper / a tint (1) |
| 1 | A body grid other than the default three columns (rail, form, numbered, timeline, cards, centred, billhero, rule2) |
| 1 | A purpose-made totals treatment (anything but the stepped ladder) |
| 1 | Page furniture (frame, brackets, ruler, side tab, corners, gutter, top line, footer band) |
| 1 | A type pairing (serif or mono used with the sans) |
| 1 | A derived second colour (analogous, complementary, gold, ink) |
| 1 | Header carries the invoice number and dates itself (editorial, halves, ribbon, darkhero, ticker, layered, index, seal) |
| 1 | A hand-drawn header shape (spine, orb, arch, cut, crest) |

**Rule:** Free = the header block is paper or a pale tint (low ink, prints well) **and** score 6 or lower. Everything else = Premium.
Result: 13 Free, 37 Premium. Today's ten stay Free, so the app would offer 23 Free and 37 Premium. That is more premium-heavy than
Invoice Ninja (4 of 11 free); the split is a suggestion and the one number the owner may want to move, by changing the threshold in one line.

## 5. The earlier "more premium" set (dark, gold, serif)

What I looked at and what I found:

* **`/private/tmp/claude-501/s/393619380045/scratchpad/template-mockup/templates-carousel-v2.html`** (the "LK" table and its `paper()` renderer).
  This is the set he remembers. Nine looks: Classic, Clean, Field, Ledger, Block, Midnight, Studio, Poster, Builder, plus the legacy styles.
  The ones that were more premium: **Midnight** (navy `#0B1530` with a gold `#C8A24A` ring monogram and a gold diamond divider, serif),
  **Studio**, **Ledger**, **Builder**, **Block** and **Poster**. These are the references used: dark hero + gold accent became
  Nocturne, Eclipse and Obsidian (dark zone, `gold` palette option); the serif + gold crest became Rosette, Sealcraft, Mohar and Notary;
  the ledger look became Gazette and Broadsheet. Its png: `templates-carousel-v2-all.png`.
* **Git history** (`git log -- src/lib/invoice-templates`, other branches, `docs/`): nothing earlier. The first template code in the repository is
  this branch's ancestor `feat/templates-50`. So the earlier set exists only as that mockup file, never as shipped code.
* Not found: any other earlier set. If he means something else, I could not find it.

## 6. Verdict on the 46 previous new templates (harsh)

The 46 collapsed to **11 real structures** (split, minimal, hero, banner, grid, centred, receipt, angled, tax, cards, sidebar), each re-coloured 2 to 6 times.
That is the "one structure in 2-3 colours" he saw. Nothing from them is in the new catalogue as it was; the code of those layout engines is still in the repo
(`TemplateDocument.tsx`), only the catalogue no longer lists them.
"Keep" means: a functional idea worth offering, but it is **not** in this branch's catalogue of 50; it stays on `feat/templates-50` (green on the old audit) until he decides.
"Rework" means the idea survived inside a new template with a new structure.

| # | Previous template | Verdict | Reason |
|--:|:--|:--|:--|
| 1 | Clean Split | DROP | Today's Classic look redrawn; no idea of its own |
| 2 | Harbour | REWORK | Band + zebra + ladder is the market baseline (source 16). Now Aurora, with drawn waves |
| 3 | Boardroom | DROP | Clean Split with serif headings |
| 4 | Plain Paper | KEEP | Black-only, prints in greyscale; the market's free "Plain" (source 2) |
| 5 | Whisper | DROP | A light title on the minimal layout; the idea lives on in Folio |
| 6 | Swiss Grid | DROP | Minimal with a red rule |
| 7 | Hairline | DROP | Minimal with thin rules |
| 8 | Studio | DROP | Minimal with a mint accent |
| 9 | Amount First | REWORK | Right idea (principle 1), plain execution. Now Nocturne, Obsidian, Eclipse |
| 10 | Bold Indigo | DROP | Amount First recoloured with rounded corners |
| 11 | Sunrise | DROP | Amount First in amber |
| 12 | Saffron Band | DROP | A banner in another colour |
| 13 | Coral Band | DROP | A banner in a third colour |
| 14 | Tradesman | KEEP | Job-sheet grid, greyscale-safe, functional for trades |
| 15 | Workshop | DROP | Tradesman in orange |
| 16 | Volt | DROP | Tradesman in black and yellow |
| 17 | Builder | DROP | Tradesman in brick |
| 18 | Solar | DROP | Tradesman in green |
| 19 | Pharmacy Clean | DROP | Tradesman in clinical green |
| 20 | Maison | REWORK | Centred serif + gold rule was a good instinct, no art. Now Rosette |
| 21 | Heritage | REWORK | The double frame became page furniture; now Sealcraft and Mohar |
| 22 | Ivory | DROP | Maison on cream paper |
| 23 | Atelier Noir | REWORK | Stark black serif; now Notary and Gazette |
| 24 | Ledger Receipt | KEEP | Many lines per page, very low ink; no new template does this |
| 25 | Thermal | DROP | Receipt with a dashed line |
| 26 | Kiosk | DROP | Receipt with a teal accent |
| 27 | Prism | REWORK | Overlapping angles; now Duo and Slipstream |
| 28 | Agency Slash | REWORK | A corner slash; now Contour and Terrace (cut headers) |
| 29 | Terracotta | DROP | Angled in earth colours |
| 30 | Lagoon | DROP | Angled in sea colours |
| 31 | Tax Simple | KEEP | A tax summary by rate is functional, not decoration |
| 32 | GST Ready | REWORK (not done) | Same tax layout recoloured; needs a tax-by-rate block on the new engine, which I did not build |
| 33 | VAT Pro | DROP | Tax layout in green |
| 34 | Noor | REWORK | Mirrored teal-and-gold; now Mihrab, with Islamic star lattice art |
| 35 | Bilingual Duo | DROP | Two cards; the cards body exists in three new templates |
| 36 | Logo Stage | DROP | A white banner |
| 37 | Brand Mark | DROP | Split with a larger logo |
| 38 | Midnight | REWORK | Dark band, cyan. Now Nocturne (dark hero with rays) |
| 39 | Carbon | REWORK | Dark amount block; now Obsidian |
| 40 | Paper Cards | DROP | One structure (cards)... |
| 41 | Mint Cards | DROP | ...in mint |
| 42 | Graphite Cards | DROP | ...in graphite |
| 43 | Slate Rail | REWORK | A side column; now Archive (spine) and Meridian / Bauhaus / Stationer (rails) |
| 44 | Emerald Column | DROP | Slate Rail in green |
| 45 | Plum Rail | DROP | Slate Rail in plum |
| 46 | Sand Sidebar | DROP | Slate Rail in sand |

Tally: **keep 4** (Plain Paper, Tradesman, Ledger Receipt, Tax Simple), **rework 12**, **drop 30**.
Gap I am leaving open: the new engine has no receipt, no job-sheet and no tax-by-rate layout. Those four "keep" ideas are functional and should come back as a small "Practical" group.

## 7. The 50 and the proof that no two share a structure

Each template is one tuple of header (20 kinds) x body grid (10) x totals treatment (13) x art motif (50, drawn in SVG from the template's own colours) x furniture.
`node scripts/template-audit/structure.mjs` prints this table and fails the build if any two templates share header + body + totals, share an art motif,
or differ in fewer than 3 of the 4 structural dimensions (header, body, totals, art).
Result: 50 templates, 50 distinct triples, 50 distinct art motifs; the closest pair (Aurora / Meridian) still differs in 3 of 4.

| # | Name | id | Header | Body grid | Totals | Art | Furniture | Tier (score) |
|--:|:--|:--|:--|:--|:--|:--|:--|:--|
| 1 | Aurora | `aurora` | band | three | ladder | waves | none | premium (3/9) |
| 2 | Meridian | `meridian` | band | railstart | stack | skyline | footerband | premium (5/9) |
| 3 | Tideline | `tideline` | band | cards | tab | ribbons | none | premium (5/9) |
| 4 | Contour | `contour` | cut | numbered | giant | topo | topline | premium (6/9) |
| 5 | Slipstream | `slipstream` | cut | railend | split | flow | none | premium (6/9) |
| 6 | Terrace | `terrace` | cut | form | chips | lowpoly | none | premium (6/9) |
| 7 | Portico | `portico` | card | billhero | pill | halftone | none | premium (5/9) |
| 8 | Plateau | `plateau` | card | rule2 | ink | cubes | none | premium (4/9) |
| 9 | Linen | `linen` | card | timeline | double | weave | none | premium (6/9) |
| 10 | Archive | `archive` | spine | three | double | hexgrid | ruler | premium (6/9) |
| 11 | Marginalia | `marginalia` | spine | numbered | stub | mosaic | gutter | premium (7/9) |
| 12 | Rosette | `rosette` | crest | centred | stub | guilloche | frame | premium (7/9) |
| 13 | Laurel | `laurel` | crest | form | donut | vines | corners | premium (7/9) |
| 14 | Gazette | `gazette` | editorial | rule2 | double | spiro | none | free (6/9) |
| 15 | Broadsheet | `broadsheet` | editorial | timeline | panel | crosshatch | gutter | free (6/9) |
| 16 | Folio | `folio` | editorial | numbered | donut | bars | none | free (5/9) |
| 17 | Duo | `duo` | halves | cards | chips | chevrons | none | premium (6/9) |
| 18 | Facet | `facet` | halves | three | panel | hatch | none | premium (5/9) |
| 19 | Harbourside | `harbourside` | halves | centred | tab | seigaiha | none | premium (6/9) |
| 20 | Mihrab | `mihrab` | arch | form | panel | islamic | brackets | premium (8/9) |
| 21 | Rainbow Arch | `rainbow` | arch | three | pill | rainbow | none | premium (5/9) |
| 22 | Bookmark | `bookmark` | ribbon | railend | tab | mountains | none | premium (6/9) |
| 23 | Pennant | `pennant` | ribbon | billhero | dash | decofan | none | premium (6/9) |
| 24 | Pinline | `pinline` | strip | timeline | split | checker | footerband | free (5/9) |
| 25 | Quilt | `quilt` | strip | numbered | pill | plaid | none | premium (5/9) |
| 26 | Kilim | `kilim` | strip | three | chips | zigzag | sidetab | premium (5/9) |
| 27 | Nocturne | `nocturne` | darkhero | three | ink | sunburst | none | premium (5/9) |
| 28 | Obsidian | `obsidian` | darkhero | railstart | giant | circuit | none | premium (6/9) |
| 29 | Eclipse | `eclipse` | darkhero | cards | donut | rings | none | premium (6/9) |
| 30 | Orbit | `orbit` | orb | numbered | panel | starburst | none | premium (6/9) |
| 31 | Bubble | `bubble` | orb | rule2 | chips | bubbles | none | premium (6/9) |
| 32 | Dossier | `dossier` | folder | form | double | blueprint | frame | premium (5/9) |
| 33 | Index Tab | `indextab` | folder | three | stub | graph | ruler | free (3/9) |
| 34 | Terminal | `terminal` | ticker | three | dash | barcode | none | premium (5/9) |
| 35 | Fintech | `fintech` | ticker | cards | split | risingsun | none | premium (6/9) |
| 36 | Bauhaus | `bauhaus` | modular | railstart | ladder | bauhaus | none | premium (4/9) |
| 37 | Brick | `brick` | modular | form | tab | truchet | brackets | premium (6/9) |
| 38 | Cell | `cell` | modular | timeline | ink | stipple | none | free (4/9) |
| 39 | Stratum | `stratum` | layered | three | split | papercut | none | premium (5/9) |
| 40 | Parterre | `parterre` | layered | numbered | dash | petals | none | premium (7/9) |
| 41 | Catalogue | `catalogue` | index | rule2 | pill | mashrabiya | none | free (5/9) |
| 42 | Passport | `passport` | index | centred | ladder | sphere | corners | premium (6/9) |
| 43 | Docket | `docket` | index | cards | stub | capsules | none | free (4/9) |
| 44 | Echo | `echoname` | echo | three | giant | brush | none | free (3/9) |
| 45 | Typeset | `typeset` | echo | numbered | ink | sparkle | none | free (5/9) |
| 46 | Sealcraft | `sealcraft` | seal | form | split | scales | frame | premium (8/9) |
| 47 | Mohar | `mohar` | seal | railend | double | swirl | sidetab | premium (8/9) |
| 48 | Letterhead | `letterhead` | split-rule | three | stack | pinstripe | topline | free (3/9) |
| 49 | Notary | `notary` | split-rule | centred | ink | helix | none | free (5/9) |
| 50 | Stationer | `stationer` | split-rule | railstart | panel | confetti | none | free (4/9) |


Headers (20): band, cut, card, spine, crest, editorial, halves, arch, ribbon, strip, darkhero, orb, folder, ticker, modular, layered, index, echo, seal, split-rule.
Bodies (10): three columns, rail at start, rail at end, ruled form, numbered sections, centred, bill-to hero, timeline, two-column rule, cards.
Totals (13): ladder, ink block, pill, ticket stub, double rule, shaded panel, one giant balance, label tab, split, chips, dashed till, donut of paid share, centred stack.

Honest limit: 50 distinct tuples is not the same as 50 designs a customer would call different at a glance. Several share a header family (three cuts, three darkheroes,
three indexes) and differ by body, totals and art. I could not test that perception; the PNG sheets are how he judges it.

## 8. What I could not verify

* Rendering in the Android / iOS WebView: everything was drawn and checked in desktop headless Chrome only (the same renderer the app bundles, not the phone).
* Non-Latin scripts beyond Arabic and the Latin stress text: right-to-left is tested with Arabic content only.
* Real printing (paper, margins on a specific printer, greyscale): contrast and margins are measured on screen.
* Market sales data for any template (none available).
* The offline bundle copy into the app (`renderer/` build): not done, because no app repo change was allowed; the web and the bundle must change together before release (AGENTS.md invariant 1).
