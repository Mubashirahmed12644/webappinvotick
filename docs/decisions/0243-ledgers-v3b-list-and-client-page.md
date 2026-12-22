# 0243 — Ledgers: the owner's list (V3b) and client page (option C)

**Date:** 2026-12-02. **Owner's word:** "ab bohat acha ho gaya hy" (on the V3b list and the option C client page mockups).
**Built on:** `ledgers-1.5.6` `2819109bc`, branch `feat/ledger-v3b-client-c` (app repo, worktree `kaam/worktrees/invoice-kmp-app-ledger-v3b`).
**State:** built and tested on the Mac, **not pushed, not released, no Remote Config written.** (Addendum 2026-12-03 below: the client page body now defaults to the statement picture.) Everything sits behind the existing
`ledger_design_v2_enabled` (default off); the old look (V1) is untouched. Mockups: `mockups/ledgers-list-v3b-2026-12-02.html`,
`mockups/ledgers-client-page-2026-12-02.html`. Audit and first build: `ledgers-audit-2026-11-29.md`, `ledgers-implementation-report-2026-11-29.md`.

## The design as approved

**List (V3b).** A compact accounting-style receivables table, not cards.
- Top bar: the business's name is the title (the tab already says "Ledgers"), the currency as a small word, `+` to add a client. An arrow shows
  only where there is something to choose (more than one business; a currency the picker can change).
- ONE strip: **Billed** and **Received** small on the left (word left, figure right), **Balance** big on the right, its decimals the size of the
  rows' so the decimal points line up. No Overdue figure, no ring, no avatar, no Business tab, no total at the bottom. At a large font, or when
  the three do not fit, the strip stands up (Billed, Received, a rule, Balance) and the figures shrink; a figure is never cut or abbreviated.
- ONE line of search with the filter as a token inside it (its x clears it) and the sort next to the filter. Filter sheet: All, Overdue, Partly
  paid, Unpaid, Paid, **Advance (-)**, No invoices, each with its count; sort sheet: Highest balance, Most overdue, Name, Latest activity.
- One row per client, at least 48 dp: name (two lines at a large font), the day of the last entry, a short bar when part-paid, and the balance.
  Overdue is a red figure **and** a warning sign. An advance (the client overpaid) is a minus sign, never the word. A client with no real invoice
  shows a dash.
- The strip and the search leave on a scroll down and return on the first scroll up (by design). A new filter, search or sort brings them back.
- Loading: the shape of the page with grey bars, never a zero. Failure: "Could not load" with Retry. No match: "Show all clients".

**Client page (option C).** Top bar: back, the client's name (tap opens the client switcher), Edit, and **ONE paper icon** that opens the existing
statement preview (Share / Print / Download) for the **same period**. Under the top bar: the strip (Billed, Received, Balance; plus an **Opening**
line when entries exist before the period), a thin period bar (calendar + the real dates + arrow; "12/40" when the period hides rows), then the
two-line rows: day, document number and the running balance; the second line is a picture, `+Rs…` for a bill or `-Rs…` for a payment. Tap a row
opens the invoice or the payment slip as before. Period menu: **All time** (default, every opening), This month, Last month, Last 3 months, This
year, Custom (the app's own date-range picker). The choice moves the strip, the rows and the PDF together.

## What I chose where the mockup was silent

1. **The Total (Balance) definition.** The old overview "Outstanding" (`OverallClientStats.totalOutstanding`) added, invoice by invoice, what is still
   owed (a paid invoice counts 0) in the chip's currency, over **every** client of the business, whatever the filter said, and left out
   money paid in advance. The rows show `outstanding - advance` per client. So the old total was larger than the column by the sum of all advances
   (the mockup's own example: 654,601.12 against 629,153.70, a difference of 25,447.42), and a bookkeeper adding the rows got another number.
   **Chosen: the strip's Balance is the sum of the balances the rows show, an advance as a minus, each row first written to the cent**
   (`currencyTotals`). **Billed** is the sum of the clients' billed (each to the cent). **Received = Billed - Balance**, so the strip is one sum.
   It equals what the clients paid (advance included) except for an invoice marked paid with money still missing, a case that should not exist.
   It follows the filter and the search. One block per currency (never added together); one currency, the common case, is one strip.
   Cost: the number is no longer "what is still owed" (advance excluded). The Advance (-) filter shows who the minus belongs to.
2. **Opening line (client page).** The mockup's own advice, kept: a line **Opening** in the strip when at least one real entry (an invoice that
   counts, a payment) is dated before the period, and an **Opening** row at the end of the rows, so Opening + Billed - Received = Balance holds.
   All time has no Opening. A draft or a cancelled invoice is listed and moves nothing, and is not an entry for this rule. Balance is the running
   balance of the newest row in the period (the number that row shows); Received is derived (`Opening + Billed - Balance`), so the sum holds on
   the cents shown. A period with no row still says what was owed (Opening = Balance).
3. **Presets are calendar based, so the bar can say real dates:** This month = the 1st to the last day; Last month = the whole month before; Last 3 months
   = the 1st of the month two months back to the end of this month; This year = 1 Jan to 31 Dec. The day is the document's own date in the
   phone's zone (owner's Q1, 2026-11-29). The period is not remembered: the next visit opens on All time.
4. **"Report follows filters": not applicable** here (the business Report PDF is a later phase, not built; no ⋮ menu either). The statement of
   a client follows the page's period only.
5. **Business ledger.** Dropping the Clients | Business tab leaves the business ledger reachable from the drawer's "Business ledger", as it always
   was in the old app. The `businessLedger` parameter of the shell call is kept but nothing draws it in the list.
6. **Advance (-) filter** is new (the mockup's filter sheet had it). It matches a balance below zero as shown. The existing Paid filter is unchanged
   (an overpaying client is also "Paid": the two counts overlap by design, to leave the old look alone).
7. **Client page type chips** (All / Invoices / Payments) are gone from the compact page: with them the strip could not be one sum. The old page keeps them.
8. Edit client stays on the client page (decision 0161); the client switcher moved from the old card to the name in the top bar.

## Addendum 2026-12-03: the client page body DEFAULTS TO THE PICTURE (owner's decision, in chat)

**Owner's words:** "default picture rakho, aur option do ke rows mein shift karke dekhna chahe to dekh le."

**What it is.** Under the same strip and period bar, the page body is the statement drawn as a lightweight image of that client and the period
the strip shows (the "A" option of the first mockup round, now chosen as the default, but with the rows one press away). A small switch icon in
the top bar moves to the **Rows** view (the two-line rows of option C) and back; the **paper icon stays** (full-screen preview with Share / Print / Download).
Mockups: `mockups/ledger-full-flow-playable-2026-12-03.html`, `mockups/ledger-client-page-picture-vs-rows-2026-12-03.html`.

- **Same renderer, pixel identical to what is sent.** The picture is `CustomerLedgerDrawer.drawLedgerPage` on the PDF's own 595 x 842 sheet with the PDF's
  text-measurer settings (density 1, no cache), from the same data: the reading of the statement moved out of `CustomerLedgerViewModel` into
  `LedgerDataLoader`, which both the statement screen and the page now call. Nothing it computes changed (`clientStatement` is untouched).
- **Follows the strip's period.** Same period state as the rows; a preset or a custom range re-reads the statement. A second read for the same client, period, rows and
  client details is a no-op (Rows and back reads nothing). Not re-read when the business is edited elsewhere until the page is reopened.
- **Light and fast.** Lazy (read only while the picture is the body). The sheet is drawn once per data and page; a pinch or a pan moves the finished drawing and never
  redraws it. While a new period is read the **old picture stays** (a 2 dp progress line shows it is refreshing), so there is no flash to blank. First draw: a sheet-shaped
  skeleton. Failure: the app's "Could not load" with **Retry**; the old picture is dropped on a failure (it would be another period's page), and a zero or empty page is never drawn.
- **Fit to width, zoom, pan.** Fit to width at first (a sheet taller than the viewport scrolls). Pinch zoom and double tap (to the size where the sheet is 1000 dp wide, about 2.8x on a
  390 dp phone; back to fit on the next one), a round **zoom button** at the bottom left (the mockup's), maximum 5x, and a pan that can never carry the writing out of reach.
  A small "2.8x" pill shows while zoomed. Several A4 sheets keep the existing pagination bar under the picture.
- **Switch.** Top bar icon (shows the OTHER view). The choice is `rememberSaveable` (kept over a rotation); every fresh open of a client starts on the picture (the key is the client, so
  the client switcher resets it too). Nothing is remembered between opens, as with the period. A client with no entry at all shows the same empty state in both views (no picture of an empty page), and no switch.
- **Accessibility.** The picture exposes one text summary (client, period, Billed, Received, Balance, number of entries) with the image role, because an image is not readable; the Rows view is the
  accessible path. New words: only `Picture`, `Rows`, `Zoom` as content descriptions, in all 17 languages (`ledgerv2_view_picture`, `ledgerv2_view_rows`, `ledgerv2_zoom`; native review wanted, like the
  six of the first build).
- **Known and accepted.** The picture's text is about 5 px at fit width and does not follow the font scale. That is why zoom and the Rows switch exist.

**Rejected (do not propose again):** rows as the default with the picture behind an icon; a tab bar (Rows | Picture) under the strip; a picture whose text is made larger than the PDF's (it would stop being what is sent).

### Fixed with it: the rows view at font scale 1.5 cut identifiers and the title (owner saw it)

Seen: `INV-0`, `PAY-2`, `I`, `INV` for `INV-0044`, `PAY-2026-0007`, ... and `ENGINEERING (P...` for the client's name. Causes: the document number shared one line with the date and the balance, and at a large font
it got the leftover few dp (autoSize had nothing to shrink into); the title had a 2-line ellipsis between four icons.
- A row keeps **date, number, balance on one line only while all three fit at a readable size**, measured at the person's own font (`entryFitsOneLine`, number at 11 sp, balance at its largest);
  otherwise the **number goes under the date** on a line of its own where it shrinks to fit and is never cut, and the balance takes the rest of the first line. The balance ends flush on the right edge in both.
- The title stays between the back arrow and the icons while it fits in **two lines**; a longer name (or a large font) goes on a **row of its own in the full width, three lines**, the font stepping down before anything is cut.

### Events for this addendum (AGENTS-EVENTS: auto-captured taps with a fixed id, one press one event, a parameter for how)

| Id (screen `client_details`) | Where it fires | Parameter |
|---|---|---|
| **`ledger_body_switch`** (new) | the top bar's switch icon | `to` = `rows` \| `picture` (where THIS press goes; the id is one control, not two) |
| **`ledger_picture_zoom`** (new) | the round zoom button over the picture | `zoom` = `in` \| `out` (a press that magnifies / one that returns to fit); a separate parameter name from `to` (rule 1.15, one name one code space) |
| `ledger_details_statement_button`, `CustomerLedgerTopBar.share_pdf_2`, `.print`, `.download_pdf_3`, `pdf_download_result`, `pdf_print_result` | the paper icon and the preview's actions | none new (reused) |

No coded event, no name renamed or removed. **A pinch and a double tap are not taps and are not captured**, so every zoom number is a floor (button presses only); if the owner wants pinch and double tap
counted, that is one coded event with `method=pinch|double_tap` and no tap id on the button (never both, rule 1.11). `LedgerPaginationBar` ids are the existing ones.

### Panel measurement plan, added (rule 10; to be built and tested with invented numbers, NOT built here)

| Number | How | Declared expectation | Guardrail / action |
|---|---|---|---|
| Share of client-page opens that switch to Rows | phones with `ledger_body_switch` `to=rows` / `client_details` views | small (the owner expects the picture to be enough); a **high share means the picture is not working as the default** | above 40 % of opens: the picture is too small to use, bring the rows back as the default or enlarge the zoom; read it with the zoom share |
| Share that zoom | phones with `ledger_picture_zoom` `zoom=in` / views of the picture body (floor: no pinch, no double tap) | 15-40 % | above 60 % with no switch to Rows: the picture is read zoomed, the default scale is too small |
| Switch back | `ledger_body_switch` `to=picture` after `to=rows` in one visit | low | high = people flip back and forth, neither view is enough |
| **Guardrail: Share / Print / Download per open must not fall** | taps of `CustomerLedgerTopBar.share_pdf_2`, `.print`, `.download_pdf_3` and `ledger_details_statement_button` per `client_details` view, against the rows-first look | not lower than the flag-on rows-first baseline | a fall means the picture replaced the reason to open the paper (it shows what is sent, so the person no longer needs to check): not a harm by itself, read it with `pdf_*_result` and with invoices shared; a fall together with fewer shares is a harm |
| Picture failures | `client_details` views whose picture ends in the Retry state (needs a screen-state parameter or a coded failure event if the owner wants it counted; not built) | < 1 % | any is a trust bug (G3) |

Silence check: a flag-on phone with `client_details` views and neither `ledger_body_switch` nor `ledger_picture_zoom` in 30 days says the icons are not noticed (look at the shot at font 1.5).
Panel money integrity check (already in the plan) extends to the picture: the picture's strip equals the page's strip for every period (the unit test holds it; the synthetic client of the plan also runs it through the panel).

### Tests added (app repo)

`StatementPictureTest`: the picture's strip, opening and closing equal the page's strip for six periods, with and without an advance (Opening + Billed - Received = Balance on the picture's own numbers); the picture's lines are the period's rows (a draft is
not on it); the switch starts on the picture and flips; the TalkBack summary holds client, period, the three figures and the count; the zoom keeps the focus still, stays between fit and 5x, a pan cannot carry the sheet out of reach, double tap toggles readable and fit;
`entryFitsOneLine`. Screen Map shots: `LedgerRedesignShots` (picture default, rows, long identifiers, loading, failed, refreshing, several sheets, zoomed by button and by double tap) at 844 and 740 dp, font 1.0 and 1.5, light and dark: `mockups/shots-ledger-v3b/`.

### Open, added
- Native review of `Picture`, `Rows`, `Zoom` (ar, fa, hi, my, th, zh first).
- No phone was used: the pinch and pan feel, the double-tap timing and the speed of the first draw on a cheap phone are not verified. The shots draw the same code in Robolectric.
- A statement that changes while the page is open because of the **business** (name, logo, address) is re-read only when the page is reopened.

## Rejected (do not propose again)

- **A (the PDF as the page body), as the ONLY body:** the statement's text is 2.3 pt on a phone, rows cannot be tapped, a screen reader gets a picture, font scale does nothing. **Superseded 2026-12-03:** the owner chose the picture as the DEFAULT body with the rows one press away (addendum above); "as the only body" stays rejected.
- **B alone (no way to the paper):** no sight of what will be sent before sharing.
- **V3, V2 (accounts table with three columns per row), "Aaj":** the owner chose V3b.
- **An Overdue figure in the strip** (the Overdue filter has it, and the strip then covers that filter). **A Business tab / segment.** **The ring**
  (no word, rounds down 99.9% to 99). **The avatar and its badge** (unreadable at 15 px, took the name's room). **A second total at the bottom.**
- **Adding currencies into one total.** **Showing the word "Advance" on a row.** **Remembering the last period** (a "This month" left on would hide history silently).
- A strip pinned for ever (13 rows to 10 at 844): it collapses on scroll by design.

## Events (AGENTS-EVENTS.md): minimal, all auto-captured taps with a fixed id of their own; one press, one event

No coded event, no event name renamed or removed, no id shared by two different controls.

| Id (screen) | Where it fires | Parameter |
|---|---|---|
| `ledger_filter_pill` | the filter icon in the search line (opens the sheet) | none (existing) |
| `ledger_filter_all` `_overdue` `_partly_paid` `_unpaid` `_paid` `_no_invoices` | a row of the filter sheet | none (existing) |
| **`ledger_filter_advance`** (new) | the Advance (-) row of the filter sheet | none |
| **`ledger_filter_clear`** (new) | the x of the filter token inside the search | none |
| `ledger_sort_pill`, `ledger_sort_balance` `_overdue` `_name` `_recent` | the sort icon, a row of the sort sheet | none (existing) |
| **`ledger_search_clear`** (new) | the x inside the search field | none |
| `ClientItem.client_ledger_card_1` | a client's row (one id for every row, never the name) | none (existing) |
| `ledger_summary_business_pill`, `ledger_summary_currency_pill`, `customers_add_client_fab_click` | the title, the currency word, `+` | none (existing ids, new place) |
| **`ledger_period_open`** (new, `client_details`) | the period bar | none |
| **`ledger_period_all` `_this_month` `_last_month` `_last_3_months` `_this_year` `_custom`** (new, one id per row, like the filter rows) | a row of the period sheet | none (the id IS the preset; a fixed set of different choices, as the filter rows) |
| `ledger_details_statement_button` | the paper icon in the top bar (was a body button in the first compact build, never released) | none (existing id) |
| `CustomerLedgerTopBar.share_pdf_2`, `.print`, `.download_pdf_3` and the coded `pdf_download_result` / `pdf_print_result` (`document=ledger`) | Share / Print / Download on the statement | none new |
| `LedgerComponents.invoice_item`, `.payment_item` | a row of the client page | none (existing) |

Left out on purpose (not built, so as not to add noise): `ledger_search_typed` (typing is not a tap; the search-line's first keystroke can be added
as a coded event once someone has a question for it), a preview zoom event (the full-screen preview has its own pinch; the page's picture has the `ledger_picture_zoom` id, addendum above), `scope=client|business` on the pdf results (the business Report does not exist yet).
**`design` parameter: built 2026-12-03, see the addendum below** (it was "needed and not built" until then).

## Panel measurement plan (rule 10; **to be built and tested with invented numbers; NOT built here**)

A "Ledgers" section in release-impact (FEATURE-REGISTRY row to add). Denominator for the list: phones that opened `client_ledger_scr`; for the page: `client_details` views.

| Number | How | Declared expectation | Guardrail / action |
|---|---|---|---|
| List to client: row taps per list visit, share of visits with at least one `ClientItem.client_ledger_card_1` | taps / `screen_view client_ledger_scr` | not lower than the old look by more than 10 points | lower = findability regression, roll the flag back |
| Filter used (`ledger_filter_pill`), sort used (`ledger_sort_pill`), search used | distinct phones / list visits | filter 10-25 % | more than 40 % filtering = the default order is wrong |
| Stuck in a filter: `ledger_filter_clear` per filtered visit; `ledger_empty_action` per visit | counts | clear is rare (< 10 % of filtered visits) | a high rate says the filter hides what people want |
| Period used: visits that pick a period other than All time | `ledger_period_this_month` ... `_custom` / `client_details` views | 5-15 % | above 40 %: All time is the wrong default; Custom share says whether the presets fit |
| Statement from the paper icon | `ledger_details_statement_button` / `client_details` views | the owner's own count: low but real | then Share, Print, Download taps and their results |
| Statement outcome | `pdf_download_result`, `pdf_print_result` with `document=ledger`: success / (success + failed) | failures < 2 % | a failed statement is a trust bug (G3) |
| Statement opened with a period | `ledger_details_statement_button` joined to a period id in the same session | n/a | if statements are mostly All time, the period bar is not used for sending |
| Money integrity (not a KPI, a check) | a synthetic client with an advance, an overdue, a no-invoice and a past period, run through app payload, track endpoint, stored rows, panel endpoint, page | Balance = sum of rows; Opening + Billed - Received = Balance | any difference fails the test |

Silence check: a flag-on phone with zero `ledger_period_open` in 30 days while `client_details` views grow means the bar is invisible (look at the shot at font 1.5).

## Tests (app repo)

`LedgerListModelTest` (strip = sum of rows, advance as minus, cents of the rows, follows filter and search, Advance filter, empty blocks), the new
`LedgerPeriodTest` (presets over year ends and a leap February, Opening + Billed - Received = Balance for All time, a month, the next month, an empty
period, a period before everything, drafts, an advance, the phone's day against UTC), and the earlier `ClientLedgerTotalsTest`, `CustomerStatementTest`,
`LedgerOwnDatesTest`, `CustomerDetailsMoneyTest`, which pass unchanged. One old test was changed deliberately: the per-currency total test used a
fixture whose outstanding did not equal billed less paid; it now asserts the new definition (Balance 25,000 not 58,000) with coherent fixtures.

## Open for the owner

- Native review of the six new words in 16 languages (Opening, This month, Last month, Last 3 months, This year, Custom): ar, fa, hi, my, th, zh first.
- Real-phone check of the collapsing strip, the period sheet and the paper icon; no phone was used.
- Whether "Paid" should exclude advance clients (changes the old look too).
- The panel section (the `design` parameter is built, see the second addendum).

## Addendum 2026-12-03 (second): the zoom button leaves the sheet, and every ledger event carries `design`

### The zoom control is a slim bar UNDER the picture
**Seen (owner, 740 dp, font 1.5):** the round zoom button, laid over the bottom-left of the picture, covered the last table row's number and date at first view.
**Done:** the control moved out of the sheet into a slim bar directly under the picture: the round button (zoom in / zoom out, same id `ledger_picture_zoom`, same `zoom=in|out`
parameter, same behaviour as the double tap) on the left, the "3.0x" pill on the right while zoomed. The picture's viewport is the space above the bar, so nothing is drawn
over the statement at any window size or font. The sheet's old bottom reserve is no longer used by the screen. Bug found and fixed on the way: the zoom state was read through a
`derivedStateOf` that kept the old state object after a resize; it is read directly now (the shot showed the zoom-in icon and no pill on a zoomed sheet).
Seen after the fix in the shots (844 and 740 dp, font 1.0 and 1.5, light and dark): the last row of the table is whole above the bar, the bar holds the button, zoomed it shows the zoom-out icon and "3.0x", several sheets keep the pagination bar under the zoom bar. No overlap anywhere.
Cost: about 48 dp of height under the picture (the sheet scrolls a little earlier at 740 dp).

### `design` = `v1` | `v3b` on every ledger event (AGENTS-EVENTS 1.1, 1.7, 1.15)
- **What.** A parameter, no new event name, no event renamed. `v1` = the look before the redesign, `v3b` = the redesigned list and client page (`LedgerDesign.V2.analyticsName`).
  The word is not the switch's `wire` (`v2`): the first compact look that 1.5.6 shows under the same switch is replaced by v3b in this build, and `v2` is also the paywall's word for another test.
- **Where.** On the `screen_view` of `client_ledger_scr` (list), `client_details` (client page) and `client_ledger_detail` (the statement screen), and on every auto-captured tap and sheet event while one of those
  screens is up (so `ledger_filter_*`, `ledger_sort_*`, `ledger_period_*`, `ledger_body_switch`, `ledger_picture_zoom`, `ClientItem.client_ledger_card_1` ... all say which look they were pressed in).
  Not on `business_ledger` (the business ledger does not read the switch), and on no other screen.
- **How.** `LedgerDesignStamp` (core:analytics), the same shape as `ui_mode`: the shell's `ShellScreenAnnouncer` calls it on every arrival (after the waiting `received_invoice` has been sent, before the new
  screen's row), setting the design for the three ledger screens and clearing it for any other; the gateway stamps it on `trackClick` and `trackScreen` while it is set, and never overwrites a value a caller
  gave. The design is read at arrival, the moment the screen reads it for itself (`remember { designSwitch.isV2() }`). A Remote Config change while the screen is open shows from the next arrival, as the look does.
  This replaced the planned change to `screenParamsOf`: the tap events need the same fact, and the stamp serves both through one mechanism.
- **Absent = unknown** (1.7). Builds up to 1.5.6 send no `design` on any ledger row: never read absent as `v1`. A debug build that forces a look (launch intent) is stamped with the forced look and has `build_type=debug`.
- **Read it only with a ledger `screen`.** The paywall already has a `design` of its own (`v1|v2`, another code space, rule 1.15); the two never meet on one row (the stamp is cleared off the ledger screens), but a panel
  query that groups `design` over all events adds two tests together. Filter on the screen first.
- **Tests.** `LedgerDesignStampTest` (core:analytics common: 5), `ShellScreenAnnouncerTest` (+2: a ledger row carries it and the next screen's row does not; a waiting `received_invoice` never gets the next ledger screen's design),
  `TheLedgerDesignRidesOnTheLedgerScreensTest` (core:analytics iosTest: the gateway stamps a screen view and a tap, nothing off the ledger screens, a caller's own value is kept).
- **Panel.** Every ratio in the measurement plan can now be split by `design` (v1 vs v3b) without joining on the presence of the new ids. Not built here (rule 10 still open): the panel's section.

## Addendum 2026-12-23: the list says what it is

Owner, 2026-12-23: a reader could not tell what the screen listed. Built on the bundle m branch, local only, not released.

| Before | Now |
|:--|:--|
| The business name was the title | "Client Balances" is the title (not "Accounts Receivable": settled and advance clients are listed too); business and currency sit under it. The tab stays "Ledgers" |
| The list had no heading | A tinted band: "Clients (n)" and, opposite, "Balance" |
| `24,345 − 0` under a row, no words (his choice of 2026-12-04) | `Billed 24,345 − Received 0` |
| An empty list had only the small `+` | It has an "Add client" button (auto tap id `ledger_empty_add_client`) |

It reverses the two earlier choices above it in this table. Left out: a word beside the date, a row arrow, an overdue legend.

Receive payment's client sheet, same day: it has a title ("Select client"); "Add client" is offered only when nothing matches or there is
no client, never above the list; "3 open" reads "Open invoices: 3".
