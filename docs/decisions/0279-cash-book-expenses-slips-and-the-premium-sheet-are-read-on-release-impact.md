# 0279 — Cash Book, the new expense form, Payables, slip photos and the Premium sheet are read on Release Impact

- **Date:** 2026-12-25
- **Status:** built on local branches `feat/measure-hisaab` (backend, panel); not pushed, not deployed
- **Covers:** 0277, 0278 and the owner's Premium one-sheet decisions of 2026-12-23
- **Rule:** [`docs/measurement-definition-of-done.md`](../measurement-definition-of-done.md); registry rows 195-199

## Expectations are proposals

The owner has set no bar for any of these features (0277 lists it as open). Every bar below is **proposed by this
decision, before release**, so a first read cannot choose its own line. The owner may change a bar before the release;
after it, a changed bar is a new decision. A number with no bar is read, never judged.

## The sections

Two sections on `/release-impact`: **Cash Book aur Kharche** (`GET /v1/webpanel/release-impact/hisaab`) and
**Premium ki ek sheet** (`GET /v1/webpanel/release-impact/premium-sheet`). Android, release builds, our own phones left
out, at most 92 days, default 30. New side = rows of build **130** and later (the planned next release: set the constant
to the real code), old side = older builds. Nothing is randomised: a difference is "seen with the release", not caused
by it. A side under 100 phones, or a share under 30, is shown with its n and not judged.

### Cash Book aur Kharche

| Card | The ONE number (denominator) | Proposed bar | Guardrails (limit) | Switch off |
|:--|:--|:--|:--|:--|
| Cash Book | opened it again on a later day within 7 days (openers whose first view in the range is 7 days old) | at least 20 % | errors on the book 2 %; crash/ANR among Tools phones +2 pt; Tools phones reaching the expense list -5 pt; reaching Payments -5 pt | `cash_book_enabled` = false |
| New expense form | pressed Save (phones that opened the form), against the old form | not lower by more than 5 pt | left without saving +5 pt; errors on the form 2 %; crash/ANR +2 pt | `expense_payables_enabled` = false |
| Payables | recorded a supplier payment (phones that saved an expense on credit or part paid) | at least 30 % | errors on Payables 2 % | `expense_payables_enabled` = false |
| Slip photo | pressed add photo (phones that opened the form), against the old form | none | none | a new build (the photo button has no switch) |
| Free slip limit | pressed Continue (phones shown the paywall with `entry=expense_slip_limit`) | at least 5 % | none; buying shown with n | server `SLIPS_FREE_PER_ACCOUNT` (raise it) |

Also shown: how many Tools phones opened the Cash Book (proposed: at least 30 %), how many opened Payables (at least
15 %), the Cash Book's taps (an entry, Receive, Add expense, period, currency), credit / paid / part paid and own
category, payments by mode, saves with a slip.

### Premium ki ek sheet

| Card | The ONE number (denominator) | Proposed bar | Guardrails | Switch off |
|:--|:--|:--|:--|:--|
| All sheet doors | bought through one of the five doors (phones that made an invoice), new against old | not lower (the interval decides better / worse) | bought through any door -0.5 pt; invoice makers who shared -5 pt | none (owner: no Remote Config switch) |
| Each door: look, stamp, second business, footer, PDF | pressed Get Premium (phones shown that sheet) | at least 5 % | look and stamp: invoice saved within 30 min of the sheet (shown) | none |
| Straight doors: crown, drawer, sync sheet (control) | bought (phones that saw the paywall through them), new against old | none | none | - |

Each door also shows the free way out, closed, pressed Continue, bought, and bought per paywall viewer. **One more
press:** the footer's x, the PDF row and the stamp maker's Save opened the paywall directly before this build, so every
door shows, against the old builds, the share of invoice makers who saw the paywall through it and who bought through it
(both sides have these; no bar, read with their n and interval). `premium_sheet` comes from commit `c492b0b4c`
(`feat/premium-one-sheet`, `docs/premium-one-sheet-measurement.md` there).

**Money is left out.** These sections count phones. Revenue per door belongs to the paywall-doors measurement
(branch `feat/paywall-doors-measurement`, decision 0275 there), whose door list must learn `expense_slip_limit`.

## Events read

| Fact | Event | Sent by (read 2026-12-25; the branches were still being written) |
|:--|:--|:--|
| Tools, Cash Book, expense form, expense list, Payments, paywall | `screen_view` `tools_scr`, `cash_book`, `create_expense`, `expense_list`, `receipt_list` / `customer_list` / `receive_entry` (not when opened from the Cash Book; 0265 addendum), `premium_scr` | app |
| Payables | `screen_view` `payables_list`, `payables_supplier` | `feat/payables` (not committed) |
| Cash Book presses | `tap:cash_book:CashBook.*` | `feat/cash-book` |
| Expense form | Save: `tap:create_expense:Save` (old) and `new_expense_save` (new). Left: `create_expense_leave_discard` and `new_expense_discard`. Photo: `tap:create_expense:ReceiptImageCard.add_image[_empty]` (both) | app today; the new ids from `feat/payables` |
| Supplier paid | `pay_supplier_save` (the button works only with an amount that can be paid) | `feat/payables` |
| Errors, crashes | `error_shown` (`subject=expense` or these screens), `app_cold_start.prev_exit` | app today |
| Paywall | `premium_scr.entry`, `premium_purchase_result.outcome` | app today; `expense_slip_limit` from `feat/expense-slips` |
| Sheets | `premium_sheet` {entry, outcome}, `stamp_wall_shown` / `_outcome`, `second_business_gate`, `template_wall_free_look_tap` | `feat/premium-one-sheet` (`c492b0b4c`) |

The new Save works only when the form can be saved; a press of the old one is not known to be. So the new form can only
look worse than it is on "pressed Save", never better.

### Missing in the app (asked for, not added by this work)

1. `expense_saved` {`is_new`, `pay` = `credit|paid_full|paid_part`, `mode`, `custom_category`, `has_slip`}, once per
   saved expense. Without it: no "saved", no credit/paid split, **no Payables number** (nobody knows who owes), no "with
   slip".
2. `supplier_payment_saved` {`mode` = the app's `PaymentMethod` name, `expenses` = how many it settled}. Without it the
   payer is still counted from `pay_supplier_save`; only the mode (cash, bank) is not read.
3. Not read, and not asked for now: an empty-book state on the Cash Book, a slip upload that failed or was refused.

Keep these ids: `new_expense_save`, `new_expense_discard`, `pay_supplier_save`, `ReceiptImageCard.add_image[_empty]`,
`tools_payables_click`, and the route names `PayablesRoute.Balances` / `.Supplier`. A renamed one reads "not sent".

While an event has arrived from nobody, its row is left out (or the card's number is left unread) and the section says
which. It is never drawn as 0 %.

## Silence check

Health Centre card `hisaab-events`: on build 130+ in 24 h, no Tools screen ever = warning "no data yet"; Cash Book,
`expense_saved` or `premium_sheet` missing while the screens around them are busy = warning if never seen, critical if
they stopped; a busy expense form with no Save tap = critical. It warns until the release is out.

## How it is tested (invented numbers)

`invotick-apis`: unit tests with a known answer, a real-MySQL test through the track service, and the data-travel script
`ops/harness/release-impact/seed_and_check_hisaab.py` (`RI_SCRIPT=seed_and_check_hisaab.py ops/harness/release-impact/run.sh <jar>`).
`invotick-admin-panel`: `RI_SECTIONS=hisaab node tools/feature-sections-page-check.mjs ...` against that backend, desktop and 390 px.
The build number 130 is assumed: set `HisaabReport.*_CODE`, `PremiumSheetReport.FIRST_CODE` and the panel's words to the real code.

## Rows touched

One read per section: the rows of the listed names on `(event_name, event_timestamp)` and of the listed screens on
`(screen_name, event_timestamp)`, within the range, capped at 200,000 rows and 15 s; past the cap the section shows no
number. Cached 20 minutes. No migration, no new index.

## Rejected

- **Reading Payables from the synced `supplier_payments` table.** It would tie this branch to the payables migration,
  counts only what reached the server, and has no build number to split by.
- **One card per event.** A card is a feature that can be turned off or changed on its own.
- **A Remote Config switch for the Premium sheet.** The owner decided there is none; a bad door is fixed by a build.
- **Showing 0 % for an event the app does not send.** A missing instrument would read as a failed feature.
