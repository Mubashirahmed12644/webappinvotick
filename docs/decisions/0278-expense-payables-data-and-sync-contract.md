# 0278 — New expense form and Payables: data and sync contract

- **Date:** 2026-12-25
- **Status:** decided (design approved by the owner, 0277); built on local branches, not deployed
- **Decision:** an expense saved by the new form is paid only as far as supplier payments say; every expense that
  existed before counts as paid in full on its own date. All changes are additive, and nothing a user sees for old
  data changes.

## 1. Tables

### `expenses` — five new nullable columns

| app (Room) | server (MySQL) | meaning | NULL means |
|---|---|---|---|
| `expenseNumber` TEXT | `expense_number` VARCHAR(40) | `EXP-0005`, editable | old expense, no number |
| `slipNumber` TEXT | `slip_number` VARCHAR(60) | the supplier's own reference | none |
| `currency` TEXT | `currency` VARCHAR(8) | ISO code, stored at save | unknown: read as the supplier's business currency |
| `customCategory` TEXT | `custom_category` VARCHAR(60) | a category the user made | none |
| `tracksPayment` INTEGER | `tracks_payment` BOOLEAN | paid only by `supplier_payments` | old expense: paid in full on its own date |

### `supplier_payments` — new, flat, one row per (voucher, expense)

`id, userId, businessId, merchantId, expenseId (NULL = advance on no expense), voucherId, voucherNumber, date (day),
mode, amount, currency, note` plus the usual sync and soft-delete columns, and on the phone only `status`
(NULL, `CANCELLED` = in the Deleted list, `PURGED` = deleted for good; section 9). A voucher is the rows that share `voucherId`; its amount is
their sum. Paying a supplier balance writes one row for each expense it settles, oldest first (expense date, then
id), all with one `voucherId`, number, date and mode. No foreign keys on either side: a money record is never
refused because a parent has not arrived yet.

`mode` is the app's `PaymentMethod` name: `CASH`, `CARD`, `BANK_TRANSFER`, `CHECK`.

## 2. Money rules (one place in the app reads them)

- Old expense (`tracksPayment` not true): paid = total.
- Tracked expense: paid = sum of its live payment rows, plus its share of the supplier's **spare money**;
  due = total − paid, never below zero.
- Spare money, per supplier and currency = live payment rows with no expense, rows of an expense that is deleted, and
  whatever rows exceed an expense's total. It is applied to that supplier's unpaid tracked expenses oldest first
  (date, then id) when reading; nothing is written. What is left over is an advance with the supplier.
- Supplier balance, per currency = totals of live tracked expenses − amounts of live payment rows of that supplier
  (negative = advance). "Cash purchase" is not a supplier in Payables.
- **Cash Book "Out"** = live old expenses (their date, mode unknown) + live payment rows (their date and mode).
  A tracked expense itself never counts. So no number that exists today changes.
- Supplier statement: Billed = every live expense of the supplier, old ones included; Paid = payment rows, plus each
  old expense on its own date. Old expenses therefore never move a balance.

## 3. Currency

- A new expense stores the currency of its business (the app's one currency source) at save. An edit keeps it.
- A payment takes the currency of the expense it pays, never the business's currency of today.
- Totals are kept per currency and never added together. One voucher is one currency.
- **Old expenses have no stored currency.** They are read as their supplier's business currency (what the Cash Book
  does today). So that a later change of the business currency cannot relabel them, both migrations write that code
  into the empty column once: Room 10→11 on each phone, Flyway on the server. Neither touches `updatedAt` or the
  sync state, so nothing is re-sent. A row whose business has no code stays NULL and is read as before.
- The server also stamps the business's code on an expense that arrives from an old app with none.

## 4. Numbers

- `EXP-NNNN` per business: one above the highest `EXP-` number the phone holds, deleted rows included. No year.
- `PV-yy-NNN` per business and year over `supplier_payments`, with the receipts' rule (0266): a voucher in the
  Deleted list or deleted for good holds no number, so the last number comes straight back and a middle number is not
  handed out again.
- Two phones offline can produce the same number. Accepted, as for receipts: ids are unique, numbers are labels.
  Nothing is renumbered.

## 5. Own categories

`category` stays a built-in name; an own category is sent as `category = "Other"` + `customCategory`. The custom
name applies only while `category` is `Other`. An old app shows "Other"; if it edits the expense it does not send
`customCategory` and the server keeps it; if it picks another category, that one wins.

## 6. Cash purchase

One merchant per business, named "Cash purchase", with an id derived from the business id (each byte XORed with a
fixed mask), so two phones create the same row. It is an ordinary merchant to the server and to old apps. It is
allowed only when the expense is paid in full.

## 7. Sync

- New push/pull group **`supplierPayments`**, applied after `expenses` (priority 21). Ownership is checked against
  the merchant and expense when the server holds them.
- **Absent keeps.** Old apps do not send the five expense columns: the server keeps what it has
  (`dto.x ?: existing.x`). The app does the same on a pull from an older server. `tracksPayment` never goes back to
  false. `""` clears `slipNumber` or `customCategory`.
- **Capability:** `GET /v2/sync/features` (USER, GUEST, ADMIN) answers `{"payables": true}`. Until the app has had
  that answer in this process, it does not send supplier payments, or expenses that carry any of the new fields
  (`tracksPayment`, `expenseNumber`, `slipNumber`, `customCategory`). They wait in the queue: no attempt is counted
  and nothing is reported. Everything else syncs as before.

| | old server | new server |
|---|---|---|
| **old app** | as today | sends no new fields; server keeps them; unknown `supplierPayments` group in a pull is ignored (`ignoreUnknownKeys`) |
| **new app** | new expenses and payments wait on the phone; nothing is lost, but they are not backed up until the server is deployed | full |

**Deploy order: backend first.** Rolling the backend back after the app is out would let an old server accept an
expense update and drop the new fields; the phone keeps its own copy, but do not roll back across this.

## 8. Guest → account, and account removal

- App: `UserMigrationDao.migrateAllUserData`, `GuestDataDao`, `AccountPurgeDao`, `DatabaseStatsDao` and the sync
  repair tables all list `supplier_payments`.
- Server: `GuestWorkClaim.MOVED_TABLES` and `ClosedAccountEraser.STEPS` list it.

## 9. Deletion and restore

**One payment (a voucher)**, the way a receipt is deleted today (0266):

- Delete: every live row of the voucher is soft-deleted and marked `CANCELLED`; the deletes are queued. The expense's
  balance, the statement, the Cash Book and the numbering follow, because all of them read live rows only.
- It is listed under "Deleted" with Restore and Delete for good. Delete for good only marks the rows `PURGED`; nothing
  is sent again.
- Restore writes **new rows** with new ids (the server refuses to revive a deleted record), under the old number if it
  is free, else the next one, and says so in one line. Each expense takes back at most what it owes now; what it
  cannot take (paid meanwhile, or deleted) goes into one advance row with no expense. The voucher's total never
  changes.
- The Deleted list is per phone, as for receipts: the mark is not sent to the server.

**An expense:**

- Soft-deletes its payment rows, on the phone (queued as deletes) and on the server (also when the delete comes from
  an old app). The confirm dialog says that recorded payments go with it. The money then leaves the Cash Book, as
  deleting an expense does today. These rows are not marked, so they are not in the Deleted list and keep holding
  their numbers.
- A voucher that paid several expenses keeps its other rows; its amount drops by the deleted row.
- A payment that arrives for an already deleted expense is stored: it is money someone recorded. It is spare money
  of that supplier (section 2).

## 10. Editing

- An old expense stays old: the form edits it as before and offers no Credit/Paid.
- A tracked expense with a payment keeps its supplier, business and currency; its total cannot go below what is
  paid; its payment rows are not changed by an edit (including the date).

## 11. Remote Config

`expense_payables_enabled`, default ON; only `false` turns it off. Off: the old Add Expense form is used for new
expenses, and the Payables row stays only if the phone already holds tracked expenses or payments. The money rules of
section 2 always apply, so turning it off loses and relabels nothing.

## Rejected

- **A voucher table with a child list of allocations (or JSON on the expense).** Two levels to sync and repair; a
  flat row is one record, sums correctly on its own, and survives a partial push.
- **Reusing `payments`.** That table is money received from customers: it would leak into the customer ledger,
  receipt numbers and G1.
- **Marking old expenses with a payment row each (backfill).** It would create thousands of records, sync them all,
  and change nothing a user sees.
- **Leaving old expenses' currency empty.** A later currency change would relabel old money.

## Consequences

- Not built here: web expenses screens, admin panel, panel measurement (AGENTS.md §7.10: the feature is not done
  until the panel measures it).
- Slip photo storage and the free limit of 10 belong to `feat/expense-slips` and merge separately.
