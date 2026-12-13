# 0270 — A paywall with no price says why

**Date:** 2026-12-12
**Status:** **Backend and panel LIVE since 2026-12-13** (owner: "kro deploy usko bhi"; backend `stage` `f83e3e76`, pipeline 3191509117 green; panel `main` `6d67842`, Vercel READY; Billing Health shows "Why the paywall showed no price"). The **app side is not released** (no build carries `price_reason` yet): the page reads `not_recorded` for every view until one does.  Earlier status: built, local branches only. Owner said "shuru karo" for item E of
`kaam/research/premium-funnel-2026-12-11/report.md` ("Close the blind spots"). Branches: app `feat/premium-price-reason`
(off `release/1.6.3`), backend `feat/premium-price-reason` (off `origin/stage`), panel `feat/premium-price-reason`
(off `origin/main`), this file's branch `feat/premium-price-reason`.
**Tier 3** (analytics). The purchase flow is Tier 1 and **no purchase behaviour changed**: the 0208 retry schedule
(2, 5, 15, 30 s), the one-ask-at-a-time rule and "a priced plan keeps its price" are untouched; the tests that pin them
(`PricesAreAskedAgainTest`, `PaywallAsksForMissingPricesTest`) pass unchanged in what they assert.
Owned by the billing agent (`.claude/agents/billing.md`) with the user-journey agent for the events.
**Related:** 0208 (prices asked again; `plans`, `plans_ms`), 0155 (`entry`, `premium_purchase_result`), 0141 (harness),
0265 (Release Impact sections), AGENTS-EVENTS 1.7, 1.14, 1.15, 1.46.

## What the data said (report 2026-12-11, 30 days to 2026-12-11, release builds, test phones out)

- **89 of 817 paywall views (10.9 %) showed a plan with no price**, on 61 phones; 51 of them never saw a price at all.
- **24 of those views (17 phones)** are in countries with no price in the Play list. **The other 44 phones are in priced
  countries (Pakistan 12, France 9, USA 6): the cause is not recorded.** `plans=none` says a price was missing; nothing said
  why. A failed lookup, a Play that answered and left the plan out, and a connection that never came up all read the same.
- 0208's `plans` and `plans_ms` say how far the prices had got, not what stopped them.

## Decided

### 1. `premium_scr`'s `screen_view` says why (parameters on the existing event, never a new one: §1.1)

`plans` and `plans_ms` stay exactly as 0208 made them. New, all read once as the paywall opens:

| Parameter | Values | Absent means |
|:--|:--|:--|
| `price_reason` | `ok`, `billing_not_connected`, `store_error`, `product_not_returned`, `offer_missing`, `network`, `no_answer_yet` | a store that does not report (desktop), or a build before this one |
| `response_code` | Play's `BillingResponseCode` integer, as text | the store gave none (always on iPhone: StoreKit gives a sentence, not a code) |
| `response` | Play's word for it (`service_unavailable`, `billing_unavailable`, `developer_error`, `network_error`, `unknown_<n>` ...) | as `response_code`; the pair always travels together (§1.15) |
| `price_ms` | ms from the start of the run whose answer first completed the prices, to that answer | not every plan has a price (never, or not yet) |
| `unpriced` | product ids still without a price, comma-joined (at most three, ids only, never a price) | every plan is priced |

What each reason **sees** (§1.14: a name says what was seen, never why):

- **`ok`**: every plan has a price.
- **`billing_not_connected`**: the lookup found no billing connection and its 5 s wait for one ran out (Android), or this
  build has no App Store bridge (iPhone). `response_code` is Play's last setup code, when setup had failed.
- **`store_error`**: the store answered with an error, or the call threw. Android carries Play's code and word; a setup that
  never succeeded (`BILLING_UNAVAILABLE`, `FEATURE_NOT_SUPPORTED`, or three failed retries) is noted the same way.
- **`product_not_returned`**: the store answered **without error** and left at least one plan out of its answer. This is where
  "this country has no price" would show. **It does not say why** (an unpublished product and a country the product is not
  sold in look the same), so the panel splits it by country and the reader draws the conclusion from the count.
- **`offer_missing`**: the store sent the plan with nothing it can sell (no offer, no price; 0070's case).
- **`network`**: Play's own `NETWORK_ERROR`, or the App Store did not answer in 15 s.
- **`no_answer_yet`**: no lookup had finished when the paywall opened (it is asked again at once, so a price may still arrive).

**Names differ from the brief on purpose.** The brief proposed `product_not_in_store_for_country` and `timeout_still_pending`.
Both state a cause the app cannot observe (§1.14), and the first would be read as a verdict on countries before the count
says so. They are `product_not_returned` and `no_answer_yet`. Mapping, for anyone reading the brief: not-in-store-for-country
= `product_not_returned` read by country; timeout-still-pending = `no_answer_yet`. `offer_missing` is added: a plan the store
sent with no offer is a real, different case (0070) that would otherwise read as "left out".

**Also read (iPhone and Android):** a view whose reason is `store_error` with no `response_code` is a thrown error on Android
and every StoreKit failure on iPhone. StoreKit's failure text is a sentence, not a code (§1.14), so it stays out.

### 2. `premium_purchase_result` gains the price it was bought at

`price_micros` (the amount times a million, a number) and `price_currency` (the ISO code), from the plan the store priced for
this phone. Absent where the store gave none; never the formatted text. **A one-line addition at the collector** (`App.kt`).

**Not added, and why:**
- **The door (`entry`).** 0155 rejected it: the result joins its paywall view through the session and `event_timestamp`.
  That join has not been shown unreliable.
- **Seconds** (paywall open to press). The billing layer does not know when the paywall opened; it would need the paywall to
  hand the time to every attempt, which is more than one line. `premium_scr_close` already says how long the sheet was open.

### 3. The panel measures it: a drill-down of Billing Health, not a page

`GET /v1/webpanel/billing-health/price-reasons?from=YYYY-MM-DD&to=YYYY-MM-DD` (ADMIN; default the 30 days to today; at most
92 days, longer is refused, not cut). One bounded read of `premium_scr` views through `idx_analytics_events_screen_ts`:
**how many rows does it touch?** about 27 a day, so about 2,500 for the cap. Grouped in SQL, capped at 5,000 groups,
`MAX_EXECUTION_TIME(15000)`. Release builds, Android and iPhone; our own phones and `testing_devices` set aside.

**The number and its denominator.** A view **reports its plans** when its `screen_view` carries `plans` (builds from 1.5.1).
A view has **no price** when `plans` is `none` or `partial`. Headline: **no-price views / views that report their plans**
(baseline 89 / 817 = 10.9 %), with phones beside it. By reason: each reason's views as a share of the no-price views, and
its phones (exact per reason; a phone can be in two reasons, so they are not summed). By country: no-price views of that
country's reported views, its reasons, and under 10 views **counts only, no percentage** (DoD item 7). A no-price view
whose build sends no reason is **`not_recorded`**, never guessed (§1.7).

Shown on the Billing Health page (`/billing-health`, itself a drill-down of the Health Centre's billing card) as
"Why the paywall showed no price". Not a Release Impact section: it is not a release feature with two arms to compare, and
the standing rule is that anything that fails silently goes in the Health Centre's drill-downs, never a new sidebar entry.

### 4. Declared expectation (DoD item 1)

- **This change measures, it does not fix.** No expectation that the 10.9 % moves. Moving it is the next decision, taken from
  these numbers.
- **Expectation of the measurement itself:** on builds that carry it, **every** paywall view has a `price_reason` (0 views with
  `plans` and no reason), and within 14 days of the build reaching 99 % the share of `not_recorded` among no-price views
  falls under 10 %. A reason of `no_answer_yet` above 30 % of no-price views would say the lookup is too slow at open, which
  is a finding about 0208, not a fault here.
- **Guardrails (standard set):** crash and ANR rate; paywall views per viewer; Continue presses; `premium_purchase_result`
  rows per press (one); events per day (no new event: parameters only; about +40 bytes on 27 rows a day).
- **No kill switch.** The change adds parameters only; off is "not there".

## Rejected

- **A new event** (`paywall_price_state`, `plans_failed`). One screen, one event (§1.2); the reason is a parameter of the
  view that already carries `plans`.
- **The reason on `premium_scr_close`** (what the paywall had when the user left). It would say whether a price arrived while
  the sheet was open, which the open row cannot. It needs the shared bottom sheet to carry parameters on its close, a change
  in `core/ui` that touches every sheet. **Open for the owner**: worth doing if `no_answer_yet` turns out to be common.
- **`debugMessage` or any store text.** Free text; a sentence is not a code (§1.14), and it would be a new unbounded column.
- **Per-plan reasons.** The list of unpriced ids plus one reason covers the question; per-plan codes are a table of 3 x 7 for
  an answer nobody has asked for.
- **A country verdict in the app or the label.** The app does not know why a plan was left out; it knows it was.
- **A rollup table.** 27 rows a day; AGENTS.md 5a: pre-compute only what cannot be produced without scanning a large table.
- **A Release Impact card or a new page.** See above.
- **The silence check now (`ReleaseCatalog.PARAMS`).** It judges per build, and the first build that carries this is not
  known (`release/1.6.3` is versionCode 127 and does not contain it). Adding a line for a build that may not carry it would
  turn the Health Centre red after 48 h. **Owed at release** (DoD item 6): add
  `FeatureParam("screen_view", "price_reason", <first build>, "<version>", "why a plan had no price (0270)", minRows = 500)`
  and the build to `AHEAD_CODES`.

## Verification (counted fresh on 2026-12-12: cleaned test tasks, `--no-build-cache`)

- **App** (`feat/premium-price-reason`): `:domain` **858**, `:core:premium` **57**, `:feature:premium` **52**
  `testDebugUnitTest`, 0 failures; composeApp analytics + paywall tests **45**, 0 failures;
  `:composeApp:compileDebugKotlinAndroid` and `:core:premium:compileKotlinIosSimulatorArm64` compile.
  New: `WhyAPlanHasNoPriceTest` (14: every reason, the code and its word, price_ms, setup failures),
  `AppStorePriceReasonTest` (7), `PaywallSaysWhyAPlanHasNoPriceTest` (7). The two existing lookup tests changed only in how
  they build an answer.
- **Backend** (`feat/premium-price-reason`): full suite **2,397 tests, 0 failures, 1 skipped**, JDK 21, real MySQL.
  The first full run had 18 failures in four unrelated classes (`purchase_charge` "doesn't exist"): another session was
  using the same shared test schema at that moment; those classes passed alone and the full suite passed on the rerun.
  `PaywallPriceReportTest` 9, `PaywallPriceReasonOnARealDatabaseTest` 4 (app-shaped batches through
  `AnalyticsTrackingServiceV2`, the SQL broken on purpose: platform, build type, event time, screen), `WebpanelReadsAreBoundedTest`
  and `RouteAuditTest` green.
- **Data-travel, over HTTP** (harness round 14 on a throwaway MySQL database and a throwaway backend, 78 batches through
  `POST /v2/analytics/track`): **19 of 19** after one correction: the first run failed 1 of 19 because my expected value for
  the United States was wrong (8 views are under the 10-view line, so no percentage); the code was right and the script
  was fixed, nothing else.
- **Panel** (`feat/premium-price-reason`): `npm run check:price-reasons` 15 of 15, `tsc` clean, `eslint` no new problem
  (the 7 errors and 20 warnings are the branch's own), `next build --webpack` passes, and the page opened in a real browser
  against the throwaway backend shows the invented numbers below.
- **Invented-numbers set** (backend test, harness and panel check agree): 67 paywall views report their plans, 25 with a plan
  unpriced (37.3 %), 22 with a reason, 3 `not_recorded`; Pakistan 17 of 39 (43.6 %), Sudan 5 of 5 (under 10 views: counts
  only); 65 phones, 23 with a no-price view.

**Not verified:** a phone (no device was touched, nothing was installed); the iPhone runtime (compiled, shared tests run on
the JVM; `iosSimulatorArm64Test` was not run); what Play's `queryProductDetails` returns for a country with no price (the
code reads "OK with the product absent" as `product_not_returned`, Google's documented behaviour, never seen on a real
phone); the Health Centre silence line (owed at release, see Rejected).

## Needs the owner's word to ship

1. **A release** of the app branch (the parameters exist only in a build that contains it; the build number is not cut).
2. **A backend deploy** (push to `stage`) and **a panel deploy** (push to `main`): the card is empty until a build that
   sends `price_reason` has been used. Backend first, as with every measurement change. Neither touches schema or ingest.
3. The `ReleaseCatalog.PARAMS` line for the silence check, written when the build number is known.
