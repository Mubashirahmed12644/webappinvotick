# 0262 — Invoice remarks, and the user chooses where they sit

**Date:** 2026-12-07. **Status:** being written for 1.5.9 (not in 1.5.8). **Owner:** a customer asked for remarks near the top
of the invoice; shown two real samples (`kaam/research/remarks-samples/`), "the customer liked both, put both in Settings".

**Decided**
- One optional Remarks per invoice (not per item), typed in the create and edit form, 200 characters. Stored in the existing
  `notes` field (no schema change).
- Two placements: **A** inside the Bill To column; **B** full width below From / Bill To / Details. A choice in app Settings.

**My defaults (the owner can change them)**
- B is the default.
- The position is written onto the invoice when it is saved, so changing the setting never moves remarks on invoices already
  saved or shared.

**Owner, later the same day:** make it place itself too. **Auto** (new default): under From and Bill To, as wide as both,
beside Invoice Details, so a short header uses its empty space. Settings: Auto / Full width / Below Bill To.

**Rejected:** shipping only one placement. Using Terms & Conditions or the item description for remarks.
**Found on the way:** the app's create and edit wrote `notes = null`, so a phone edit could erase web notes; the native
`invoicePdf` module draws no notes.
**Measurement:** `has_remarks` and `remarks_position` on `invoice_created_success`; the panel read is owed before release.
