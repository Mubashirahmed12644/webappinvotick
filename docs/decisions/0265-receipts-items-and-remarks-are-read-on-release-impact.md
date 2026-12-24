# 0265 — Receipts, Items and Remarks are read on Release Impact, and a receipt on no invoice is not G1

**Status:** built 2026-12-08, not released and not deployed. Backend and panel branch `feat/measure-receipts-items`
(from `stage` and `main`), worktrees `kaam/worktrees/invotick-apis-measure` and `kaam/worktrees/invotick-admin-panel-measure`.
Covers the app work on `feat/receipt-pdf` and `integrate/next`, and the two features of 1.5.9 that had no measurement
([0262](0262-invoice-remarks-and-the-user-chooses-where-they-sit.md),
[0263](0263-add-item-is-the-first-invoice-plate-on-the-keyboard.md)).

## G1: a payment is G1 only when it is on an invoice

From the next app release `payment_added` is also sent for a receipt on **no** invoice (`direct=true`, `invoice_count=0`).
Money taken with no invoice proves no real invoice, so it must not count (decision [0006](0006-g1-real-invoice-metric.md)).

- One rule, one place: `PaymentOnInvoice` (SQL and Kotlin forms, with a parity test).
- Applied to every G1 reader: Release Impact, splash guide, cohort, A/B tests, first forms, first gate, screen map.
- A row without the two keys is on an invoice (every build up to 1.5.9).
- The engagement "real action" of [0229](0229-the-panel-mockup-is-approved-and-four-product-goals-lead-every-release-reading.md)
  (invoice, share, payment) is **not** changed: writing a receipt is real use.
- **Deploy order: the backend goes before the app release.** No direct row exists in production today, so no old figure
  moves and no history is recomputed.

## What the panel shows

Two sections on Release Impact: **Payments aur Receipts** and **Items, Add Item aur Remarks**. Each card has one number,
its n, guardrails, a switch name where one exists, and a recommendation (KEEP / ITERATE / ROLL BACK / WAIT).
Release builds only, our own phones out, default range 30 days. Read dates: 24 h, 7 d, 30 d from the first row of the new build.

| Card | ONE number (denominator) | Expectation | Guardrails (red beyond) | Switch |
|:--|:--|:--|:--|:--|
| Receipts list as the entry | phones that saved a payment on an invoice from Payments (phones that opened the entry), new build against older builds' one-screen form | not lower by more than 10 points | undone +5 points; save failed 2 %; receipt errors +2 points | `payment_form_v2_enabled` |
| Receipt out | phones that shared, printed or downloaded (phones that saw a receipt) | at least 30 % | PDF failed 2 % | `payment_form_v2_enabled` |
| Allocation | receipts allocated by ticks (receipts with `split`) | at least 5 % | none judged; invoices changed on edit is shown | `payment_form_v2_enabled` |
| Receipt on no invoice | direct receipts (all one-screen receipts) | at least 3 % | direct undone 10 % | `payment_direct_receipt_enabled` |
| Payment info, terms, remarks | receipts carrying any of the three (receipts with `info`) | at least 20 % | none judged; receipts with the rows off are shown | `payment_receipt_info_enabled` |
| Add Item plate (0263) | phones that got a line on the invoice (phones that pressed + Add Item), 1.5.9 and later against 1.5.7 / 1.5.8 | not lower by more than 5 points | invoice made -5 points; item errors +2 points | `quick_add_item_enabled` |
| Remarks (0262) | invoices saved with remarks (invoices whose row says `has_remarks`) | at least 5 % | creators who shared -5 points | none: needs a release |
| Items section | phones that added, edited or imported an item (phones that opened Items) | at least 30 % | file failed 20 %; invalid save 20 %; item errors 5 % | `items_section_enabled` |

The first five lines and the Items line are **declared** before their release. The Add Item and Remarks lines are
**reconstructed**: 1.5.9 shipped before any expectation was written, so they can raise a problem but cannot claim a win.

An "at least" line is a design target: surely below it (the whole interval) the card says ITERATE, never ROLL BACK.
**KEEP only when the expectation is met and no guardrail is "data kam"**; while a guardrail cannot be read, or the value is
under its line but the interval still reaches it, the card says WAIT. Under 30 rows or phones a figure is "data kam"
(a before/after comparison needs 100 phones on each side). Zero rows is "abhi data nahi", never good.

**Silence checks** (Health Centre, "feature events arriving"): `items_item_save_click` and the receipt-open tap from the
next build; the parameters `invoice_created_success.has_remarks`, `add_item_added.method`, `payment_added.split` and
`payment_added.info`.

## Tested with invented numbers (2026-12-08)

Harness round 11 (`ops/harness/release-impact/seed_and_check_r11.py`, `RI_ONLY_R11=1`) on a throwaway backend: 69 of 69
checks, the expected values worked out apart from the Kotlin. Page check in a real browser
(`tools/feature-sections-page-check.mjs` in the panel) at 1440 and 390 px: 198 of 198. Backend suite: 2,346 tests,
0 failed, 1 skipped. The G1 probe of the A/B Tests page still reads its covering index for shares; only a phone's payment
rows are opened, for `params`.

## Limits, said out loud

- **The next build is assumed to be 124 (1.6.0).** If it ships under another number, or the receipts work and the Items
  work ship separately, change `ReceiptsReport.FIRST_CODE`, `ItemsRemarksReport.ITEMS_CODE` and the `ReleaseCatalog`
  entries before reading.
- Before/after is not a test: no card here has a control group, and a phone that updated is on both sides.
- The first-invoice flow keeps the old item sheet in every build and cannot be told apart, so it dilutes the Add Item card.
- `summary_currency_most_used_enabled` ([0264](0264-a-summary-is-in-the-most-used-currency-and-offers-a-chooser-only-for-two.md))
  **cannot be read**: no event says which rule drew a summary. Only the receipts currency chooser tap is shown.
- Remarks written while **editing** an invoice send no event.
- Money, uninstalls, return and ad revenue are not split by these features; iOS is not read.
- The Release Impact release list still ends at 1.5.7 / 1.5.8, so the page's top part does not list 1.5.9.

## Rejected

- Counting a direct receipt toward G1: it has no invoice.
- Excluding direct rows in each query by hand: one forgotten reader would disagree with the others.
- A page of its own for receipts or items: they are sections of Release Impact.
- Arms from the switch values: no event stamps them, and nothing is split by percent.

## Addendum 2026-12-25: Receive payment opens the form first (app branch `feat/missing-field-attention`, build 130 assumed)

From that build, Tools > Receive payment (and the receipts list's button, and the Cash Book's) opens the form itself,
screen `receive_entry`; the client is chosen on it and no `receive_payment` screen follows. The list is behind the
form's history button. `ReceiveForm.client_pick_21` and the `receive_entry_client_sheet` view do not fire on the first
choice (no released build ever sent them). `receive_form_first_enabled` off gives the old road back.

**How the receipt reads changed, so that old and new builds are both read correctly.**

| Read | Builds up to 129 | Build 130 and later |
|:--|:--|:--|
| Opened Payments | `receipt_list` (up to 123: `customer_list`) | `receipt_list` or `receive_entry` |
| Got to choosing a client | `receive_client_picker` | the picker or `receive_entry` |
| Got to a client's form | `receive_payment` | also a tap on `ReceivePicker.client_2` on `receive_entry`, or a saved receipt |
| The list's own controls, Deleted slips | over those who saw `receipt_list` (all openers) | over those who saw `receipt_list` (a smaller set) |
| Time on the form (`ms_on_form`) | in the median | left out: it also counts choosing the client |
| Cash Book guard "Payments reach" (0279) | the list | the list, or the form opened other than from the Cash Book |

**New card "Receive payment: the form opens first"** (`receive_form`, first on the page's section).
Both sides are the same press: Tools > Receive payment, told apart from other doors by `prev_screen=tools_scr` on the
screen it opens (`receive_entry` from 130; `receipt_list` on 124 to 129). Only what happens within 30 minutes of the
press is read.

- **The one number:** phones that saved a receipt, of phones that pressed. Expectation: not lower by more than 5 points
  (red); higher is what the redesign is for.
- Shown beside it: got to a client's form; saved, of those who got there; pressed Add client; opened the history from
  the new form; median seconds from the press to the save.
- Guardrails: undo (the wrong client picked on the form) +5 points; save failed 2 %; receipt errors +2 points.
- Switch named when red: `receive_form_first_enabled`.

**Limits, said out loud.** The app sends nothing for a press on the dim Save, so what the missing-field pointing changes
cannot be read; a parameter or event for that press (with the field it pointed at) is missing in the app. A client put
back from a kept draft sends no tap, so "got to a client's form" counts such a phone only if it saves. The Cash Book and
list-button doors are not in the card. The sides are different builds at different times, not a random split.

Tested with invented numbers: unit tests, and harness round 15 (`ops/harness/release-impact/seed_and_check_r15.py`).

