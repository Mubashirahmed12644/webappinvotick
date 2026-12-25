# 0280 — Web money: totals per currency, and an expense the web cannot store is refused

- **Date:** 2026-12-25
- **Status:** built on a local branch (`fix/web-currency-safety`), not deployed
- **Decision:** the web never adds two currencies, and refuses to save an expense whose currency the server would get wrong.
- **Why:** a currency belongs to the client or supplier and never changes once set (owner, 2026-12-25; 0278).
  `POST /v1/expenses` takes no currency and stamps the business's, so a web save for a supplier in another one would
  write the wrong currency for good.
- **Totals:** the lists (expenses, payments, estimates, each client's card) show one total for each currency. The
  dashboard and the invoice summary card show one currency with a chooser when there are two or more (0264's default);
  the pick is not remembered. The app's expense card (0278) shows the business currency only; the web shows all.
- **Rejected:** saving the expense in the business currency anyway (wrong money, and it fixes the supplier to it);
  sending the currency and hoping (the server drops it); leaving other currencies out of a list's total (looks like
  lost data).
- **Consequences:** when `POST /v1/expenses` accepts a currency, send it and remove the refusal.
