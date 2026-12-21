# 0273 The business books and the shared business selection each have a remote switch

Date: 2026-12-19. App branch `integrate/1.6.5-candidate` (commit `bb3be71b5`), local only: not pushed, not released, no Remote Config
value written. Owner's rule behind it: every behaviour change that touches money or the stored selection must be undoable without a release.

## The two keys

| Remote Config key | Code default | Meaning of `false` |
|---|---|---|
| `business_entity_books` | `true` | Each business no longer keeps its own books: the 1.6.4 receipt, numbering and ledger rules come back |
| `shared_business_selection` | `true` | "All businesses" is no longer one stored flag: each screen keeps its own again, as in 1.6.4 |

Both are **on** in code, and **on** when Remote Config cannot be reached or the value cannot be parsed (a 1 s read, then the
default; `readRemoteSwitch`, `remoteSwitchIsOn`). Only the text `false`, `0`, `off` or `no` turns one off. Defaults also sit in the
android and iOS defaults maps and in `RemoteConfigRepository` (interface default `flowOf(true)`, which is what desktop uses). Each
key has a boolean DataStore twin, written on every refresh like the other switches.

## What `business_entity_books` OFF does

- The business of a payment and a receipt is the dashboard's (the account default), not the invoice's; the `CrossBusinessReceipt`
  refusal is not raised, and a receipt edit does not check for two businesses.
- The receive form has no form business, no Business row and no refusal; the client's invoices are all offered; an advance is stamped
  with its client's business; the receipt paper's business is the stamp first, as in 1.6.4.
- The number is the highest of the whole account plus one (the 1.6.4 rule), not the highest of the business. Uniqueness is checked per
  business in both modes, so **a flip can never produce a duplicate number inside one business** (test: the flip test in
  `TheBusinessBooksSwitchNumbersAndStampsTest`).
- Client page, statement, client list "Received" and the Receive picker count every payment of the client row again.

## What `shared_business_selection` OFF does

- The stored `all_businesses_selected` flag reads as false and is never written (neither on nor off). Estimates, Analytics, the Receive
  screens and the Payments list therefore show the stored business, as before 1.6.4.
- Invoices and Ledgers keep "All businesses" in their own memory again, and leave it by the 1.6.4 rule
  (`DefaultBusiness.leavesAllBusinessesFor`: only when the stored business has just appeared in the list).

## What OFF does NOT undo (stored data stays)

- No stored row is rewritten, in either direction: payment and receipt numbers already issued, stored business stamps, an
  already-stored selection flag. Receipts made while the switch was on keep their numbers and stamps. Turning the switch back on
  reads them as before.
- **Not gated, by design:**
  - `PaymentSyncHandler` keeping the local business stamp on a pull. Reverting it would make a pull blank stamps that exist, which is
    a row rewrite. It stays.
  - Additive UI (the All card, the "+ Add Business" row, the pencil beside a business, the one Select Business sheet everywhere) is
    additive and needs no switch. Under `shared_business_selection` OFF the All card on screens that read the stored flag is still
    drawn but does nothing there (the write is refused), because the sheet is one shared component.
  - The Receive picker scoped to the dashboard business (`664fa8bd4`) and the Receipts list business sheet (`1f93cab1e`): the first is
    gated only for the counting of payments, the second is a view and is not gated.
- The app-open ad rules (`oneAdPerForeground`) are a separate, older key and are unchanged.

## Rejected

- One combined key: the selection and the books are separate risks and one must be undoable without the other.
- Gating by reverting stored data (renumbering, restamping): breaks the additive rule and risks duplicates.

## Open (Webinvotick AGENTS.md rule 10): the panel does not measure these yet

Owed before the switches are read as a result: a panel section for each key with its denominator (phones on the build, split by switch
state), the guardrails (duplicate payment number inside one business: expected 0; receipts refused with `CrossBusinessReceipt`; the
count of receipts per business), a synthetic data set with a known answer run through the real road, and the silence check. Written
here as open; not built. Until then a switch is a safety lever, not a measured feature.

## Verified and not verified

Verified by unit tests (ON, OFF and default each). Two were mutation-checked: ignoring the shared-selection switch in the repository and ignoring the books switch in the receipt number both fail the suite. **Not verified: any phone or
emulator run, any Remote Config fetch on a device, iOS runtime.** The gate result is in the work report.
