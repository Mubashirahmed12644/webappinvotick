# 0263 — Add Item is the first invoice's plate on the keyboard

**Date:** 2026-12-07. **Status:** coded for 1.5.9 on app branch `feat/invoice-remarks` (`8eb8a5830`, `bd5bb4768`); not
released. **Owner:** a customer said adding an item is slow; he approved the playable design the same day.

**Decided**
- "+ Add Item" opens the plate on the keyboard with Product Name only. Matching saved items drop down; otherwise
  "+ Add name". Then Unit Price and Quantity, one button, Add.
- The first-invoice flow is unchanged. Kill switch `quick_add_item_enabled` (absent = on).

**Rejected (owner, "more confusing"):** a list of recent items with plus buttons, a quantity card, a second button, a tap
counter. Add nothing he did not ask for.

**Open:** the item EDIT screen in the same plate is designed and waits for his approval; saved taxes, categories and unit
types must stay searchable, renamable and deletable if it is built. The panel read and its synthetic-data test are owed
before release.
