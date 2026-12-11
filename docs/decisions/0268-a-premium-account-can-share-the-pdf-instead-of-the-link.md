# 0268 — A premium account can share the PDF instead of the link

**Status:** built 2026-12-11 on the same branches as 0267. **Not released, not deployed.** Meant for 1.6.2 (126). Switch
`share_as_setting_enabled`, default ON (off hides the row and everyone follows the share mode).

## What the owner asked (2026-12-11, voice)

The default stays the link for everyone, premium included (the link's preview card is our marketing). A premium user can
change a setting "Share as: Link / PDF"; with PDF chosen, Share sends the PDF file, for invoices and estimates. A free
user sees PDF with the premium crown and gets the paywall. The Remote Config share mode keeps working for everyone else.

## The rules as built

- Menu -> Settings -> **Share as** (next to Remarks position) **and Tools -> Share as** (owner, 2026-12-11: it should be
  in Tools too). One dialog (Link, PDF) and one stored value behind both doors.
- One rule, one place (`ShareDelivery`): PDF is sent when the person chose PDF **and** is premium now **and** the switch is
  on. Otherwise Remote Config's `invoice_share_mode` / `estimate_share_mode`, exactly as before.
- Lapsed premium: shares as everyone does; the choice is kept and returns with premium. The dialog shows Link meanwhile.
- Free press on PDF: paywall, `entry=share_as_pdf` (0155). Nothing is stored. No ad and no existing paywall changes; the
  free Download button is untouched.
- A premium account's own PDF share sends **the file alone**: no invite link in the message (0147: nothing of ours on a
  premium account's document). The Remote Config "pdf" mode and the ledger share keep their message as before.
- The PDF is the one Download and Print make, terms included, no Invotick footer for premium.
- Estimates: the PDF share now records `estimate_share_sheet_opened` / `estimate_shared` (`mode=pdf`) and marks the
  estimate Sent on a confirmed pick. Before this, an estimate shared as a PDF was counted nowhere.
- Per phone, like Remarks position (not synced).
- "Send reminder" is a text message with the link; it is not the Share button and is unchanged.

## Rejected

- **PDF as the default for premium.** The owner: the flow starts only when the user changes the setting.
- **A second share button.** One Share button; the setting decides what it sends.
- **Keeping the invite link on a premium PDF share.** It is the same advertisement the footer rule removed.
- **A choice inside the invoice's template settings.** It is not part of a template; Remarks position's place is where
  the app's own document choices live.

## Measurement

- `invoice_shared_success` and `estimate_shared` carry `mode=pdf` (confirmed picks only).
- The setting's own taps `share_as_link` / `share_as_pdf`, with `locked` (true = a free account, got the paywall).
- Opening from Tools is `tools_share_as_click`; from the side menu `DrawerTiles.drawer_item_share_as`.
- Panel: Release Impact, receipts section, card **share_as_pdf**.
- The ONE number: phones on PDF now (latest kept press), out of phones that pressed a choice. Free presses are shown beside.
- Expectation: at least 50 % of phones on PDF then share a PDF. Guard: fewer than 50 % of those who chose PDF are back on
  Link.
- Limit: a premium phone that never opens the dialog is not in the base (it is on Link by default). "How many premium
  users chose PDF" is the card's count x, not a share of all premium users.
