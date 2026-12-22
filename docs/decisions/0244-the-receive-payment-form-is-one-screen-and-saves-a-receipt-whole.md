# 0244 — The receive-payment form is one screen, and a receipt is saved whole

**Date:** 2026-12-03. **Owner's word (2026-12-03):** the one-screen flow of the mockup is approved, with the third column Balance
(`Invoice | Due | Pay | Balance`); the 2026-09-13 hold on payment work ("until the full review of this form") is lifted, the review being
done (`mockups/payment-form-audit-and-proposal-2026-12-02.html`, 29 issues with file:line evidence).
**Built on:** `feat/ledger-v3b-client-c` `ae9106934`, branch `feat/payment-form-v2` (app repo, worktree
`kaam/worktrees/invoice-kmp-app-payment-form`). **State:** built and tested on the Mac, **not pushed, not released, no Remote Config written, backend
untouched.** Everything sits behind the new switch `payment_form_v2_enabled` (default **false**; a debug build shows v2, as for the Ledgers).
With the switch off every screen and write behaves as before, except what is listed under "Not behind the switch" below.

## The flow as approved

1. **Tools -> Receive payment.** One list of clients replaces the client list and the client's payment list. Who owes comes first, the one who owes
   most on top; a client with an advance shows it in brackets. A tap opens the form with the keyboard up.
2. **The form** (one screen): the client and what they owe (`Due`), `Received` (big, keyboard up), a date that opens a real picker (today by default,
   back-datable, **stored as the payment date**), a method (Cash, Bank, Cheque, Card, Wallet; opens on what this client last paid with) and an optional `# Ref`.
3. **Where it goes**: the table `Invoice | Due | Pay | Balance`. The amount fills the invoices oldest due first, live as it is typed. A tap on a
   `Pay` figure types it by hand (in place, no dialog); the split is then the user's, `Save` stays off until the rows add up, and a red `Left` says how
   much is still to place; an arrow puts it back to automatic. The `Total` line adds each column. A settled invoice reads `0.00` with a check.
   At a large font a row takes two lines (number and Due, then date, Pay and Balance); a figure is never cut.
4. **Save** writes the receipt in one transaction, then the **receipt screen** opens: what was received, per invoice `Due | Paid | Balance`, the
   client's balance on the total line, `Share` (the one filled button), `Done`, and `Undo` for six seconds.
5. **From inside a saved invoice** (More -> Receive Payment): the same form, client and invoice pre-filled, one row, the balance as the amount.

**Payable invoices.** Not a draft (not billed yet), not cancelled, not written off or refunded, and with something still due, worked out from the
payments, never from a status (a stored PAID with money missing is owed, as on every money screen). A part-paid invoice is payable (the old form
skipped it, P-04). The `Due` headline equals the sum of what is due on those invoices (the old `Outstanding Balance` ignored part-payments and counted
drafts: 8,325.54 against a real 7,675.54, P-09).

## The advance (owner did not answer; this is the DEFAULT, overridable)

When the amount received is more than is due, or the client has nothing open, the surplus is **not lost and not a separate credit**: it stays on the
**last invoice the receipt paid** (the newest due) and that invoice's balance reads as a minus in brackets, `(324.46)`, as the Ledgers write an advance. A client with
nothing due keeps it on their **newest billed invoice** (not a draft, not cancelled). A client with no billed invoice at all cannot take a receipt (the form says `No invoice`).
Why: it is the owner's rule of 2026-09-30 ("advance ky tour per bhi to hoti hain"; never carried onto the next invoice, never blocked, never an "are you sure"),
applied to the new form, and the 2026-12-03 instruction to keep the Ledgers' minus. To change it: only `ReceiptAllocation.autoSplit` and `advanceTarget` move.

## Rejected (do not re-propose)

- **A two-step form** (Option B): one more screen and one more tap on every payment, and the money cannot be seen going while it is typed.
- **A lump carry-over credit** / a separate customer credit ledger / moving an advance onto the next invoice: the owner's 2026-09-30 decision ("wo new confusion create keryga").
- **Refusing a payment when the client has nothing open**: an advance is legitimate; refusing it records nothing while the cash is in the till.
- **A tax-withheld (WHT/TDS) line**: not now; add it only if users ask (mockup Q3).
- **An over-balance confirmation** (R2): closed by the advance rule.
- **Drafts as payable**: a draft is not billed; a discarded draft deleted its share of a real receipt (P-05, 34 live payments on drafts in production).
- **Hiding the method behind a payment instruction**: a user's payment-method records are their own bank details; the receipt's method is how this money came.

## What is built, and what the code says about it (not production data)

- **One receipt = one transaction.** `PaymentDao.insertReceipt` (Room `@Transaction`) writes every payment, every link and every queue row; any
  refusal throws and Room takes it all back (test: a refused link after the first payment row leaves 0 payments, 0 links, 0 queue rows, on the driver the phones
  use; the same attempt then saves whole). The old form wrote payment after payment (P-07; 26 live payments with no link in production).
- **Double press is safe twice over.** The view model sets `saving` before it launches (a second press finds it set), and every id the receipt writes
  is derived from one attempt id (`ReceiptIds`), so a repeat after the commit finds the receipt and writes nothing (`alreadySaved`, no second `payment_added`).
- **The number** is `PAY-<year>-<n>`, `n` one above the highest ever used that year **including deleted rows**, taken inside the transaction. A deleted number is never
  handed out again (test). The old rule counted live rows only (`getPaymentCountForYear`; 70 reused pairs in production). **Measured on real SQLite (P-08):** the old
  query's `strftime('%Y', paymentDate)` over the stored epoch milliseconds answers NULL (SQLite reads a number as a Julian day), so the count was always 0, and
  every payment the old form numbered would have been `PAY-<year>-0001`. Test `theOldYearCountReadsAnEpochAsAJulianDayAndAnswersZero`.
  Left: the invoice sheet still numbers `PAY-<epoch ms>`; two offline phones of one account can still take the same number (no unique constraint on the server).
- **One payment row per invoice, one receipt number, one transaction.** Not one payment + N links. The server accepts N links on one payment (checked: no
  constraint ties a link to the payment's amount; `invoice_payment` create resolves its payment by id inside the same push), and the test proves the push carries a
  receipt as one payment + one link per invoice. But **six readers of the app were written for one payment = one link** (`GetPaymentsByInvoiceIdUseCase` returns the payment's whole
  amount per invoice for the dashboard, the ledger, the client page, the save screen, the reminders and the preview; `PaymentRepositoryImpl.updatePayment` rewrites every link with
  the payment's amount; `PaymentsAtDelete`). Production has 0 payments with 2+ links. So 1 payment + N links needs those readers changed first; deferred.
  Each share is its own payment, so deleting an invoice takes only its own share (0188 stays right) and Undo takes all the shares of the receipt.
- **The picked date is stored** as the payment's day and the link's applied day (`paymentMoment`; it travels as a calendar day, decision 0104).
- **Method and Ref without a schema change.** The Ref goes in the payment's own `referenceNumber`; the method in its `notes` as one line, `Method: Bank`
  (`ReceiptMethodNote`). Both already sync. The v1 receipt slip reads that line and shows the method (it printed `Cash` for every Payments-screen payment, P-02).
  **Needs the owner's approval, not faked:** a real `method` column (Room `@AutoMigration` + Flyway + DTO + server) is the proper home; until then a method lives in text.
- **Reads fixed (P-23).** A payment deleted on its own now takes its live links in the same transaction (`deletePayment`; `DeletePaymentUseCase` already did, so for it nothing
  changes), and the reads that count paid money (`getInvoicePaymentsByInvoice`, `getTotalPaidForInvoice`, the two summary queries the invoice list and the money screens use) leave out a link
  whose payment is deleted. Tests on real SQLite for both. NOT behind the switch: it only changes the result for a link whose payment is deleted, which is the bug.

## Not behind the switch (so the owner knows)

The read fix above, the `design=v1|v2` stamp on the Payments screens (the v1 screens now carry `design=v1`), and `Platform`-neutral Remote Config plumbing. Nothing else.

## Left for the owner / next steps (nothing started)

1. **A real `method` column** (additive Room + Flyway; Tier 1, with the sync agent).
2. **1 payment + N links**, after the readers above are made share-aware.
3. **Edit / Delete of a whole receipt** (the mockup's three dots), and a **PDF receipt** (Share sends the receipt as plain lines today; the slip's PDF still says "coming soon").
4. **Last method per user** is read from the client's latest receipt of this form, not stored.
5. The old v1 form's known defects stay as they are while the switch is off (P-01 surplus lost, P-03 date ignored, P-19, P-26...): v2 is their answer; turn v2 on, do not patch v1.
6. New words are English until translated (`RuntimeText`, no catalogue entry): Receive payment, Received, Due, Pay, Balance, Total, Left, Save, Not saved, Undo, Saved, Done, Share, Paid, Cash, Bank, Cheque, Card, Wallet, Ref, Search, Client, open, No invoice.

## Events (AGENTS-EVENTS.md)

- Screens: the nav host's `screen_view` for `customer_list` (the picker), `receive_payment`, `receive_receipt`. Taps: auto-captured, ids `ReceiveForm.save_1`, `.client_1`, `.date_2`,
  `.method_3`, `.method_item_4`, `ReceiveTable.pay_2`, `.reset_1`, `ReceiveReceipt.undo_2`, `.done_3`, `.share_4`, `ReceivePicker.client_2`, back arrows.
- **`design=v1|v2`** on every event while a Payments screen is up (`PaymentFormDesignStamp`, the `LedgerDesignStamp` pattern; screens `customer_list`, `payment_form_list`,
  `create_payment_form`, `payment_slip`, `receive_payment`, `receive_receipt`). Absent elsewhere. Read it only with one of these `screen`s (another code space from the paywall's and the Ledgers').
- **`payment_added`** still fires once per receipt, after the write, with `source` (`payments_screen` from Tools, `saved_invoice` from an invoice), `invoice_count`, `over_balance`, `entry_count=1`, and from v2:
  `manual_split`, `method` (closed words), `has_ref`, `back_dated`, `entry` (`tools|invoice`), `ms_on_form`, `advance`. No amount, name, note, reference or id. A repeat of an already-written attempt sends nothing.
- **Two coded rows**, because nothing is pressed: `payment_save_failed` (`reason` `refused|invalid`, `invoice_count`, `exception_class`) and `payment_undone` (`outcome` `done|failed`, `invoice_count`, `seconds_after_save`).
- `EveryPaymentWrittenIsReportedTest` now also counts the form's `gateway.record(` as a write that must report.

## Panel measurement plan (a feature is not done until the panel measures it, AGENTS §7.10)

**Not built in the panel in this run** (no backend or panel change was allowed); the events above carry everything. To build, with invented numbers through the real road:

| Number | Denominator | Declared expectation | Guardrail |
|---|---|---|---|
| Payments recorded per active user (`payment_added` rows / users with a session), by `design` | users active in the period on that design | v2 at least as many as v1 | not fewer saves per opening of the screen |
| Share of saves split over 2+ invoices (`invoice_count >= 2`) | `payment_added` rows | v2 above v1's 22 receipts of 760 payments, since the split is now visible | a split with `manual_split=true` is a user choice, not a defect |
| Save failure rate (`payment_save_failed` / (`payment_save_failed` + `payment_added`)), by `reason` | save attempts | under 0.5% | any `invalid` row is a bug to open at once |
| Undo rate (`payment_undone` outcome `done` / `payment_added`), and `seconds_after_save` | saves | a few percent; a high rate means the form invites mistakes | `outcome=failed` must be 0 |
| Time to record (`ms_on_form` median and p90 of `payment_added`), by `design`; v1's is `screen_view create_payment_form` to its `payment_added` | saves | v2 under 40 s median | not slower than v1 |
| Advances recorded (`advance=true` share), `back_dated` share | saves | informational | v2's `over_balance` agrees with the ledger's minus balances |

Silence check: a day with `screen_view receive_payment` and no `payment_added` nor `payment_save_failed` from one user is an abandoned form, counted, not an error.

## Verification (2026-12-03, on the Mac, through the queue)

New tests: domain 30 (`ReceiptAllocationTest` 22, `ReceiptUseCasesTest` 8), data 11 on real SQLite (`AReceiptIsWholeOrNotAtAllTest`), paymentForm 25 (view models 16 + 4, rules 5),
core:analytics 6. Module totals, all green: domain 500, data 930, paymentForm 31, feature:document:invoice 417, feature:customer 116, core:analytics 160, core:remote 17, composeApp 489.
`:composeApp:compileKotlinIosSimulatorArm64` compiles. `tools/analytics/shared-id-check.sh` passes. Not green: `core:analytics:iosSimulatorArm64Test` (the Kotlin/Native runner's own
"Should have reached EOF when reading the id" error, no failing test recorded; known before this work). Screen-map shots (844 and 740 dp, font 1.0 and 1.5, light and dark) are in
`mockups/shots-payment-v2/`; looking at them found and fixed: a method word broken across two lines, a client's name broken mid-word beside a wide figure, an empty date line pushing the receipt's invoice
numbers up, and uneven field heights.

**Not verified:** hands-on use of the form on a phone (the keyboard, the date picker, the method menu, the inline Pay field, Share), a push of a receipt to the real server, the
dirham's sign order in the picker (it drew `0.00` before the sign in the Robolectric picture), translations, the iOS build on a device. At 360 x 740 dp with the keyboard up and a long client name, one table row is
visible above Save (the amount and Save stay on screen; the table is a scroll away).

## Addendum 2026-12-03: editing and deleting a receipt (owner, urgent: the whole payment area consistent when the switch is ON, unchanged when OFF)

**Built on** branch `feat/payment-form-v2` (commits `7488ec422`, `0b279217e`, `73e167692`); not pushed, not released, no Remote Config, backend untouched. Defaults the owner set for urgency (overridable later): one payment row per invoice under one shared receipt number; an advance on the last/newest paid invoice in brackets; method in `notes` and Ref in `referenceNumber`, no schema change.

### The screens that exist today (what was found)
- **Tools -> Payment Tracking client list -> the client's payment list -> receipt slip:** view only. The slip has no edit or delete (its Edit-looking icon is the PDF button, "coming soon"). The Ledgers client page only opens the slip.
- **The invoice payment sheet** (`PaymentBottomSheetScreen`, `PaymentItem`, `DeletePaymentDialog`) is the ONLY place a payment is edited or deleted today. It is a different form from the Payments form (its own fields, its own method picker, one payment at a time). It is reached from the create-invoice screen, the edit-invoice screen (payments held in memory and written when the invoice saves) and the saved invoice's Receive Payment (written at once through `ReceivePaymentRecorder`).
- With the switch ON the saved invoice's Receive Payment already opens the v2 form instead of the sheet.

### v2 behaviour (switch ON; OFF is exactly as before)
- **Finding a receipt.** The Payments list and the client page open the v2 receipt screen (not the slip); the list's "Add Payment" opens the v2 form; the v2 form has a history icon that opens the client's payments list. A receipt = the live payments of one client with the same number made in the same save; an older payment is a receipt of one.
- **Edit uses the same v2 form:** amount, date, method, Ref; the `Invoice | Due | Pay | Balance` table pre-filled with the receipt's split (Due is what was due WITHOUT this receipt: its own share is added back); amount change re-splits oldest first; a split the automatic one would not give opens as by hand; Save is off until the rows add up; the title is the receipt number.
- **Edit is one transaction** (`PaymentDao.editReceipt`), keeps the number and the receipt's moment: a payment whose invoice keeps a share keeps its id and is UPDATED (a CREATE if never sent); a new invoice gets a new payment under the same number (CREATE); a removed invoice loses its payment and link (DELETE of each); an unchanged payment is not touched. A payment with 2+ links, or a receipt deleted since it opened, is refused (an edit never brings a deleted receipt back). The user's own words in a note are kept; only the `Method:` line is replaced.
- **Idempotent and not double counted.** The same edit twice writes nothing the second time (also with the original ids, as a retry after a lost answer: a new payment's id derives from the receipt and invoice). A refused write rolls everything back. Reads never count a deleted payment's links; tests check every invoice's paid figure.
- **Delete** (receipt menu, Delete) takes every payment and link of the receipt in one transaction at once, no question, with `Deleted` + Undo for 6 s. A deleted record is never brought back by an update (`ASaveNeverUndoesADeleteTest`), so Undo of a delete writes the receipt again under its OWN number on new rows (the server sees the old ids deleted and new ones created).

### Events (AGENTS-EVENTS)
`payment_edited` (coded: `invoice_count`, `amount_changed`, `invoices_changed`, `day_changed`, `method_changed`; no money); `payment_deleted` (coded: `invoice_count`); `payment_save_failed` with `action=edit|delete` (absent = a save); `payment_undone` with `of=delete` (absent = a save). `payment_added` does not fire for an edit. Taps are auto-captured: `ReceiveReceipt.menu_5/.edit_6/.delete_7`, `ReceiveForm.history_5`. `design=v1|v2` already stamps the list, slip and receipt screens.

### Open gap (not closed; money stays right per invoice, but the receipt and its number then disagree)
With the switch ON the invoice payment sheet is still reachable from the create-invoice and edit-invoice screens and still edits or deletes ONE share of a receipt on its own. Options, the owner chooses:
1. **Lock it:** for a payment carrying the `Method:` marker (made by v2) the sheet shows it read-only and says nothing more (signs only); to change it the person opens the receipt. Cost: one more tap; the old sheet keeps editing older payments.
2. **Send it to the receipt:** tapping such a payment in the sheet opens the v2 receipt (Edit/Delete). Cost: leaves an unsaved invoice being created/edited, so it needs a "save first" rule; only offered for an invoice that is already saved.
Recommended: option 1 (small, safe, no navigation from an unsaved invoice).

### Needs the owner's approval (not done, not faked)
- A real `method` column (additive Room `@AutoMigration` + Flyway + DTO + server). Until then method lives in `notes`.
- A PDF receipt (Share sends plain text; the slip's PDF says "coming soon"). Also still open: 1 payment + N links (readers first), a stored last-used method, two offline phones taking the same number.

### Panel measurement additions (to build with invented numbers through the real road)
| Number | Denominator | Declared expectation | Guardrail |
|---|---|---|---|
| Edit rate: `payment_edited` / `payment_added` | receipts saved in the period | a few percent; a high rate means the first save invites mistakes | `invoices_changed=true` share is the "put it on another invoice" case |
| Delete rate: `payment_deleted` / `payment_added` | receipts saved | low single digits | compare with the old way (deleting an invoice's payment in the sheet) |
| Undo-of-delete rate: `payment_undone` `of=delete` outcome `done` / `payment_deleted` | deletes | informational; high means deletes are accidental | `outcome=failed` must be 0 |
| Save-failure rate by action: `payment_save_failed` per `action` (save, edit, delete) / attempts of that action | attempts | under 0.5% each | any `reason=invalid` is a bug to open at once |

**Not verified:** hands-on use of edit/delete on a phone, a real server receiving an edit or a restored (re-created) receipt, translations of the new words (Edit, Delete, Deleted, Not deleted, Not undone, More, Payments).

## Addendum 2026-12-04: the sync review of the receipts, eight risks proven or disproved (before 1.5.7)

Read from `feat/payment-form-v2` against the sync owner's policy and `kaam/research/stranded-work-2026-12-03.md` section 3. Everything stays behind `payment_form_v2_enabled`
(default false); the switch OFF changes nothing. No schema change, no backend change. Tests are on a real SQLite through the real repositories, queue, handlers and push
(`AReceiptSurvivesTheOutboxAndKeepsTheInvoiceRightTest`, 14 tests; the server is modelled by replaying the pushes in order). A test written for a fix was not run red before it
(the fixes are new code the test cannot compile without, or a stamp and a rounding the old code plainly did not do); the "not a risk" rows were run and are green.

| Risk | Verdict | What was found / fix | Test | Owner-gated |
|---|---|---|---|---|
| R1 invoice status after a receipt | **Real, differently from the review.** The old Payments form's PAID was a LOCAL write only (`updateInvoiceStatus` sets no sync state and queues nothing), so the server and a second phone never read it; v2 wrote no status at all. | New `SettleInvoicesUseCase` (the saved invoice's Receive Payment rule): the status is worked out from the payments (`calculatedStatus`) and written with its queued invoice UPDATE only when it differs, after a save, an edit (old and new invoices), a delete and an Undo of a delete. A receipt's PAID is undone by an edit down (to Partial) and a delete (to Unpaid). DRAFT and CANCELLED keep their status; VIEWED stays VIEWED; PAID cancels reminders as the old write did; a refused status write never fails the receipt. | `r1PayingInFullMakesTheInvoicePaidAndSendsItsUpdateOnce`, `r1AnEditDownThenADeleteThenAnUndoWalkTheStatusBackAndForth`, `r1ADraftAndACancelledInvoiceKeepTheirStatus`, `r1TheOldFormsStatusWriteWasLocalOnlyAndQueuedNothing` | none (v1 left as it is) |
| R2 edit stamp vs the phone clock | **Real.** The server refuses an update older than its own copy for good; an edit stamped `now` on a slow clock, or over a row from a fast-clock phone, would be refused. | The edit's stamp is `max(now, row's own time + 1 ms)` for the payment and the link (the HLC-style rule of 0058 which no other app edit applies yet; only the receipt edit is changed). | `r2AnEditOnASlowClockStillCarriesALaterStampThanTheRowItEdits`, `r2TwoEditsInTheSameMillisecondStillMoveForward` | A receipt another phone edited meanwhile is still refused (a true conflict): the stranded-work card, not this change |
| R3 parents first | **Disproved.** A receipt on an unsent client and invoice is pushed client, invoice, payment, link in one push, with the same queue rows (same priority) the old form wrote; the server's planner also orders groups by dependency. | none needed | `r3AReceiptOnAnUnsentClientAndInvoiceReachesTheServerAfterThemJustAsTheOldFormsDid` | a client/invoice stuck for causes B/C (the research note) still refuses its receipt, as the old form's payments |
| R4 id reuse after a delete | **Not reproduced.** Across A to B to A, delete then Undo then edit, and edit twice, no payment id is written again after its delete (ids come from the receipt and invoice, a taken or deleted id is skipped for the next). Undo of a delete makes NEW ids by design (a deleted record is never brought back by an update); the outbox shows the DELETEs of the old ids before the CREATEs of the new. | none needed (documented) | `r4MovingAReceiptFromAToBAndBackNeverReusesAnId`, `r4DeleteThenUndoThenEditUsesNewIdsAndTheOutboxShowsTheDeleteBeforeTheCreate`, `r4EditingTwiceWithTheSameValuesKeepsTheSameIds` | none |
| R5 undo / delete meeting an unsent or in-flight create | **Not reproduced.** A delete before the first push sends at most a deleted copy and never a CREATE after the DELETE; an Undo pressed while the CREATE is in flight leaves the server deleted, the phone deleted and the outbox empty. The existing never-sent and in-flight rules cover it. | none needed | `r5ADeleteBeforeTheFirstPushNeverLeavesALiveRowOnTheServer`, `r5AnUndoWhileTheCreateIsStillInFlightLeavesTheServerWithTheRowDeleted` | none |
| R6 two decimals | **Real.** The server keeps two decimals and rounds half-even; the repository wrote the amount as given (a third decimal travelled and was changed on the way). The form's own split was already in whole cents. | Every payment and link amount is rounded to two decimals, half away from zero (the app's own `toMoneyAmount`), at the repository boundary of a save and an edit, so the server never has a tie to break. The auto-split of dues with 3 or 4 decimals adds up to the received amount to the cent and settles at the cent on every phone. | `r6AnAmountWithMoreDecimalsIsRoundedHalfAwayFromZeroBeforeItIsWritten`; domain `dues written with four decimals split to the cent...`, `a due a third of a cent over is not owed...` | none |
| R7 same number on two phones | **Partly real, cannot be closed in the app.** The server has no uniqueness on the number (none in the model or the migrations), so two phones can take the same number. The grouping of a receipt is NOT by the number alone: it is client + number + the millisecond the receipt was made, which survives the DTO round trip and which an edit gives to a payment it adds. | none in the app | `r7TheMomentAReceiptWasMadeSurvivesTheTripToTheServerAndBack`; domain `a receipt keeps its group when the same number was used on another phone another moment` | **Proposal, not built:** a `receipt_id` column (additive, nullable) set by the phone for every payment of a receipt, used as the group key and as a uniqueness check with the number; needs a Room + Flyway + DTO change |
| R8 the method word | **Not a risk as built.** The stored line is `Method: <English label>` from a constant; the screen shows the translated label through `RuntimeText`. | none needed | domain `the stored method line stays English under an Urdu interface and reads back`; feature `the screen says the method in the interface language and the stored note stays English` | the Urdu branch must keep `ReceiptMethod.label` untranslated and translate in `text()` only |

**Rebase note.** The Urdu interface branch `feat/urdu-interface` was built on an earlier commit of this branch; after these commits it needs rebasing onto `feat/payment-form-v2`.

**Counts after the review fixes (Mac queue, 2026-12-04):** domain 507, data 953, feature:paymentForm 51, core:analytics 160, composeApp 489, all with 0 failures; `:composeApp:compileDebugKotlinAndroid`, `:composeApp:compileKotlinIosSimulatorArm64` and `:composeApp:assembleDebug` pass; `tools/analytics/shared-id-check.sh` passes. New: data 14 (`AReceiptSurvivesTheOutboxAndKeepsTheInvoiceRightTest`), domain 4, paymentForm 1. Commits `a0175c44b` (R1), `01eec3a71` (R2, R6), `ec6a5b072` (tests). Not verified: a real server receiving an invoice-status UPDATE after a receipt, a second phone pulling a receipt, hands-on use.

## Addendum 2026-12-22: a new invoice takes the advance; one receipt is printed on one paper

The owner reverses the 2026-09-30 rule quoted above ("never carried onto the next invoice"), by voice on 2026-12-22: a client who has
paid in advance must not be asked for that money again on the next invoice. The newer words stand.

| Point | Rule |
|:--|:--|
| New invoice, client holds advance (same business, same currency) | A "From advance" line appears by itself, up to what is still owed; a tap leaves the advance alone, a second tap uses it |
| At Save | No money is made: the old receipt is split again (a share on the new invoice, the rest on none). A draft moves nothing |
| Money on a deleted invoice | Counts as advance again |
| Print: the receipt's own invoice | The whole amount received (the newest invoice that existed when it was received), with ADVANCE (CREDIT) |
| Print: every other invoice of that receipt | Its own share only |
| Print: an invoice paid from the advance | FROM ADVANCE row; AMOUNT PAID only for money received now |

Why the print rule: two invoices both showing the money as received read as paid twice (75,000 on one, 69,345 on another).

Not done: removing the line on the EDIT screen of an already saved invoice deletes that share as any payment delete does; iOS and the
old native look are not covered for the new row; not behind a Remote Config switch; no event of its own.

## Addendum 2026-12-23: nothing in an invoice is kept without Save

Owner, 2026-12-23. Built on the bundle m branch, local only, not released.

| Where | Rule |
|:--|:--|
| Payment form opened inside an invoice | Its Save AND Delete are provisional. The invoice's Save writes them; Discard drops them |
| Payment form opened outside an invoice | Writes at once, as before |
| Edit Invoice | No write without Save, lines included. The 1 s line autosave is removed |
| Back with changes on Edit Invoice | Asks: Save or Discard (touching outside stays) |
| Printed money received | The word is RECEIVED; a share of a bigger receipt, or money received earlier, names the receipt number |
| The receipt's own invoice | Still prints the whole amount received |
| Stamps | A PAID design of the user's takes the automatic stamp's place; any other stamp stands beside it |

What was given up: the autosave was protection against losing an edit when the app is killed (crash, system kill). From this change such
an edit is lost. A hidden draft could bring the protection back without writing to the invoice; not built.

Not covered: the native legacy-look PDF does not print receipt numbers. A PAID stamp saved before designs were tagged counts as "other".
