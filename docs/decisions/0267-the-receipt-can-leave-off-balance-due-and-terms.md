# 0267 — The receipt can leave off "Balance due" and the terms

**Status:** built 2026-12-11 on `feat/receipt-balance-terms-switches` (app), `feat/receipt-settings-share-as` (backend),
`feat/receipt-switches-share-as` (panel). **Not released, not deployed.** Meant for 1.6.2 (126). Switch
`payment_receipt_switches_enabled`, default ON.

## What the owner asked (2026-12-11, voice)

A client does not want two things on the payment receipt: the "Balance due" line and the terms and conditions. One on/off
switch for each, default ON, receipt only (invoices and estimates unchanged).

## The rules as built

- Two switches on the receipt screen, above Print / Download / Edit / Delete: **Balance due** and **Terms**. Both ON until
  switched off. The paper changes at once.
- OFF = the part is not on the receipt anywhere: screen, share, print, download and the spoken (TalkBack) text, for a receipt
  on invoices and for an advance receipt. One filter (`ReceiptSummary.asPrinted`) sits under all of them.
- The stored receipt is not changed: switching back on brings the terms back.
- The "Balance" column of each invoice in the table stays. Only the "Balance due" line is switched.
- **Per business, synced**, like the business's own footer choices (0152): a new nullable column
  `business.receiptSettings` (Room 9 -> 10, auto-migration) / `businesses.receipt_settings` (Flyway
  `V20261211_01`), one small JSON object. A server or an app that does not know the field never erases it.
- No business at all (rare): the choice is kept on the phone.
- A receipt's terms already exist as per-receipt data (0265); this switch only decides whether they are printed.

## Deploy order

The backend can deploy before or after the app. Until it deploys, a choice stays on the phone that made it (the pull
keeps the local value when the server is silent). The first push after the backend deploys happens only on the next edit
of the business or of the switch.

## Rejected

- **Two extra keys inside `footerSettings`.** Apps up to 1.6.1 rewrite that object with only the keys they know, and would
  silently switch the lines back on.
- **Phone-only setting.** The existing show/hide choices follow the account; this one would not survive a new phone.
- **Per receipt.** The client's wish is about every receipt, not one.
- **Hiding the invoice template's terms too.** The owner asked for the receipt only.

## Measurement

- Event: the switch's own tap, hand-written ids `receipt_balance_due_switch` and `receipt_terms_switch`, with `on` = where
  it was left. One press, one row; no coded second event.
- Panel: Release Impact, receipts section, card **receipt_switches** (phones that saw a receipt on 126 or later).
- The ONE number: phones whose latest press left a switch off, out of phones that saw a receipt. **No floor** (one client
  asked), it is read, not judged.
- Guard: of phones that ever switched one off, fewer than 50 % have both back on (more means accidental presses).
- Data travel: `ops/harness/release-impact/seed_and_check_r13.py` (`RI_ONLY_R13=1`).
