# 0282 — What 1.6.7 put where the banner is: the banner A/B and the Premium strip are read on Release Impact

- **Date:** 2026-12-28
- **Status:** built on branches, not deployed. Android 1.6.7 (133) went to Play at 99 % the same day. The bars below are
  **proposals**; the owner has set none.
- **Decision:** one Release Impact section, "Banner ki jagah (1.6.7)", with two cards, on one new read
  (`GET /v1/webpanel/release-impact/banner-slot`). The owner asked: banner ad against the Premium strip in that space,
  which gives more value; and which side of the banner test is better.
- **Why:** AGENTS.md section 7 rules 10 and 11.
- **Rejected:**
  - calling the strip against the ad a test, or printing a winner: the strip is drawn only while a slot has no ad, so it
    never takes an ad's place;
  - a dollar value for a strip buyer: no event carries the price, and a free-trial start counts as `success`. The card
    prints the **break-even** instead: the ad money for as many showings as the strip had, divided by its buyers;
  - a `premium_scr` door card for the strip on the paywall-doors section: the funnel is on this card, beside the ad money;
  - reading ad clicks: the owner closed that topic on 2026-12-04.
- **Consequences:** no migration (`release_impact_chunk` keeps the days), no app change, no Remote Config write. The
  Health Centre now judges build 133 (see "Silence").

## The numbers

| Card | Switch | THE number (denominator) | Proposed expectation | Guardrails |
|---|---|---|---|---|
| Banner test, shared against control | `banner_shared_percent` = 0 | banner ad money per **banner phone-day** (a UTC day with any banner event) | shared uses fewer requests per impression, and its money per phone-day is not more than 5 % lower | invoice makers who shared, 5 pt; phones with a crash or ANR, 2 pt; premium bought shown beside, not judged |
| Premium strip beside the ad | `banner_premium_promo_enabled` = false | none judged: buyers per 1,000 strip showings beside ad USD per 1,000 impressions | none: it fills empty space | none |

- **Beside the ONE number:** requests per impression (lower is better), money per phone, per 1,000 impressions and in
  total, fill, impressions and strips per phone-day, and, inside `shared`, the same per gap step (`banner_gap_s`).
- **Strip funnel:** showed -> pressed -> paywall (`entry=banner_promo`) -> Continue -> bought or trial started.
- **Method:** phones are dealt to a side by a hash of the install id, so the sides are randomised. Money and requests per
  impression use a device-clustered bootstrap of the ratio of sums; shares use Newcombe. A phone seen on both sides (the
  share was changed) or with no arm is in neither, and counted on the page. Under **100 phones a side** nothing is judged;
  the strip card says "data kam" under 100 strip phones or 5 buyers.
- **Read at:** 24 h, 7 d, 30 d from the first banner row carrying an arm. The gap is raised one step only after 7 days or
  more with `shared` not worse, and only on the owner's click.

## What can mislead

- An ad counts once per request and refresh; the strip counts once per appearance, after 2 s. "Per 1,000" is not the
  same unit on the two sides, and the page says so.
- The arms draw the strip differently (`control`: the slot never loaded an ad; `shared`: no ad is held), so strips per
  phone-day may differ for that reason alone.
- Gap steps run on different days: compare them with `control`, not with each other. The main table pools every step in
  the range.
- Ad money is the SDK's estimate on the phone, US dollar rows only, not AdMob's statement.

**Left out, and said on the page:** Premium price and refunds, iOS, return and uninstall, per country.

## Events read (none new)

`ad_request`, `ad_loaded`, `ad_load_failed`, `ad_load_crashed`, `ad_shown`, `ad_impression_value` (all `type=banner`,
`banner_arm`, `banner_gap_s`), `banner_promo_shown`, `tap:<screen>:BannerPremiumPromo.open_premium`, `premium_scr`
(`entry=banner_promo`), `premium_purchase_result`, `app_cold_start` (`prev_exit`), `invoice_created_success`,
`invoice_shared_success` (`purpose=reminder` excluded). Release builds from 133, our own phones out.

## Cost

About 10,000 banner rows a day are read on `(app_version_code, event_name, event_timestamp)`, a day at a time and kept
(as the Ads SDK section does), 31 days at most, 15 s per statement. The strip's tap names are found by a loose index scan.

## Silence (Health Centre, no new page)

`feature-events-arriving` now watches `banner_promo_shown` and the `banner_arm` parameter on `ad_request` and
`ad_impression_value`. It was also **blind to every build above 128**, so the 1.6.6 events (from 130) were not being
judged; `AHEAD_CODES` now holds 133 so build 133 is. **Still open:** builds 130 to 132 are not in the release list, so
phones that stay on them are not judged.

With `banner_premium_promo_enabled` = false the strip's silence turns that check red: take the event off the list then.

## Verified / not verified

Verified on a throwaway database with invented phones (`ops/harness/release-impact/seed_and_check_r17.py`): batches
through `POST /v2/analytics/track`, 37 checks against figures written by hand (`--drop-arm` makes 2 fail), and the panel
page in Chrome on a desktop and at 390 px (`tools/banner-slot-page-check.mjs`, 44 checks). **Not verified:** any
production row, and the read's time on production's volume. No phone had Remote Config `banner_shared_percent` or
`banner_shared_gap_seconds` set in the console when this was written, so the app's defaults (50 %, 5 s) apply.
