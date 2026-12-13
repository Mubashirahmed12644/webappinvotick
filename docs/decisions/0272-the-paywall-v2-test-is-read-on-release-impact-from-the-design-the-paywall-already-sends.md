# 0272 — The paywall v2 test is read on Release Impact, from the `design` the paywall already sends

**Status:** **LIVE since 2026-12-13** (owner: "kro deploy usko bhi"). Built 2026-12-12 as decision 0270 on branch `feat/paywall-v2-ab-read`; renumbered 0272 on 2026-12-13 because the no-price reasons already held 0270 (registry row 179 stays theirs, this one is row 180). Backend `stage` `f83e3e76` (pipeline 3191509117 green; `GET /v1/webpanel/release-impact/paywall-design` answers 200 on production), panel `main` `6d67842` (Vercel READY).

## What the owner asked (2026-12-12)

Paywall v2 is live at 50 % through Remote Config for Android builds from 1.5.9 (template v127, condition `paywall_v2_builds`),
and the code default is 50 % on `feat/paywall-v2-default-50`. His goal: **see the A/B result in the admin panel.** Nothing on the
panel split the paywall by design.

## The question, written before the number (measurement-definition-of-done item 1)

- **The ONE number:** net revenue per paywall viewer, v2 against v1, in US dollars. Net = the store's amount after its fee, refunded
  and test charges out (`purchase_charge.usd_net_micros`, the read the main page already uses).
- **Denominator:** phones (distinct `app_instance_id`) that opened the paywall (`screen_view` of `premium_scr`) carrying
  `design = v1|v2` in the range. Phones, never rows; our own phones set aside by the same rule as the neighbouring reads.
- **Randomised.** Both arms are dealt by device bucket and both send `design`, so this is a like-for-like comparison, not a
  before/after. The sample ratio (v2 share of viewers against 50 %) is checked and the page says when it is off (|z| >= 3).
- **Declared expectation (reconstructed 2026-12-12, so it cannot be used to claim a win):** v2 must not earn less per viewer
  than v1. No lift number was written before launch, so none is claimed. The page prints this sentence.
- **Verdict rule:** none under 10 buyers (both arms together): the page says `data kam` and nothing is coloured. At 10 or more, the
  95 % Welch interval of the per-viewer difference decides: wholly above zero `better`, wholly below `worse`, else
  `no clear difference` (keep v1 until it is clear). A `worse` names the switch: **`paywall_design_v2_enabled` = false** in Remote
  Config, after the owner's yes. It puts the old paywall back; it does not weaken the paywall.
- **Beside it, never instead of it (mechanism and guardrails):** Continue rate (the shared button `checking_plans_6` in both
  designs), kharidar per viewer, the store sheet's results per phone (`success`, `user_cancelled`, `failed`, `pending`,
  `already_owned`, `launch_failed`), the share of phones whose paywall opened with no prices (`plans = none`), the failed share
  (`failed` or `launch_failed` over phones with a result; a rise of 5 points is flagged), the sample ratio, and a per-country split
  (leads, not results). Ads are untouched and are read in their own sections.
- **Read dates:** weekly at most. Scale, from the October baseline (1,783 viewers and 145 Continue presses in 30 days, 8 real
  buyers in the product's whole life to 2026-10-19): Continue, at about 900 viewers per arm a month, can show a 4-point lift in a
  month or so; the buyers will take months, so the page will say `data kam` for a long time, and that is correct.

## What was built

- **Backend** `GET /v1/webpanel/release-impact/paywall-design?platform=&from=&to=`, `@RequireRole(ADMIN)`, its own controller.
  Bounded by AGENTS.md 5a and decision 0141: range at most 31 days, `from`/`to` full instants, one statement with `MAX_EXECUTION_TIME(15000)`,
  two named indexes (`idx_analytics_events_name_ts` for the result and the Continue tap, `idx_analytics_events_screen_ts` for the
  screen), a row cap, release builds and Android only, our own phones flagged by `OurOwnAccounts` and `testing_devices`. Rows touched:
  the paywall's events of the range only (about 3,000 in 30 days). Cached like its siblings (`SectionRunner`: 20 minutes, stale shown
  at once, `too_slow` remembered, never a partial number). Answers codes and numbers; the words are in the panel.
- **Join rules.** The Continue tap is auto-captured and carries no `design`, so it is joined by phone to the design of that phone's
  stamped rows. Tappers, results and buyers count only among phones that SAW the paywall in the range (a result whose view lies before
  the range is a data row, never silently dropped). A phone that carries both designs (a Remote Config change moved it) is set aside
  and counted; a viewer with no `design` (an older build) is `unknownViewers`, never read as v1. Revenue goes to the account of the
  phone's successful result; an account shared by two phones is paid once; charges are read to two days past the range because a store
  charge can be recorded a little after the press.
- **Panel:** one section on Release Impact, `PaywallDesignSection`, loaded only when it scrolls into view, with its own timeout,
  retries and loading state (`useSectionRead`), one new endpoint file and one line in the page. Words in Roman Urdu, "kharidar",
  versions not build numbers.

## Rejected

- **The A/B Tests page.** It reads phones from a `*_assigned` event, and the paywall test has none. Nothing could be read there.
- **A new event `paywall_design_assigned`.** One action, one event (AGENTS-EVENTS section 1.1): an assignment is not an action, the
  design already rides as a parameter on the three events that carry the paywall (`screen_view` of `premium_scr`,
  `premium_purchase_result`, `paywall_exit_reason`), and a new event would need an app release before any number could be read.
- **A `design` parameter on the Continue tap.** The tap is auto-captured; joining by phone costs nothing and needs no release.
- **Counting rows.** A phone opens the paywall many times; rows of one phone are not independent.
- **A verdict under 10 buyers, or colouring the Continue rate as a win.** With 8 buyers ever, a verdict would be noise presented as a finding.
- **Putting it in the main Release Impact read.** That page already ran past its limit once; the section has its own endpoint and
  loads when seen.
- **Splitting by app build** (v1 = old builds). Both arms run on the same builds.

## Tested with invented numbers (measurement-definition-of-done items 4 and 5)

Invented phones with a known answer: v1 100 viewers (PK 70, AE 30), 40 Continue, 4 buyers at $2.00 = $8.00 ($0.080 a viewer);
v2 100 viewers (PK 60, AE 40), 55 Continue, 8 buyers (five at $2.00, three at $5.00) = $25.00 ($0.250). Set aside: a build without
`design`, an iPhone, a debug build, a refused old build. Through the real road (app payload, `POST /v2/analytics/track`, stored rows,
the endpoint, the page in a real Chrome): the endpoint matched 36 of 36 numbers, the page 54 of 54, and each check was shown to fail
when one step was broken on purpose. The verdict on these numbers is `no clear difference` ($0.17 a viewer higher on v2, interval
-$0.031 to +$0.371), which is the right answer for 12 buyers.

## Not verified

- A real production answer: the panel has no production credential on this Mac (memory `panel-browser-test-harness`).
- That every installed build from 1.5.9 to 1.6.1 sends `design` on `premium_scr` (the 1.6.2 and 1.6.3 source does; older builds were
  not read). A build that does not shows up as `unknownViewers`, not as v1.
- The Health Centre silence check was not extended: a paywall that stops sending `design` shows on this page as `abhi shuru nahi`
  and a growing unknown count, but nothing alerts.
