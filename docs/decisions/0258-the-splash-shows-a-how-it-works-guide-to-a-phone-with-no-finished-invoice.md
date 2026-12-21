# 0258 — THE SPLASH GUIDE: a phone with no finished invoice sees a looping "how it works" picture where the ring was

**Date:** 2026-12-04. **Status:** built for the owner to SEE on a phone; not merged, not pushed, not released, no Remote Config
written. **Owner's words (2026-12-04):** "apply it in code so we can see how it looks on the phone".
**Built on:** app branch `feat/splash-howto-guide` (from `feat/kaghaz-paper` `4f0254ff9`), worktree
`kaam/worktrees/invoice-kmp-app-splash-guide`. Android; iOS compiles and does not show it (see §6). Mockup (the spec):
`splash-howto-loop.html` (design agent, 4 Dec). Related: 0049, 0248, 0252, 0254, 0255, 0256 (+ addendum, the Kaghaz).

## 1. What the phone does

| | |
|---|---|
| **Who** | A phone whose account has **no finished invoice on the phone** (`InvoiceDao.hasFinishedInvoice`: local, offline; a draft or a system sample does not count) AND is going to the app (the create screen or the dashboard, not the login screen) AND is not in the 0255 `instant` arm AND the switch is on. NOT `user_state.hasCreatedFirstInvoice` (an item in a draft sets it). Anyone else gets today's splash, byte for byte in what it does. |
| **When** | Decided ONCE, beside the hand-off (never in front of it: the navigation is sent first, the check runs in the background, bounded: switch 300 ms, database 1 s; anything unreadable is today's splash). The window decides the device size once (`HowToDeviceSpec.layoutFor`); no room = today's splash and one `howto_not_shown` row. |
| **Pace** | ONE constant, `HowToTiming.PASS_DURATION_MS` (20.98 s, "Owner final": the 18 s pass, a 1 s lap after each of the four typing moments, signature and stamp 2.5 s each), sets every timing by a fixed factor: typing, key presses, pointer moves, the Save, Congratulations, Invoice Created, Signature, Stamp and Send moments, the rings and connectors, the loop's pause. Minimum holds (a key 40 ms, a press 100 ms) are enforced, so 12 s is the shortest allowed. Remote Config text key `splash_howto_pass_ms` (clamped, invalid = default); debug builds: launch extra `splash_howto_pass_ms`. |
| **What** | An automatic loop, nothing to type: a pointer taps the field, the keyboard slides up, characters appear one by one with their key lit, the pointer taps Next, the paper above fills; Business, Client, Item (name, price, Add Item); then the real road after Add Item: the complete create screen with the finished invoice and the real Save bar, the pointer taps Save, the real first-save celebration, the real "Invoice Created" screen with the real action row and a tonal Send (Download tapped, then Send, then a share-sheet sketch with no words); then it loops. No ad-or-premium dialog in it (owed on the dashboard for a first invoice). |
| **Frame** | A phone, not a tablet: 390 : 844, bezel 2.4 %, outer corners 7.5 %, screen corners the outer less the bezel, punch-hole camera, side buttons, status bar and home bar inside, everything clipped by the screen's own rounded rectangle. The step sign (1-2-3 and the document) stands beside it with a ring per step and a connector between steps, on the same clock as the picture. All numbers are named constants in `HowToDeviceSpec` / `DemoPhoneSpec` / `HowToRailSpec` / `HowToTiming` / `HowToHandover`. |
| **Start** | A full-width raised pill OUTSIDE the device, the only filled and elevated control on the splash. It appears after the first full pass AND after the ad moment is over (ad closed, 6 s timeout, or no ad), whichever is later: ONE function, `SplashHowTo.startVisible` with `START_RULE` (change to `AFTER_AD_ONLY` there and nowhere else). The loop keeps running behind it. Start lets the splash's own exit go on, exactly as today (the real inline flow). |
| **The ad** | Untouched. `core/ads` has no diff; the three `awaitSplashGate` calls are character-for-character the old ones; the hold is added AFTER each, in the navigation (`howTo.adMomentOver`, `howTo.awaitStartIfActive`). While the ad's own screen is up the guide's clock stops (lifecycle) and goes on from the same second. |
| **Names** | Fictional, in the country's style, from a table (`HowToNames`; 12 countries = 69 % of build 120's new phones, else an international set), the country from SIM, then network, then locale (a locale-only US/GB is read as unknown), no permission, no network. They follow the interface language's script: an Urdu interface types Urdu names on a drawn Urdu keyboard (QWERTY, QWERTZ and Urdu keyboards exist; any other language gets Latin names). Prices use the real paper's own formatting (the local sign, two decimals), never cut. |
| **A guide, not the app** | The picture is one decorative group with one description; nothing in it can be clicked or focused (a layer above takes every touch, semantics are cleared, focus is off); a tap on it counts and pulses Start once, never a dead end. |
| **Loader to guide** | The loader is the real `PreparingBrandLoader`, untouched, and as short as it can be: the guide starts as soon as the LOCAL eligibility answer is in (read in the splash view model in parallel to the ready work, in the background; a fresh install needs no database read, a returning phone one `EXISTS`), never sooner than 400 ms after the first frame (no flicker; `HowToLoader.LOADER_MIN_MS`), about 800 ms at most when the answer is there (`LOADER_MAX_MS`); if it is not known by then the ring goes on until it is. NOTHING on the ready path awaits it: the ready moment, `splash_ready`, the ad's request, its 6 s gate and its events are unchanged (`core/ads` has no diff). The hand-over is the design agent's option 1, "the shell grows from the ring" (480 ms; a clip, transforms and alpha only: no blur, no animated shadow); an ad arriving during it finishes it at once; Reduce motion is a plain 150 ms crossfade. |
| **The ad, at any moment** | The app-open ad shows whenever the gate loads it and today's rules allow, at ANY point of the guide (loader, mid-typing, a drag, the hand-over, a rail replay, Start visible, the loop wrapping). The guide knows only one thing: ONE flag on its clock (`pausedByAd`, from the lifecycle) freezes everything on the same frame and it goes on from exactly there; nothing restarts, skips or double-counts a pass (tests inject an ad at 200 random moments). No rule waits for a step of the guide before the ad. |

## 2. The switch

`splash_howto_enabled` (text, like `first_forms_order` and `first_forms_paper_enabled`): code default ON, only `false`, `0`, `off` or `no` is off = today's splash. `splash_howto_percent` (text, 0 to 100) is the share of eligible phones dealt the guide when a stored value exists; the code's own share is 50 (`SplashHowToSplit.DEFAULT_PERCENT`), so a first open, which has no fetched Remote Config value, is dealt 50/50 by its device-id bucket with no fetch. A first open has no fetched Remote Config value
(`rc_ms` is absent on 97.6 % of `splash_ready` rows), so the build is the real switch there, as in 0255. Nothing was written to Remote Config.
Debug builds only (a release build declares itself not debuggable at start; nothing below is then stored or read, guard test
`aReleaseBuildNeverReadsTheDebugForceCountryOrPassLength` + the source guard `theDebugForceCountryAndPassLengthAreReadOnlyThroughTheDebugGate`):
launch extras on `invotick.invoicemaker.debug/invotick.invoicemaker.MainActivity`, each kept for later opens until `clear`:

- `splash_howto_force` = `on` | `off` | `clear` : show the guide on a phone that has finished invoices (or hide it);
- `splash_howto_country` = `PK` | `IN` | `BD` | `ET` | `NP` | `SD` | `US` | `GB` | `BR` | `LK` | `NG` | `KE` | `INT` | `clear` : the country's name set, instead of SIM/network/locale;
- `splash_howto_pass_ms` = e.g. `30000` | `clear` : the pass length (12 000 to 60 000, else the default 20 976).

Example: `adb shell am start -S -n invotick.invoicemaker.debug/invotick.invoicemaker.MainActivity --es splash_howto_force on --es splash_howto_country PK --es splash_howto_pass_ms 30000`

## 3. Events (AGENTS-EVENTS: one action = one event, parameters on the surviving event; coded only where nothing is pressed; absent = unknown; ids are join keys only)

Added 2026-12-04 after the owner's measurement requirement: the journey must say whether it helps and WHERE people drop. Final list
(the code is the contract; `SplashHowTo`, `SplashHowToSplit`, `HowToStamps`, `HowToLeaveStamp`):

| Event (how it is sent) | When | Parameters (closed words unless a number) |
|---|---|---|
| **`howto_assigned`** (coded) | once per phone per distinct (arm, reason): the deal, in the app, from the device-id bucket (salt `splash_howto_v1`), the code's share first (`SplashHowToSplit.DEFAULT_PERCENT` = 50), a stored Remote Config `splash_howto_percent` only overrides it, nothing waits for a fetch. A stored deal stands for ever; a held-back phone with a transient reason is dealt later when it becomes eligible. A debug force is never dealt, never said, never stamped. | `arm` (`guide`, `ring`, `held_back`), `reason` (`eligible`, `has_invoice`, `switch_off`, `instant_arm`, `login_route`, `unknown`; reserved, not produced yet: `premium`, `deep_link`, `data_arriving`, `cap`), `variant_source` (`default`, `cache`; `remote` is reserved: the splash never waits for this run's fetch), `eligibility_ms`, `country_set`, plus `test_percent` and `bucket` (the audit, as `splash_instant_assigned` carries) |
| **`howto_shown`** (coded) | once per splash where the guide's window was decided (`device_mode=none` = eligible and dealt `guide`, no room: today's splash; replaces the first build's `howto_not_shown`) | `device_mode` (`full`, `compact`, `none`), `loader_ms` (first frame of the loader to the guide), `pass_ms`, `handover` (`grow`, `crossfade` = Reduce motion), `country_set` (the last two absent when `none`) |
| **`howto_step_reached`** (coded) | the first time per splash the demo PLAYS into a main step (a jump from the rail reaches nothing); cap 4 | `step` (`business`, `client`, `item`, `invoice`), `pass_no` |
| **`howto_step_replay`** (the press's own tap row, tracked-click path) | a tap on a rail circle; the first 5 per splash are rows, later presses are still counted | `step` (`business`, `client`, `item`, `invoice`), `pass_no` |
| **`howto_start_tapped`** (the press's own tap row) | Start | `watch_ms` (wall time since the guide appeared, ad included), `active_ms` (the guide's own playing time, an ad or a pause not counted), `passes` (completed), `replays`, `demo_taps` (every press, not only the rows sent), `ad_state` (`shown`, `timeout`, `none`; `failed` reserved) |
| **`howto_demo_tapped`** (coded: nothing real is pressed) | a tap on the non-interactive picture; first 3 per splash | `tap_number` |
| **`howto_ended`** (coded) | once per splash: Start, the app left while the guide was up, or a link took over | `outcome` (`start_tapped`, `left_app`, `stood_down`), `last_step` (`business`, `client`, `item`, `save`, `congrats`, `created`, `signature`, `stamp`, `send`), `passes`, `replays`, `demo_taps`, `active_ms`, `watch_ms`, `ad_state`. A Start after `left_app` is only the tap row (one summary per splash). A killed app sends none: the leave rows below carry the step |
| **Stamps on the leave rows** (parameters on `app_background`, `app_paused`, `session_break`, `app_exit_dialog_shown`, the funnel branch's `ff_*` pattern, `HowToLeaveStamp`) | only while the guide or its loader is up; absent = not on the guide | `howto_phase` (`loader`, `guide`, `ad`, `start`), `howto_step` (the nine words above), `howto_pass_no`, `howto_ms` (playing time, ad pause excluded), `ad_state`. On `app_paused`, `ad` also covers a plain home-press (the ad's screen and a home-press both pause the activity); `app_background` is a real leave |
| **`howto_arm` stamp** (a parameter on EVERY event after the deal, `HowToStamps`, restored from the phone's memory at app start and again by the splash) | persistent | `howto_arm` (`guide`, `ring`, `held_back`); absent = never dealt (an older build, the moment before the deal, a debug force): never read absent as `ring` |

- **`splash_ready` / `app_open_decision` (spec 8):** no separate `howto` key: `howto_arm` already rides on both, through the gateway,
  because the deal is made in the splash's first moments. `core/ads` has no diff.
- **The press and the summary are two rows by the owner's spec** (the tap row and `howto_ended`): they carry the same counts, so a
  Start tap can be read from either; `howto_ended` is the one that also exists for the phones that never press.
- **Rows per day (estimate; about 150 eligible phones a day, 50/50, so about 75 dealt the guide; the day carries about 44k rows):**
  `howto_assigned` 150 (plus a one-time row for each phone that already has an invoice the first time it opens this build: up to about
  280 a day for the first two weeks, then none); `howto_shown` 75; `howto_step_reached` about 190 (at most 4 per guide splash, 2.5 on average);
  `howto_demo_tapped` about 25; `howto_step_replay` about 40; `howto_start_tapped` about 35; `howto_ended` 75. Total **about 590 a day = about
  1.3 % of the day's rows**; the ceiling, if every guide phone hit every cap, is about 1,800 a day (about 4 %). The stamps add no rows,
  only bytes (`howto_arm` about 20 bytes on every event of a dealt phone; the leave stamps on about 8 rows per guide phone).

## 4. Measurement (rule 10: the panel read is OWED, not built)

- **Primary number (G1 per arm):** of the phones DEALT the guide (`howto_assigned` `arm=guide`, `reason=eligible`), the share that made a first
  invoice (`invoice_created_success`, `is_first_invoice=true`) within 24 h, against the phones dealt `ring` (the same build, window and
  eligibility), both read from the `howto_arm` stamp on the downstream events (`invoice_created_success`, `invoice_shared_success`, `payment_added`,
  day-1 and day-7 return). Denominator: every phone dealt that arm, never the ones that pressed Start (selection bias). `held_back` phones are
  never in either arm. Baseline without a guide: 27 of 429 new users = 6.3 % (build 120, 1-3 Dec), 10.3 % of those that passed the splash.
- **The numbers the events answer (panel read, owed):** step-reached rate per step (`howto_step_reached` phones / `howto_shown` phones, steps
  business, client, item, invoice); the drop-step distribution (the last `howto_step` on `app_background` / `app_paused` / `session_break` and
  `howto_ended.last_step`, with `howto_phase` splitting loader, guide, ad and start); replay taps by step (`howto_step_replay.step`) and by pass;
  Start-tap rate (`howto_start_tapped` phones / `howto_shown` phones, with `howto_ended.outcome`); time to Start (`watch_ms`, `active_ms`) and the ad's
  share of it (`ad_state`); demo taps; and G1, retention and revenue per phone by `howto_arm`.
- **Guardrails, side by side, never alone:** ad revenue per new phone (`SUM(ad_impression_value)` / phones, 24 h and 7 d);
  splash impressions per phone; fill; landing ads; time on the splash; the share that leaves on the splash; pass-through (it
  becomes "Start tapped"); day-1 return; crash and ANR (`app_cold_start.prev_exit`, Play vitals); `sync_failed`.
- **There is no evidence the guide raises first invoices.** The splash now holds about 21 s of loop (`PASS_DURATION_MS`, one number; `splash_howto_pass_ms`, 12 to 60 s, overrides it) before Start for a phone that
  waits; the leavers' times (22 % before 5 s, 22 % 5-8 s, 18 % 8-12 s, 37 % later) say many will not reach Start. That is the trade the
  owner chose to look at; a gain that costs ad money is a question for him, never a finding.
- **Owed:** an arm or group facet on the first-invoice journey, a revenue-per-phone read by group, `howto_*` silence checks in the
  Health Centre, and a synthetic data set with a known answer through the real road (rule 10).

## 5. Rejected

- **Use `user_state.hasCreatedFirstInvoice`:** an item in a draft sets it; the phone's own finished-invoice row is the truth.
- **Show it to everyone, every open:** a phone that already made an invoice learns nothing and is only held.
- **A real, typeable field on the splash / the real inline screen on the splash:** the splash must never look like it asks for
  data (G1: nothing prefilled); the guide is a picture with a frame, a veil and a pointer.
- **A bigger frame in the older 16 : 9 / tablet shape:** read as a tablet (owner, 4 Dec); 390 : 844 with 7.5 % corners now.
- **The ad-or-premium dialog in the guide:** for a first invoice it is owed on the dashboard.
- **A video or an image sequence:** several MB, does not follow theme, language, script or font size.
- **Delaying the ready moment, or anything that touches the loader's timing, the ad's request/load/show/6 s gate.**

## 6. Not done / honest limits

The panel read (§4). iOS: the guide is wired in shared code, but the iOS splash is not verified here (the guide's clock uses the
Android lifecycle states shared through Compose); it compiles for the simulator and was not run. Real-device frame time on a
2 GB phone is not measured. The Urdu keyboard layout is drawn to look right and was not checked against Gboard. Country sets were
checked by eye for real brands, not cleared as trademarks. DE/UR/other strings are drafts for a native review. `ad_state` is inferred.

## 7. Addendum 2026-12-04: the panel read is built (rule 10), not deployed

Release Impact section **"Splash guide: kaise kaam karta hai"**: backend `invotick-apis` `feat/splash-guide-section` `ab7f1f4`
(`GET /v1/webpanel/release-impact/splash-guide`, Health Centre `splash-guide-events`), panel `invotick-admin-panel`
`feat/splash-guide-section` `e257729`. Not pushed; deploy order backend, then panel, on the owner's word.

- **Who is read:** a phone's first `howto_assigned` with `reason=eligible` and `arm` guide or ring; the phone's events from that
  moment for 24 h (7 d for the 7-day rows). `held_back` and every other reason are counted by reason and never read; our own
  phones, a phone dealt both arms and a phone whose 24 h are still open are set aside.
- **The ONE number:** first invoice (`invoice_created_success`) within 24 h, guide against ring, Newcombe 95 %; 7 d and G1 beside it.
- **The guide's road and leaves:** shown -> each step reached by playing -> Start, as % of the dealt phones; where it was left: the
  summary's `last_step` for `left_app`, and for an app killed on the guide (no summary) the last stamped `app_background` /
  `session_break` / `app_exit_dialog_shown` (`app_paused` is not read: with `howto_phase=ad` it may be a home press).
- **Guardrails beside it:** ad money per 1,000 phones 24 h / 7 d (never a colour), the share that never reached a first screen in
  24 h (the main risk), time on the splash (`first_screen_reached.ms_since_start`), splash ad impressions and timeouts, day-1 / day-7
  return, crash/ANR (`prev_exit`), paywall views.
- **Verdict:** under 100 phones an arm WAIT (data kam); a guardrail wholly on the bad side or a worse first invoice ROLL_BACK
  (`splash_howto_enabled` = false, `splash_howto_percent` = 0; for first opens the build is the real switch); better but the 7-day
  money wholly lower ITERATE (a question for the owner); better KEEP; otherwise WAIT for the planned phones.
- **Cost:** about 590 guide rows a day read once and kept (stored days, remembered hours, the filling hour on a visit); one probe row
  per dealt phone, kept in memory once its windows are over.
- **Proof:** harness round 8, 25 of 25 checks with invented numbers through the real road; full backend suite 2,314 / 0 failed.


## 7. The invoice page is a REAL render (build 7, 2026-12-04)

Owner: the hand-drawn A4 in "Invoice Created" did not match the real invoice (header, icon, footer and "almost everything").
Now the page is a **real render of the app's own bundled invoice renderer** (`invoice-renderer.html`, the file the app's Offline HTML preview loads;
Android and iOS copies are byte-identical, sha-256 recorded in `tools/guide/rendered-with-renderer.sha256`), of a brand-new user's first invoice.

- **Data:** the app's own `buildInvoiceSnapshot` (`GuideInvoiceSnapshots`, a unit test) with what a first invoice has: default template Classic
  Professional (header photo `header_4`, accent `#0D4DC0`), a business made with its name only (the app draws it a badge logo, decision 0181),
  a client with a name only, number initials + `2612` + `001`, dated 04/12/2026, due +7 days, one item at **Qty 1.00**, the set's price and currency
  sign, no discount/tax/shipping, unpaid, free account (the real "Invoice generated using Invotick" footer, V mark and QR). No signature, no stamp:
  the guide draws those over the page; the stamp now ends in the free band between the totals box and the footer.
- **Pictures:** 15 WebP files, 800 px wide (about 3x the page on a 393 dp phone), quality 86, about 44 KB each, **665 KB** in all: the 13 country
  sets in English, and the Urdu-written right-to-left invoice (decision 0245) for PK and IN, the two sets with Urdu names of their own. An Urdu phone in
  any other country now shows Pakistan's whole set (names, price, sign) so the page can never differ from what was typed. Every other interface
  language shows the English-written page (not drawn once per language).
- **Regenerate:** `tools/guide/render_invoice_assets.sh` (README beside it). The guard `TheGuideInvoicePicturesAreTheRealRenderTest` fails when a set
  has no picture, a file is outside 10-70 KB or the set exceeds 800 KB, or the renderer changed after the pictures were made.
- **Proof:** the same bundle and data rendered by Android's Chromium (the WebView's engine, an emulator) against the picture: layout identical, mean
  difference 3.6/255, only glyph edges differ (different scale and anti-aliasing). Not compared: the app's own WebView on a phone.
- **Rejected:** keeping the hand-drawn page; a picture per interface language (15 became ~200); screenshots of the live web page (not the offline bundle).


## 8. Build 7: the stepper moves to the top, and the tester's findings (2026-12-04)

- **Stepper (owner: the side rail made the layout lopsided; design agent's v9).** Four circles in ONE horizontal row above the device, centred;
  the device is centred too, its width capped at 92 % of the window (it was 72 % with a gutter to leave). **Layout A** (window height >= 700 dp and
  text <= 1.15x): row 1 the label with its "n/4" counter, row 2 the stepper. **Layout C** (otherwise, decided once when the guide opens,
  `HowToDeviceSpec.placementFor`): the stepper in the label's own row (a 12 dp connector, 148 dp wide) and the counter in the quiet strip above Start.
  Circle 28 dp, ring 2.5 dp, icon 13 to 14.5 dp, connector 4 dp x 40 dp (28 dp on a window of 360 dp or less), tap target 48 x 48 dp (invisible
  padding; in the compact row it is as wide as the pitch, 40 dp, so two never overlap), "Replay: <step>" labels, right to left mirrors the order, the ring
  direction and the connector's fill. The label stops growing at 1.15x text, the stepper never scales. Replay, rings, connectors and every other approved
  behaviour are unchanged. Device sizes (windows with the bars already taken off): 393 x 852 -> 304 x 658; 412 x 915 -> 333 x 721; 360 x 800 -> 280 x 606;
  375 x 667 -> 236 x 511 (C); 360 x 640 -> 224 x 484 (C): all asserted by `theDeviceSizesAreTheDesignTablesForEveryWindow`. On a real phone the system bars
  are taken off first, so the device is smaller by what they take.
- **Start's reserved space** holds a quiet text strip (the step's name; in layout C "2/4 . Client"), never an outlined capsule that looked like a
  button and invited taps. Same reserved height, so nothing jumps when Start fades in.
- **Congratulations picture (tester: no tick in pass 1, no disc in passes 2 and 3).** Cause: the animation's painter was handed a lambda that read one
  frame's value, and its animation file was loaded again every time the celebration came up. Now the progress is a State read at draw time, the file is
  loaded once for the whole guide, and the scripted ramp covers the whole window (in to out) so the tick completes. Checked live on an emulator over
  three passes (disc, then the white tick, every pass); domain test for the clock (passes 1 to 3 and after a rail replay), source guards.
- **`loader_ms` (tester: 775 ms PK, 891 ms IN).** The guide's decision read its inputs one after the other (the phone's deal, the switch, the share,
  the pass length, the first-open flag), each bounded: on a slow cold start the sum. They are read at once now, in the time of the slowest. IN was slower
  because of its returning-phone path (session wait and the database question) on top of those reads. The loader's own min (400 ms) and max (800 ms when the
  answer is there) are unchanged; I could not measure on a phone here.
- **"x 1" on the guide's paper** stays, by the owner's word: the real inline Kaghaz paper shows only the price, and the guide adds "x 1" to the unit price
  as the app shows it on the unit price field. (The guide's page in Invoice Created is the real render, which says Qty 1.00.)
- **Firebase "Event can't contain more than 25 params" (`startup_steps`, `ad_loaded`):** the Firebase copy drops an event with more than 25 parameters; our
  own server POST is unaffected. `startup_steps` already carries about 15 timing parameters from the funnel branch's start-up timing (decision 0256) before
  the gateway adds its stamps, so it was over 25 on its own. This build's `howto_arm` is one more stamp on every event of a dealt phone, so an event that was
  at exactly 25 tips over; the GA4 copy of such an event is lost by design, our server has it. Not a regression of the guide's own events.

## 9. Build 8 (2026-12-04): the owner's points after build 7

- **The guide plays once.** No loop by itself: the clock holds on the finished invoice; when the Start rule is met (first full pass and the ad
  moment over, still `SplashHowTo.startVisible`) the end area shows **Watch again** (quiet outline) and **Create my invoice** (the filled pill; its tap
  is still the row `howto_start_tapped`). **Skip** (quiet text) is the first pass's way out. New tap rows: `howto_skip_tapped` {watch_ms, active_ms, step,
  pass_no, ad_state}, `howto_watch_again_tapped` {watch_ms, passes, watches}; `howto_ended.outcome` gains `skipped`. The panel read is still owed.
- **Top row:** counter "n/4" on the left, then a caption naming the step (the app's own words: Add Business, Add Client, Add Item, Preview & Save);
  "How it works" is only the screen reader's heading. **Frame:** three concentric layers (v15). **Safe areas** and **sequential screen changes** (v16).
- **Stamp and signature:** the app's real stamp renderer in #970606 (same in dark), a hand-written signature in the pad's black; an item moves and
  nothing else (no lift, no trail).
- **Congratulations tick:** pass 1 was fine on the Pixel (trace); a new animation composition per entry of the loop.
- **Gaps:** the device is sized from the measured box (build 7 sized it before the system bars were known).

## Addendum 2026-12-07: the guide is stopped

**Owner (2026-12-07):** the video is not working, close it. Measured on 1.5.7: never reached the app 82/128 (64 %) with the guide (auto 34/62, manual 47/65) against 31/109 (28 %) without; same destination and same definition in both.
**Done:** Remote Config `splash_howto_enabled=false` (template version 125; backup `kaam/releases/rc-backups/remoteconfig-2026-12-07-before-howto-off.json`; undo = delete the key). It reaches later opens only.
**Next:** 1.5.8 makes the code default off. Reusing the guide as an optional "how to" is not decided; recommendation: not in 1.5.8, and never auto-playing.
