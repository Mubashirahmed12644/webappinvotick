# 0285 — What 1.6.8 changed about paying is read on Release Impact

- **Date:** 2027-01-01
- **Status:** built on branches, not deployed. Android 1.6.8 (134) went to Play at 99 % on 2026-12-31. The expectations
  below are **proposals** (the owner has set none). They were written after the release and before any app event of 1.6.8
  was read; one count of store orders was read to see how a free trial is stored (3 yearly trials, 1 monthly trial,
  1 monthly paid, 2026-12-30 to 2027-01-01).
- **Decision:** one Release Impact section, "1.6.8: pricing screen, 3 din ka trial, Send sheet", with four cards, on one
  new read (`GET /v1/webpanel/release-impact/release-168`).
- **Why:** AGENTS.md section 7 rules 10 and 11.
- **Rejected:**
  - reading the monthly trial as 1.6.8 against 1.6.7: the trial is an offer in Play and both builds pick the free offer,
    so a build split cannot see it. It is read by date, before and after;
  - reading the pricing layout per phone: no event says which layout was drawn, so the card compares builds;
  - a money figure on the trial card: it counts orders; money stays on the Revenue page.
- **Consequences:** no migration, no app change, no Remote Config write, no new event.

## The numbers

| Card | Split by | THE number (denominator) | Proposed expectation | Guardrails | Switch off |
|---|---|---|---|---|---|
| Pricing screen and Continue | build (134+ against 132-133) | bought or started a trial (phones that saw the paywall) | not under 1.6.7 | invoice makers who shared, 5 pt; phones with a crash or ANR, 2 pt | new release |
| Premium sheet button "Try N days free" | build | pressed Get Premium (phones that saw the sheet) | more than 1.6.7 | invoice shared within 30 min of a PDF sheet, 5 pt | new release |
| Send sheet stays under the paywall | build | share confirmed within 30 min (phones that saw the sheet) | not more than 5 pt under 1.6.7 | same, 5 pt; sheet left with nothing picked, 5 pt | `send_choice_enabled` = false |
| Monthly 3-day trial | date (from 2026-12-30 21:00 UTC, equal days before and after, 14 at most) | monthly started, trial or paid (phones that saw the paywall) | monthly starts up, starts of any plan not down | starts of any plan, 0.5 pt | Play Console: deactivate offer `free-trial-3d` |

- **Beside them:** Continue and its results (success, Play's screen closed, failed), the plan chosen, paywall views, the
  Download sheet's own funnel, the Send sheet's funnel and its median seconds, and on the trial card the store's own
  orders (monthly and yearly, trial and paid, lifetime, not yet priced) and monthly trials that turned into money
  4 days later.
- **A "wahi din" row** on the pricing card compares 1.6.8 with 1.6.7 phones from 2026-12-30 21:00 UTC only, because most
  1.6.7 rows are older than the trial.
- **Method:** shares with Newcombe intervals; under **100 phones a side** nothing is judged. Not randomised: a difference
  is "associated with the release". Our own phones, debug builds and test or our-own store orders are out.
- **Read at:** 24 h, 7 d, 30 d from the first 134 event. The trial's money line needs 4 days for each trial.

## What can mislead

- Two changes started together (1.6.8 and the monthly trial, both about 31 December). The build cards can carry the
  trial's effect and the trial card can carry 1.6.8's. Read the "wahi din" row and both cards side by side.
- Phones that update first are not the phones that update last.
- 1.6.8 keeps events after an account switch, so 1.6.7 may be slightly under-counted.
- The trial card's equal windows are short in the first days, and days of the week differ.
- `release-impact.monthly-trial-from` (server setting) moves the trial's start; it is typed by hand.

**Left out, and said on the page:** money and refunds, iOS, return and uninstall, which layout a phone saw, yearly trial
conversion, the banner's retry on reconnect, the exit sign-in invite (on the "Signup at exit" section), the events-after-
account-switch fix itself, countries.

## Events read (none new)

`premium_purchase_result`, `premium_sheet`, `stamp_wall_shown`, `stamp_wall_outcome`, `second_business_gate`,
`template_wall_free_look_tap`, `send_choice_link`, `send_choice_pdf`, `screen_view` (`premium_scr`, `send_choice`),
`invoice_shared_success` (`purpose=reminder` excluded), `invoice_created_success`, `app_cold_start` (`prev_exit`); store
orders from `purchase_charge` (a free trial is a first order of amount 0).

## Cost

The build cards read those event names of builds 132+ inside the chosen range on the name index; the trial card reads
paywall views and Continue results over at most 28 days; orders are read on `idx_purchase_charge_updated`, 5,000 rows at
most. Each statement has a 15 s cap; past a row cap the page shows no number.

## Silence (Health Centre, no new page)

`feature-events-arriving` now judges `premium_purchase_result` and `premium_sheet` on build 134 (rare events: 7 days,
1,000 phones).

## Verified / not verified

Verified on a throwaway database with invented phones and orders (`ops/harness/release-impact/seed_and_check_r18.py`):
751 batches through `POST /v2/analytics/track` and 15 store orders, every number of the four cards and the Health Centre's
silence facts against figures written by hand, all passing (`--drop-version`, 1.6.8 sent as 1.6.7, fails 65 checks); the
panel page in headless Chrome on a desktop and at 390 px (`tools/feature-sections-page-check.mjs` with
`RI_SECTIONS=168`). **Not verified:** any production app event, the read's time on production's volume, and an iPhone
view (the trial card has no orders there).
