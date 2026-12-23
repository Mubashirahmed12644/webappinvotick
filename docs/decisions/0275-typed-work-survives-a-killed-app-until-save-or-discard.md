# 0275 — Typed work survives a killed app, until Save or Discard

**Date:** 2026-12-23. **Owner (voice):** what a person is filling in is temporary until they decide; if the app is closed from
recents or crashes, the work is found at the same place. "Poori app mein". The payment form inside an invoice is temporary work of
the invoice in process. The templates strip and the invoice's own design also show in the Edit Invoice preview.

**Built (app, branch `test/bundle-2026-12-21m`, commits `c402fbf1d`, `af2cbcfae`, local only):** drafts for new and edited invoices
and estimates, expenses, Receive Payment (inside an invoice too), business, client, item and line forms, terms and bank dialogs.
Kept on every change; cleared on Save, Discard and sign-out.

**Chosen:** continuous writes, not on app exit (a crash gives no exit).
**Rejected:** reopening the last screen automatically (not asked; work is restored when the screen is opened again).

**Open:** editing an existing business or client and closing without Save keeps the changes, and those forms have no Discard button.
Copied (duplicated) invoices keep no draft.

**Measurement:** none; no new feature to read on the panel.
