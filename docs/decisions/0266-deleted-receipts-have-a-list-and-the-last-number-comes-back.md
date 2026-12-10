# 0266 — Deleted receipts have a list, and the last number comes back

**Status:** built 2026-12-09 on `feat/receipts-deleted-list` (app, worktree `kaam/worktrees/invoice-kmp-app-deleted`), with the
measurement on `feat/measure-deleted-receipts` (backend and panel). App version **1.6.1 (125)**. Switch
`payment_deleted_list_enabled`, default ON.

## What the owner asked (2026-12-09)

- A **Deleted** chip next to All / Invoice / Direct / the month. Every deleted slip shows there and can be **restored** from there.
  Deleting a slip again from the Deleted list deletes it **for good**: it is in no list.
- A slip in the Deleted list **does not hold its number.** If the slip with the **last** number is deleted, the next new slip gets
  that number at once. If a **middle** slip is deleted, its number is not handed out again by the automatic numbering.
- Restore: the number is kept if it is still free. If it is taken, the slip takes the next free number and **one information line**
  says so (not a warning, not a question).
- No warning or confirmation dialog anywhere else.
- Reason (accounting): receipt numbers stay unique and in sequence, and a number that may be with a customer never belongs to two
  live receipts.

## The rules as built

| Case | Result |
|:--|:--|
| Delete a slip (switch on) | It goes to the Deleted list. It holds no number. |
| The deleted slip had the highest number | The next new slip is given that number (the sequence is one above the highest *live* number). |
| The deleted slip was in the middle | The next new slip is one above the highest: the gap is not filled. A number typed by hand is allowed to use a gap, as before. |
| Restore, number free | Comes back under the same number. |
| Restore, number taken by another live slip | Comes back under the next free number; one line: "Restored with a new number: ...". |
| Delete from the Deleted list | Gone for good: in no list, its number free, no question. |
| Undo within seconds of a new slip, or of a delete | A slip that was just saved and taken back never was: it is not listed and holds no number. A delete's own Undo is the same restore. |
| Switch off | The chip is hidden and a delete goes where it always went (hidden, number held). Nothing already listed is lost. |

A number held by a **live** slip is never given again, and the check is inside the same database transaction as the write
(`PaymentDao.insertReceipt`), so two taps cannot produce two slips with one number.

## How, without a new column or a server change

- **The marker is the payment's own `status`** on an already soft-deleted row: `CANCELLED` = in the Deleted list, `PURGED` = gone.
  The server stores `status` as plain text, the app falls back to COMPLETED for a value it does not know, so a 1.6.0 or older app
  and the live backend need no change. Deleted rows never reach another phone (a full pull sends only live payments), so the
  Deleted list is **per phone**, as the delete already was.
- Only a delete made by the owner from the receipt's screen, with the switch on, is marked. Internal deletes (an edit dropping an
  invoice, a draft replaced, an invoice deleted with its receipts) stay unmarked and keep holding their numbers: the conservative
  side. Siblings an earlier edit had deleted under the same number are marked gone at delete time so they cannot hold it either.
- **Restore writes new rows** with new ids (the server refuses to revive a deleted record), under the old number if free. The old rows
  leave the list in the same transaction. A row that is not in the list (live, gone, missing) refuses the restore.
- **Delete for good needs no new message to the server.** The delete was already pushed as a DELETE (a tombstone, like every delete in
  the app) when the slip was first deleted, or is still queued. The second delete only marks the row gone locally. Nothing is sent twice.
- Slips deleted **before** 1.6.1 are not in the list (they carry no marker). They keep holding their numbers as before.

## Money when a slip is restored (Tier 1)

Deleting a receipt already takes back what it paid on each invoice, and never changes a saved invoice otherwise. Restore does exactly
what the receive form does, with one rule (`ReceiptRestore.plan`):

1. Each invoice the slip paid takes back **at most what it owes now**: its total less what live payments already cover, to the cent,
   never below zero.
2. An invoice that is deleted, a draft, cancelled or otherwise not billed takes nothing.
3. Whatever an invoice cannot take goes to the **Advance** row. The slip's total never changes, to the cent. An advance the slip
   already had stays advance.
4. The invoice's status is brought up to date afterwards, as for every receipt. Nothing else on a saved invoice is touched.

Tested with invented numbers: unchanged invoice, an invoice that another receipt paid down while the slip was deleted, an invoice paid
in full, a deleted invoice, a cancelled invoice, an invoice missing from the phone, the total kept to the cent over four paid states.

## Rejected

- **Hold the number while the slip is in the Deleted list** (the earlier rule): it made the last number unusable and the sequence
  jump; the owner chose the opposite.
- **A warning or confirmation dialog** on delete, restore or delete for good: the owner asked for none.
- **Filling middle gaps automatically**: a middle number may be with a customer; reusing it would put one number on two documents.
- **A new Room column or a new server field** for "deleted from the list": a migration on every phone for a flag the existing soft
  delete and `status` can carry.
- **A server-side Deleted list shared across phones**: deleted payments never reach other phones today; a second source of truth for
  a deleted record is the kind of thing that breaks sync.
- **Putting the old rows back (un-delete)**: the server refuses revival of deleted records.
- **Marking every deleted payment as listed**: it would show an edit's dropped rows and drafts as deleted slips.

## Measurement (standing rule 10)

A sixth card on the Release Impact receipts section, from build 125: Deleted-chip opens per phone that opened the list, restores per
slip that sat in the Deleted list (a delete undone within 6 s excluded), the share restored under a new number, the share that moved
money to Advance, delete-for-good, and the failure share of restore and of delete for good as guardrails.

- Events: the chip press is the auto tap `ReceiptList.chip_deleted_17`; coded results `payment_restored` (`outcome`, `invoice_count`,
  `number_moved`, `advance_moved`, `exception_class` on failure) and `payment_deleted_forever` (`outcome`, `invoice_count`,
  `exception_class`). One action, one event; the presses of Restore and Delete for good are the auto taps `restore_18` and
  `delete_forever_19`.
- Declared: restore at least 10 %, new number at most 20 %, failures at most 2 %; under 30 rows nothing is judged.
- Switch to turn it off: `payment_deleted_list_enabled`.
- **Deploy order: the backend and panel go before the app reaches users.**

## Limits

- The Deleted list is per phone and starts empty on 1.6.1.
- A slip deleted for good cannot be brought back by the user; the server keeps its tombstone like every delete.
