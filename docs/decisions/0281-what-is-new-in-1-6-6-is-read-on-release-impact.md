# 0281 — What is new in 1.6.6 is read on Release Impact: Send as Link or PDF, PDF Premium, Receive Payment beside Send, the first invoice's Back ad, and the new screens

- **Date:** 2026-12-26
- **Status:** built on branches, not deployed. Every bar below is a **proposal** written before release; the owner has set none.
- **Decision:** the parts of 1.6.6 (assumed build 130) that had no card get one, read before/after by build. The owner had
  approved "Send Invoice asks Link or PDF" **with counting**; its card was missing.
- **Why:** AGENTS.md section 7 rule 10 (a feature is not done until the panel measures it) and rule 11.
- **Rejected:**
  - a new app event for the choice: the sheet's `screen_view` (`send_choice`), its two taps and the paywall's `entry`
    already say it;
  - reading a direct paywall (`send_pdf`) as a `premium_sheet` door: there is no sheet on that path since 2026-12-26;
  - putting Download and Print into the "five sheet doors" total (0279): they were free before, so the total would change
    its meaning;
  - a verdict on the new screens: no target was declared, so they are counted and the card says "sirf ginti".
- **Consequences:** four reads (`/release-impact/send-pdf`, `/first-back-ad`, `/new-screens`, and two new doors in
  `/premium-sheet`); no migration; the app is unchanged.

## The numbers (each with its denominator, proposed expectation and guardrails)

| Card | Switch | THE number (denominator) | Proposed expectation | Guardrails |
|---|---|---|---|---|
| Send as Link or PDF | `send_choice_enabled` | confirmed a share within 30 min of pressing Send (phones that pressed Send) | not lower than older builds by more than 5 pt | sheet closed with no pick <= 20 %; walled and not bought, still shared >= 50 %; seconds to share shown |
| Download / Print (PDF Premium) | `invoice_pdf_premium_enabled` | pressed Get Premium (phones shown the sheet), per door | at least 5 % | still shared within 30 min >= 50 % |
| Receive Payment beside Send | `invoice_next_steps_enabled` | recorded a payment within 24 h of an invoice (invoice makers) | not lower than older builds | invoice makers who shared, -5 pt |
| First invoice Back ad | `first_invoice_back_ad_enabled` | saw the ad (phones it was asked for) | at least 13 % (the old dashboard dialog) | two ads for one first invoice = 0; median wait <= 3 s; timeouts <= 2 %; errors <= 2 %; unreadable skips <= 1 %; share or payment in 24 h -5 pt; second invoice in 7 d -5 pt; purchase -1 pt; crash +2 pt |
| New screens | none | none: counted only (invoice makers) | none | none |

**Money beside the Back ad:** Back-ad money per phone that reached it, and all full-screen ad money in the first
invoice's day per phone, new against older builds (banner and non-dollar rows left out).

Lenses read: money (paywall, ad money), activation (G1 share or payment), speed (seconds to share, wait before the
dashboard), usage (sheet, buttons, screens), errors and crashes where a row is named. **Left out, and said on the page:**
return and uninstall (the release's own section), iOS, send by premium status, the ad dialog after the pick, estimates.

## Events read (none new)

`saved_inv_send_invoice`, `screen_view send_choice`, `send_choice_link`, `send_choice_pdf`, `premium_scr` `entry=send_pdf`,
`premium_purchase_result`, `invoice_shared_success` (`purpose=reminder` excluded), `premium_sheet`
(`entry=download_pdf|print_pdf`), `saved_inv_receive_payment_click`, `payment_added`, `first_invoice_back_ad`, the ad rows
with `placement=first_invoice_back`, `invoice_created_success` (`is_first_invoice`), `watch_ad_click`
(`position=before_save`), `app_cold_start` (`prev_exit`), and the new screens' views and taps.

## Silence (Health Centre, no new page)

`feature-events-arriving` now watches, from build 130: `send_choice_link`, `send_choice_pdf`, `first_invoice_back_ad`,
`saved_inv_receive_payment_click`, `adblock_gate`. Zero rows is "no data yet", then red. `premium_sheet` stays with
`hisaab-events` (0279).

## Verified / not verified

Verified on a throwaway database with invented phones (`ops/harness/release-impact/seed_and_check_r16.py`, round 16):
batches through `POST /v2/analytics/track`, the four endpoints' numbers against figures written by hand, and the panel
page in Chrome. `--two-ads` makes the double-ads check go red. **Not verified:** any production row; build 130 does not
exist yet, and `FIRST_CODE = 130` must be changed if the release takes another code.
