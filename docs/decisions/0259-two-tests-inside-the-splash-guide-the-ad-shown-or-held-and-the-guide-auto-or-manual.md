# 0259 — TWO A/B TESTS INSIDE THE SPLASH GUIDE: `splash_ad_arm` (the app-open ad shown or held) and `howto_mode` (the guide plays by itself or step by step)

**Date:** 2026-12-04. **Status:** built on app branch `feat/guide-real-invoice` (on top of `45df7b051`); not pushed, not released, no Remote Config written.
**Owner's words (2026-12-04):** two A/B tests inside the guide, only for phones that get the guide (`howto_arm=guide`); build 10.
**Related:** 0258 (the guide, its `howto_*` events), 0255 (instant start: the other splash-ad test), 0248, AGENTS-EVENTS §1.1 (one action, one event, parameters on the surviving event), the memory
`forms-gate-buckets-correlated-2026-10-27` (tests on one phone are NOT independent unless each has its own salt).

## 1. Test 1, `splash_ad_arm`: SHOW vs HOLD

- **What:** the splash's app-open ad is requested and loaded exactly as today (request path, preloader, 6 s budget, events untouched). Only the SHOWING is decided by the arm. `show` = today. `hold` = loaded, not shown:
  the splash ends at once with `app_open_decision` `outcome=held_by_test`; the loaded ad stays in the cache (it is not consumed and not discarded).
- **Nothing else moves:** interstitials, banners, the resume path, the landing path and the preload are not touched. Two consequences the panel must know: (a) an ad that loads AFTER the splash gave up is shown by the landing path
  in BOTH arms (that is path=`landing`, today's behaviour, not this test's); (b) a cached ad that a `hold` phone did not show on the splash can be shown by a later resume (path=`resume`). Both are separate rows with their own `path`, so the panel reads the splash path alone for the test and the whole-session ad money beside it.
- **Who:** only a phone dealt the guide (`howto_arm=guide`), on a splash where the guide is the plan. A phone dealt `ring` or `held_back` has no `splash_ad_arm` (absent = not in the test, never read as `show`).
- **Deal:** in the app, from the device-id bucket, its OWN salt `splash_ad_arm_v1`; the share of `hold` is the Remote Config text key `splash_ad_hold_percent`, code default **20** (the owner, 2026-12-04: 20 % hold, 80 % still see the splash ad). The key is the kill switch (`0` = nobody holds, also phones already dealt `hold`) and an override; on a first open the build's 20 is the real share (`rc_ms` is absent on 97.6 % of first opens). Stored on the phone for good (`splash_ad_arm`), stamped on events like `howto_arm`.
  A phone that has to wait for its deal when the ad is ready: the gate waits at most 600 ms for the guide's own decision; past that the ad is shown as today and the row says `splash_ad_arm=pending` (excluded from the comparison, counted so its size is visible).
- **Wire values (never change, §1.8):** `splash_ad_arm` = `show` | `hold`; `app_open_decision.outcome` = `held_by_test`.
- **Events (no new event):** the arm rides every event the gateway stamps (like `howto_arm`), and on `app_open_decision` it is also an explicit parameter with `path`, `ad_request_id`. `splash_ad_assigned` is NOT a new event: the deal is said on the existing `howto_assigned` row as parameters `splash_ad_arm`, `splash_ad_bucket`, `splash_ad_percent`, `splash_ad_percent_source`.

### Measurement (rule 10)

| | |
|---|---|
| **Number** | per arm: share of dealt phones that press "Create my invoice" (`howto_start_tapped`) AND share with `invoice_created_success` within 24 h of the deal AND share with `invoice_shared_success` within 24 h; plus steps completed (`howto_step_reached` distinct steps per phone) |
| **Denominator** | phones with `howto_assigned` `arm=guide` that carry `splash_ad_arm` in (`show`,`hold`), per build, per `howto_mode` (read the two tests crossed, never pooled); `pending` and absent excluded and shown |
| **Declared expectation** | HOLD lifts the press rate of Create my invoice and the 24 h first-invoice rate by about +3 pp on the first-invoice base (the owner decided to run it; the hypothesis is that the full-screen ad costs some phones their way into the guide). A flat result means the ad costs nothing in progress and HOLD loses revenue for nothing. |
| **Revenue side (shown beside, always)** | per arm, per phone: `ad_impression_value` sum (USD per 1,000 dealt phones), `ad_request` count, fill (`ad_loaded` / `ad_request`), impressions (`ad_shown`), `held_by_test` count (the ads loaded and not shown), splash wait ms (`splash_ready`), and the later ad rows (resume/landing) of the same phones. Revenue is read beside progress; the panel never prints a verdict without both. |
| **Guardrails** | steps completed; Create-my-invoice press rate; first-invoice rate (24 h); share rate; 1-day return and uninstall (from `app_cold_start` next day / the uninstall feed) per arm; splash drop-off (`howto_ended` outcome `left_app`); ad revenue per phone. HALT RULE for the panel: HOLD costs more than 15 % of the arm's ad money per phone AND shows no gain in the first-invoice rate after 7 days = say "ROLL BACK" and name the switch (`splash_ad_hold_percent` = `0`). |
| **Read by** | the Splash guide section of the panel (extend it, below). |

## 2. Test 2, `howto_mode`: AUTO vs MANUAL

- **AUTO** = the approved guide: four steps play by themselves, one pass, then "Create my invoice" + "Watch again".
- **MANUAL:** only step 1 (Add Business) plays by itself; at its end two buttons: a quiet "Watch again" (repeats ONLY that step) and a main right-hand button naming the next step ("Add Client"); tapping it plays only step 2, then "Add Item", then the last step (Preview & Save); after the last step the right button becomes "Create my invoice". The stepper follows (done ticked, current active). Skip stays.
- **Domain:** one clock, one rule: the clock plays a SEGMENT (`HowToClock.playSegment(n)`: its own window from the step's start to its end, then holds that state); the script is the same pure function of time. A pass of the whole guide is still `PASS_DURATION_MS`; in manual mode the four segments are that pass cut at its step windows.
- **Deal:** in the app, device-id bucket, OWN salt `splash_howto_mode_v1`, share of `manual` = Remote Config text key `splash_howto_manual_percent`, code default **50**; kill switch = `0` (all auto). Stored on the phone for good (`howto_mode`) and stamped on events. Only guide phones get it.
- **Wire values:** `howto_mode` = `auto` | `manual`. Absent = unknown (an older build, or no guide).
- **Events (parameters on existing events; one new tap row only where a new press exists):**
  - `howto_next_step_tapped` (new TAP ROW of the new button): `step` (the step that just ended: 1 to 3; `4` is never sent, step 4's button is Create my invoice), `next_step`, `watch_ms`, `howto_mode`.
  - `howto_watch_again_tapped` gains `step` (1 to 4 in manual; `0` = the whole guide in auto) and `howto_mode`.
  - `howto_start_tapped` (Create my invoice) gains `howto_mode` and `how` = `end_button`.
  - `howto_ended` keeps its outcomes and gains `howto_mode` and `steps_played` (how many steps began playing, 1 to 4).
  - `howto_mode` and `splash_ad_arm` ride every `howto_*` event, `app_open_decision`, `screen_view`, and the first-invoice events the guide section already reads (`invoice_created_success`, `invoice_shared_success`) through the gateway stamp, exactly like `howto_arm`.

### Measurement (rule 10)

| | |
|---|---|
| **Number** | per mode: press rate of Create my invoice (`howto_start_tapped` / phones shown), steps completed per phone (`howto_step_reached`), first-invoice rate (24 h), share rate, Watch-again presses per phone, time on the guide (`howto_ended.active_ms`), Skip rate |
| **Denominator** | `howto_shown` phones with `device_mode` shown (not `none`) and `howto_mode` in (`auto`,`manual`), per build, per `splash_ad_arm` |
| **Declared expectation** | MANUAL raises the share that reaches step 4 (the user chooses the pace and is not held by the loop) and the Create my invoice press rate by about +5 pp; it costs time on the splash (about +10 s). If steps completed rises but the 24 h first-invoice rate does not, the guide teaches and the user still does not create. |
| **Guardrails** | splash drop-off (`howto_ended` `left_app` and the 1-day return), first-invoice rate (24 h), Create my invoice press rate, ad money per phone (a longer splash does not change the ad, it can change when the ad is covered), uninstall, `ad_state` split |
| **Read by** | the Splash guide section of the panel |

## 2a. The coordinator's answers to the five questions (2026-12-04), as built

1. `splash_ad_arm` is dealt ONLY to phones dealt the guide ("inside this onboarding"). A ring phone is not dealt it and shows the ad as today.
2. Each test has its OWN salt (`splash_ad_arm_v1`, `splash_howto_mode_v1`), independent of `splash_howto_v1` and of each other.
3. `splash_ad_hold_percent=0` (the code default is 20) is a FULL kill switch: it ends the hold for everyone, including phones already dealt `hold` (they show the ad as
   today; the stamp stays `hold` for reading, the decision row says `shown` normally). Same for `splash_howto_manual_percent=0` (manual phones
   play auto from the next start; the stamp stays). The code default of the hold share is 20. A share of 0 deals nobody, so a share raised later still deals phones that were not dealt.
4. `howto_step_reached` fires in MANUAL at the moment a step starts playing (so steps played compare).
5. A held ad is simply not shown at the splash. Every other app-open path (resume, landing) is exactly as today; our code never re-shows it.
   Two honest consequences: the loaded ad stays in the cache, so the resume path can show it at a later foreground (its own row, `path=resume`);
   and a guide window with no room (`device_mode=none`) after a `hold` deal still holds (the `howto_shown` row says so, the panel excludes it).
   `app_open_decision outcome=held_by_test` is recorded once per start.

**Read these as SLOW tests (release-impact's KPI spec, `kaam/research/splash-tests-kpi-spec-2026-12-04.md`):** about 75 phones a day are dealt the
guide at the code's 50 %; inside the guide each arm of a 50/50 test gets about 37 phones a day. First invoice +3 pp on a 6-7 % base needs about 1,280
phones an arm = about 34 days; Create my invoice press +8 pp = about 16 days, +10 pp = about 11 days. First reading of the one number at the planned
n, never before 100 an arm, at most one look a week. The hold is estimated to cost about $5-6 of splash ad money per 1,000 dealt phones.

## 2b. The look of the last button (both arms) and of MANUAL

- **Create my invoice (AUTO and MANUAL):** the pill stays the app's normal BLUE primary button with its white label; ONLY the round disc holding the arrow is yellow
  (#FFD400) with a black arrow (#111; 14.6:1). The arrow nudges 4 dp to the end side (mirrored in RTL) in a 1.2 s loop and a soft yellow ring grows round the disc
  0 to 10 dp (alpha .55 to 0) over 2.2 s; both stand still under Reduce motion. Pressed: the disc #E8BE00, the button 0.97x. Rejected: a fully yellow pill (the owner's
  correction the same day). The yellow is a fixed brand call-to-action colour, listed in `tools/darkaudit/raw-colour-allowlist.txt`.
- **MANUAL visuals (design mockup v12):** while a step plays only a quiet strip "n/4 · name"; at its end "Watch again" (quiet, left, repeats ONLY that step) and a blue
  button on the right that names the next step with a small arrow (Add Client, Add Item, Preview & Save: the app's own words); after step 4 the right button is
  Create my invoice. Skip stays in the top row until step 4 ends; a rail dot can be pressed only for a step that has played. Step 4 (save, congratulations, invoice
  created, signature, stamp, share) stays one step for now (about 12.9 s). An ad mid-step pauses the one clock behind it and resumes from the same frame.
- **Debug only:** `--es splash_howto_mode manual` (or `auto`, `clear`) shows a mode on one phone; it is never dealt, stored or stamped.

## 2c. The area under the phone (design v14, both arms; coordinator's call)

- **One cell, two layers:** the end choices and a "playing" block are both always composed in the same cell and only their alpha changes; the cell is as tall as the
  taller (no fixed height); the hidden layer takes no touch and is not in the accessibility tree. A step starts: choices out 150 ms (ease-in), the text in 220 ms
  (ease-out, after 90 ms, rising 6 dp); a step ends: the reverse. Reduce motion: an instant swap, no rise, no pulse, no line.
- **Both arms show it** (otherwise the test would measure two changes). AUTO = the headline and the thin progress line; MANUAL = a pulsing glyph (the stepper's icon),
  the headline, a second line, and the line. Compact (short window or text over 1.15x): "n/4", the headline (17 sp) and the line, Skip (48 dp) at the end, hidden (no
  taps) while the two choices show. Headlines: Adding your business / client / an item / Saving your invoice (second lines: Your name on the invoice / Who the invoice
  is for / What you sold, with its price / Signed, stamped, ready to send); 18 languages, machine drafts for a native review. Light: the app's primary; dark: #FFD400.
  The line fills with the step on the script's own clock (ring progress), stops under an ad, fills from the right in RTL. No new event.
- **Large text:** at over 1.15x the "Watch again" button becomes an icon (52 dp x the text scale) so the pill keeps its room; the pair stacks only when the pill's
  label still does not fit (the mockup's `ico` / `stk`).
- **Create's disc (read from the mockup source):** 26 dp x the text scale, the ring 0 to 9 dp, alpha .65 to 0, ease-out over the first 70 % of 2.2 s; the arrow nudge 4 dp,
  ease-in-out, 1.2 s; pressed: the DISC goes #E8BE00 at 0.97x and the arrow stops (the whole button no longer scales). The pill's label is 15 sp, its padding 10 dp.
  The manual next-step button is the blue pill with a lighter round disc and a small arrow (no yellow).

## 2d. The rollout: three flows (owner, 2026-12-04)

Of eligible phones, by the code's defaults: **50 % no guide (control, `howto_arm=ring`)**, **25 % AUTO guide**, **25 % MANUAL guide** (`splash_howto_percent` 50 = guide vs
control; `splash_howto_manual_percent` 50 = manual vs auto inside the guide group). Inside the guide phones only, **20 % hold the splash app-open ad, 80 % see it**
(`splash_ad_hold_percent` 20). Asserted over 10,000 invented ids in `TheTwoTestsInsideTheGuideDealPlayAndReportTest` (within 2 points each, and the hold share
within 2 points inside each flow), so the three salts are independent. The three flows are compared on the same KPIs: first invoice in 24 h, share, Create my invoice
press (guide flows), steps reached, drop-off, ad money per phone, 1-day return and uninstall.

**Event coverage, checked end to end:** the control keeps its normal funnel events and carries `howto_arm=ring` on all of them (no `howto_mode`, no `splash_ad_arm`:
absent = not dealt). A guide phone carries `howto_arm=guide`, `howto_mode` and `splash_ad_arm` (the DEAL, kept even when a kill switch has ended the behaviour) on every
event the gateway builds (`HowToStamps`: the shared event path and the screen-view path), so `howto_shown`, `howto_step_reached` (once per step as it starts, both
modes), `howto_next_step_tapped`, `howto_watch_again_tapped` (`step`), `howto_step_replay`, `howto_demo_tapped`, `howto_skip_tapped`, `howto_start_tapped` (`how`),
`howto_ended` (`steps_played`), the leave rows, `app_open_decision` (incl. `held_by_test`), `splash_ready`, `invoice_created_success` and `invoice_shared_success` all
carry them. Known limits, not gaps: events sent before the splash's early read (the first moments of a cold start) carry only what the phone restored; a phone that
is not dealt a guide on a later splash (it now has an invoice) keeps its stamps for reading; a debug-forced variant is never stamped.

**Debug launch for all variants (a debug build only; the extras change behaviour, never stamp or store, and are inert in release):**
- control (no guide): `--es splash_howto_force off`
- AUTO guide, ad shown: `--es splash_howto_force on --es splash_howto_mode auto --es splash_ad_arm show`
- AUTO guide, ad held: `--es splash_howto_force on --es splash_howto_mode auto --es splash_ad_arm hold`
- MANUAL guide, ad shown: `--es splash_howto_force on --es splash_howto_mode manual --es splash_ad_arm show`
- MANUAL guide, ad held: `--es splash_howto_force on --es splash_howto_mode manual --es splash_ad_arm hold`
- back to the real deal: `--es splash_howto_force clear --es splash_howto_mode clear --es splash_ad_arm clear`

## 3. Independence (the lesson of `forms_gate`)

Three salts, three tests on the same phones: `splash_howto_v1` (guide vs ring, existing), `splash_ad_arm_v1`, `splash_howto_mode_v1`. A test in the app proves it with 10,000 invented device ids: each pair of tests crossed lands within 2 pp of the product of the shares (50 % x 50 %, and the hold share x 50 %), so no pair is correlated. The panel crosses `splash_ad_arm` x `howto_mode` and prints the four cells with their counts; a cell under 100 phones says "too few", never a rate.

## 4. What the panel / backend worker builds (precise spec)

1. `analytics_events` already stores `params` JSON: no schema change. New params to read: `splash_ad_arm`, `howto_mode`, `howto_next_step_tapped` (event/tap name), `step`, `next_step`, `steps_played`, `how`, `held_by_test` (outcome on `app_open_decision`).
2. Extend the Splash guide section: a "Ad shown vs held" block and a "Auto vs manual" block, each a table per arm with: dealt phones, shown, steps reached (1/2/3/4), Create my invoice presses and rate, `invoice_created_success` 24 h, `invoice_shared_success` 24 h, `howto_ended` outcomes, Watch-again presses; and for ads: requests, loaded (fill), `ad_shown`, `held_by_test`, `ad_impression_value` sum and per 1,000 phones, splash wait ms. A 2x2 cross table for the two tests.
3. Silence checks: no `howto_assigned` with `splash_ad_arm` after 24 h of a build having it, `held_by_test` rows with `splash_ad_hold_percent` = 0 (impossible: say it), a `hold` phone with an `ad_shown` on path `splash` (impossible), `howto_mode=manual` rows with no `howto_next_step_tapped` after 24 h.
4. The panel says plainly when a change made things worse, with the verdict (keep / iterate / roll back / wait) and the switch to turn it off (`splash_ad_hold_percent` = `0`, `splash_howto_manual_percent` = `0`).
5. Test with invented numbers through the real road (rule 10): app payload -> track endpoint -> stored rows -> panel endpoint -> page, on a throwaway backend.

## 5. Rejected

- A new event for the held ad or for the deal (§1.1: parameters on `app_open_decision` and `howto_assigned`).
- Stopping or delaying the ad's REQUEST or LOAD in the hold arm (the revenue side must be read honestly: requests, fill and value are the same in both arms; only the show differs).
- One shared salt with the guide's deal (correlated buckets, the `forms_gate` lesson).
- Dealing the two tests to phones that did not get the guide (they have no guide to compare).

## 6. Measurement as built (panel + backend worker, 2026-12-04; nothing pushed or deployed)

- **Endpoint:** `GET /v1/webpanel/release-impact/splash-tests` (default 30 days). It is the same cached computation as
  `/splash-guide` (one `SectionRunner`, one read): the deal, the guide rows and the per-phone probe of 0258, with the probe extended
  (first `splash_ad_arm` / `howto_mode` from 10 min before the deal to 24 h after and how many distinct values; cold starts, splash
  `ad_request` / `ad_loaded` (`type=app_open`, `path=splash`) and `held_by_test` from 2 min before the deal; `ad_impression_value`
  with `placement=app_open`). Guide read gains `howto_next_step_tapped`, `howto_watch_again_tapped` and the params `howto_mode`,
  `splash_ad_arm`, `next_step`, `how`, `steps_played`; `LOGIC` 2 remakes the kept days once.
- **Who is read:** guide-dealt phones only (§2a Q1), 24 h complete, ours and two-guide-arm phones set aside. No param = `unassigned`,
  two values = `twoArms`, a ring phone carrying a param = `ringWithArm`: counted, never read.
- **Planned split:** ad test hold **20 %** / show 80 % (owner 2026-12-04); mode test 50/50. Balance: arm share more than 3.29
  standard errors from the plan (chi-square p < 0.001) = `BALANCE_BROKEN`, no verdict. With a 20 % arm the ad test needs about 1.56x
  the phones of a 50/50 split for the same difference (+3 pt on 6.5 %: about 800 hold and 3,200 show, roughly 53 days at about 75
  guide phones a day). The earlier day counts (17 / 34 days) were for 50/50.
- **Verdict per test:** under 100 an arm `WAIT`; first invoice, left-on-splash or day-1 return wholly worse = `ROLL_BACK` naming the
  switch (`splash_ad_hold_percent` = 0 / `splash_howto_manual_percent` = 0); better with the 24 h money wholly lower = `ITERATE`, a
  question; the ad test when better = `QUESTION` (never KEEP, never "remove the ad"); no clear difference = `CONTROL` (keep show /
  auto); a `held_by_test` on a show phone or a splash `ad_shown` on a hold phone = `INTEGRITY_BROKEN`, no verdict.
- **Health Centre `splash-tests-arms`** (corrected after the release audit 2026-12-04, G-2):
  - **It counts only the guide's own rows.** Both tests are dealt to guide phones only. Control (ring), instant-start, held-back and
    returning phones never carry the params, so they must not count as "missing". The first version counted every `howto_assigned`
    and every splash decision, and would have gone CRITICAL on its first real day.
  - Deal rows are `howto_assigned` with `arm=guide` and `assigned_for=guide_tests`. Decisions are splash `app_open_decision` rows
    stamped `howto_arm=guide`.
  - No param ever = WARNING "no data yet".
  - CRITICAL when:
    - the params stop in 12 h;
    - guide deals (`reason=eligible`) lack their `guide_tests` row, or those rows or the guide phones' splash decisions lack their
      param, on more than 10 %;
    - hold decisions come with no `held_by_test`;
    - `held_by_test` appears on a show phone, a non-guide phone, or off the splash.
  - WARNING when the arms drift off the plan, or manual guides are shown with no next-step tap.
- **`howto_assigned` is sent twice for a guide phone:** first the deal (`reason=eligible`), then `assigned_for=guide_tests` with
  no `reason`. The section takes the first `reason=eligible` row per phone. Any other reader must filter on `reason='eligible'`, or
  it counts guide phones twice.
- **Panel:** section "Splash guide: ad aur tareeqa (2 tests)" under the Splash guide section: a chip and a sentence per test (the ad
  test always a question with the price beside it), first invoice 24 h with n and interval, ad money per 1,000 phones (no colour),
  left on splash, the 4-way grid mode x ad, per-arm tables in the fold, both switches.
- **Invented-data run (harness round 9, throwaway backend):** 26 of 26 checks: hold 20/100 vs show 40/400 = +10.0 pt (Newcombe
  +2.55 to +19.25), money 1.00 vs 12.57 $ per 1,000 phones (diff -11.57, interval wholly below 0) = ITERATE; manual 36/250 vs auto
  24/253 = +4.91 pt (-0.79 to +10.67) = CONTROL; grid 200/50/200/50 phones with 16/8/24/12 invoices; integrity 100 held on hold, 0
  on show; silence check OK. Page leg: 17 of 17 section checks at 1440 and 390 px.
- **Not built yet (written on the page):** interactions as numbers, landing / resume impressions by path, clicks, uninstall proxy,
  `sync_failed`, premium views, time to first tap of any button, 7-day rows, the pill.
- **A hold phone with a splash `ad_shown` is checked only by the section's integrity line,** not by the Health check yet.
  - `ad_shown` does carry the arm: the gateway stamps `splash_ad_arm`, `howto_mode` and `howto_arm` on every event
    (`HowToStamps.stamps()`).
  - So the Health check could count it too. That is a possible next step, and it is not built.

### 6a. Three flows on top (owner 2026-12-04, as built)

- The rollout is three flows: no guide (control, `howto_arm=ring`) 50 %, auto guide 25 %, manual guide 25 %; the splash ad hold
  (20 %) stays inside the guide phones only.
- `/release-impact/splash-tests` returns `flows`, and the panel shows it at the top of the section, before the ad test. Per flow:
  phones against the plan, first invoice in 24 h with n and interval, G1, Start / Skip, left on the splash, day-1 return, ad money
  per 1,000 phones, time to the first invoice.
- Auto and manual are each read against the control with 0258's rules. The switches named on a roll back are `splash_howto_percent`
  (guide) and `splash_howto_manual_percent` (manual). A chi-square above 13.816 (df 2, p < 0.001) against 50/25/25 hides both
  verdicts.
- The manual-vs-auto test and the 4-way grid move into the fold.
- Harness round 9 with the flows: 36 of 36 checks pass.
  - Control 505 phones, first invoice 30 (5.9 %), 50 left on the splash, $4.95 per 1,000 phones, p50 1,800 s.
  - Auto 253 phones, 24 (9.5 %): +3.55 pt (-0.33 to +8.13), WAIT.
  - Manual 250 phones, 36 (14.4 %): +8.46 pt (+3.95 to +13.65), KEEP.
  - Chi-square 0.02.
