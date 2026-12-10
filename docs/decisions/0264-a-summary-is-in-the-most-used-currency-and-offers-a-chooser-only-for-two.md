# 0264 — A summary is in the most used currency, and offers a chooser only when there are two

**Status:** decided by the owner on 2026-12-08. Built on the app branch `feat/receipt-pdf`, not released.
Supersedes the **default** in [0081](0081-every-money-screen-totals-in-the-chips-currency.md); the rest of 0081 stands.

**Policy:**
1. All amounts in one currency: no currency chooser, exact figures in that currency. A choice made earlier is not applied.
2. Several currencies: the chooser appears. Until the user picks, the summary is in the currency on the **most documents**
   (their number, not their money). The pick is remembered per business, as before.
3. The choice changes the summary only. Rows, invoices and receipts keep their own currency and amount.

**One rule, one place:** `summaryCurrencyFor` (app, `domain`): pick, else most used, else business currency, else account
default. A tie goes to the business currency.

**Screens:** invoices card, client ledgers, client page and statement, business ledger, Analytics, receipts card.
The estimates list keeps its own chip (not named by the owner).

**Choices made while building** (open to correction):
- Documents are the invoices that count as money; drafts and cancelled ones do not vote.
- A tie that does not include the business currency goes to the account default, else the first code in order.
- All Businesses has no pick: most used, tie to the account default.
- Analytics counts every invoice of the business, not only the dates on screen. Expenses can make it mixed but do not vote.
- A client whose own invoices mix currencies converts into the business's summary currency, as the list's card does.

**Switch:** Remote Config `summary_currency_most_used_enabled`, default ON (absent = on). `false` restores 0081 and each
screen's earlier chooser. No Remote Config value has been written.

**Rejected:** the currency holding the most money (rejected in 0081: it moves with the amounts).
