# 0247 — The client page gets one bottom bar (B1); a payment's number is PR-26-0001 and its statement line names its invoice; Tools says "Receive payment"

**Date:** 2026-12-04. **Owner's words:** "karo shuru" (on `mockups/ledger-client-page-bottom-bar-2026-12-04.html`, B1);
"yahan likho payment receive" (the Tools row); from a customer's statement screenshot: the payment line should say which
invoice it paid, and receipt numbers should read `PR-26-0001`.
**Built on:** app branch `feat/ledger-payment-urdu` (worktree `kaam/worktrees/invoice-kmp-app-urdu`), each its own commit.
**State:** built and tested on the Mac, **not pushed, not released, not installed on a phone, no Remote Config written.**

## 1. The client page's bottom bar (B1)

- One bar under the body, the same under the Picture and the Rows: **Print | Share | Download**, an icon over a short word,
  Share the one filled button. At least 57 dp, growing with the font; a word shrinks to its third, never cut. Mirrored in
  Urdu (Print on the right). It acts on the statement of the period on screen, through the statement screen's own view
  model (one per client and period): the same PDF, the same print dialog, the same save, the same result events.
- **Zoom left the bar**: a small `1x / 2x / 3x` chip in the picture's top corner (48 dp to touch), steps 1x, 2x, 3x, back
  to fit. Pinch (to 5x) and double tap are unchanged. The chip keeps the zoom's id `ledger_picture_zoom`, with `zoom`
  (`in|out`, as before) and a new parameter `to` (`1|2|3`, the step the press reaches).
- **The top bar lost the paper icon** (it only opened the statement screen; its actions are on the bar now). It keeps back,
  the client's name (wraps, never cut), Edit, and the Picture/Rows switch. The mockup's "menu (Edit client, Details)" was
  not built: today's Edit icon stays and there is no separate Details screen to open.
- **The tab bar**: the app already hides it on the client page (`shouldShowBottomNav` lists the Ledgers LIST only); the
  screen-map frame had drawn it. The ad/Claim strip is untouched.
- **Events:** the bar's presses keep the statement screen's ids `CustomerLedgerTopBar.print`, `.share_pdf_2`,
  `.download_pdf_3`, so their history continues. Results: `pdf_print_result`, `pdf_download_result` (`document=ledger`) as
  before, and a **new `pdf_share_result`** (coded, one per Share press, beside its tap, as the other two):
  `document`, `outcome` = `sheet_shown` | `failed` | `refused`, `exception_class` on `failed`, `reason=not_loaded` on
  `refused`. Never a file name, a name or an amount. The old "PDF shared successfully" toast is gone: the sheet coming up
  is all the app knows, the person may still cancel it. Download still says the existing "Saved in Downloads" (the mockup's
  "Saved · Statement.pdf  Open" would need a new sentence and an Open action: not built).
- **Measured (screen-map, statement picture's window, light):** 844 dp: 415 → 534 dp at 1.0, 381 → 443 dp at 1.5;
  740 dp: 311 → 381 dp at 1.0, 246 → 309 dp at 1.5.

## 2. Payment numbers: PR-26-0001

- One function makes every new number (`PaymentNumbers.next`): `PR-` (payment received), two-digit year, four digits
  growing past 9999 (`PR-26-10000`). Used by the receive form's receipt and by `CreatePaymentUseCase` (old form, the
  invoice's payment sheet).
- The year's sequence counts both spellings, deleted payments included: after `PAY-2026-0003` comes `PR-26-0004`; a number
  is never reused. **Stored numbers are never rewritten.** Everything that reads a number takes both spellings (they are
  plain text; the receipt groups by text). No schema, no server uniqueness.
- Found on the way: the old form and the invoice's sheet numbered by a count of this year's live payments whose
  `strftime` read a stored epoch as a Julian day: it answered 0, so every such payment was `PAY-<year>-0001`. They now take
  the real next number. The sheet's unsaved entry no longer shows a `PAY-<epoch ms>` placeholder.

## 3. The statement says what a payment paid

- A payment line's Description: **"Payment received against TL2612002"**, one row per payment, each naming its own invoice
  (an old payment linked to two names both); none linked (an advance, old data): **"Payment received"**. Invoice lines are
  unchanged. One source for the picture, the PDF/Share/Print and the Rows view (under the payment's amount).
- In all 18 languages, hand-written through the runtime catalogue; in Arabic, Persian and Urdu the number is isolated
  (`⁨…⁩`) so it stays left-to-right (Urdu: "انوائس ‹no.› کے مقابل رقم وصول").
- The picture's Description cell takes two lines inside its row, then shrinks; it is never cut.

## 4. Tools: "Receive payment"

The Tools row said "Payment Form"; it now says the payment form's own title, in every language the same words as that
screen (`rt_receive_payment_4fb21454`). Its id `tools_payment_form_click` is unchanged. Its subtitle ("Collect payment
details") was not changed.

## Rejected

B2 (zoom as a fourth slot: dead in Rows), B3 (`− +` split: the most crowded at 1.5x), keeping the tab bar (three stacked
bars, 68 dp more). Rewriting old `PAY-` numbers (a number on a receipt already sent must stay what it was).
