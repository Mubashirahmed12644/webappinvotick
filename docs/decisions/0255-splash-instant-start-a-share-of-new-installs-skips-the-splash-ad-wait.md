# 0255 — SPLASH INSTANT START: a share of new installs skips the splash's app-open ad wait (a measured test)

**Date:** 2026-12-04. **Owner's decision (2026-12-04):** for a small share of NEW users (default 20 %), do not hold them on
the splash for the app-open ad: move them straight on (invoice screen / business form) with no waiting. The splash
app-open ad is therefore not shown to them (accepted loss). Every other ad moment (interstitial on save, banner, app-open on
later resumes) works exactly as today, and the ad layer keeps preloading in the background so ads are ready for later
moments. Then measure whether engaging them at once improves the first-invoice funnel and retention (day-1 return as the
proxy; uninstalls only in Play Console) AND what it costs in ad revenue per first-time phone, always side by side.
**Built on:** app branch `feat/splash-instant-start` (from `release-candidate/1.5.7`), worktree
`kaam/worktrees/invoice-kmp-app-splash-ab`. **State:** built and unit-tested on the Mac. Not pushed, not released, nothing
installed on a phone, no Remote Config written. Android only; iOS untouched (its gate never builds the test).
**Related:** 0049 (the splash request starts at the first onStart), 0236 (one bucket helper), 0248 (Next-Gen preloaders),
2f153bf72 (the returning-open wait test this copies), research `kaam/research/splash-and-ad-baseline-2026-12-04.md`.

## 1. What the phone does

| Arm | Who | The first open's splash |
|---|---|---|
| `instant` | first open of a new install, not premium, no consent form owed, bucket < share | moves on the moment our own start-up is ready (`splash_ready`): no splash request, no 6 s gate, no consent wait, no landing ad after it. `app_open_decision path=splash outcome=skipped_instant_start`, `splash_wait_ms=0`. |
| `control` | the same, bucket >= share | today's splash, line for line |
| `not_eligible` | everybody else, with `reason`: `returning_open` (every phone updating to this build), `premium`, `consent_required`, `test_off`, `no_id` | today's splash |

- The Next-Gen App Open preloader started at the first `onStart` keeps loading in both arms (`path=preload`), so the first
  resume and the first save find an ad ready. Resume, landing (control only), interstitial and banner rules are unchanged:
  no extra or "catch-up" app-open ad is added for the instant arm. The next foreground follows today's resume rules
  (excursion returns skipped, a cached ad shown on a real return) in both arms.
- Only the install's **first open** is touched. An instant phone's second and later opens are ordinary returning splashes.
- Consent: the splash never raises a consent form in either arm (land-first, 2026-09-23). A phone whose form is still
  required at the splash records `consent_pending` in both arms, so the two count it alike; the form still comes at the
  first ad moment on a real screen, as today.
- Premium (saved flag or Play) is decided before the test and keeps the word `premium`.

## 2. How a brand-new install gets an arm (the Remote Config problem, said plainly)

The arm is dealt at the **first foreground** (milliseconds after process start), before `splash_ready`, so `splash_ready`
and every event after it carry `splash_arm`. A first open never has a fetched Remote Config value at that moment
(`rc_ms` absent on 97.6 % of `splash_ready` rows, and a fresh install has nothing stored). So:

- The share is: this run's fetch if it already answered (`percent_source=rc`, practically never), else an earlier run's
  stored value (`stored`, only a phone that ran before, which is then not a first open, or a restored backup), else the
  **bundled 20 %** (`bundled`, nearly every real first open).
- **Consequence: the build is the real switch for first opens.** Shipping 1.5.7 with this code starts the test at 20 % of
  new installs. Remote Config `splash_instant_start_percent = "0"` stops the dealing only on phones that already hold a
  fetched value, which for first opens is almost nobody. To stop the test for real: halt the Play rollout or ship a build
  with `SplashInstantStart.BUNDLED_PERCENT = 0`. A dealt phone keeps its arm either way.
- A blank / absent key means "the console set nothing", so the bundled share applies (the same choice as the nudges
  holdout, 0228: with 0 as the code default, every phone that decides before the fetch would fall into one arm and the
  test would be empty). Only an explicit `"0"` is off. This differs from the brief's "absent = off" on purpose; with
  absent = off the test could never deal a single first open.
- Bias this leaves: none between `instant` and `control` (both come from the same bucket on the same moment). The test
  population is "first opens of 1.5.7+ installs, not premium, no consent form known to be owed at the first
  foreground". A consent lookup still in flight at that moment counts as eligible; if it later says "form required",
  both arms record `consent_pending` and get no splash ad, which dilutes the difference equally in both arms.
- Bucket: `ExperimentBucket.of("splash_instant_start_v1", device id)` (0236), independent of every other test
  (`TheTestsDealIndependentBucketsTest`). Stored in the ads DataStore (`splash_instant_arm`), never re-dealt.

## 3. Events (AGENTS-EVENTS: one action one event, parameters not new events)

- **`splash_instant_assigned`** (coded, once per phone): `splash_arm`, `test_percent`, `percent_source`
  (`rc|stored|bundled`; `debug_force` on debug builds only), `bucket` (absent without a usable id), `reason` (on
  `not_eligible`). Rows: one per phone that runs 1.5.7 — every updating phone sends one `not_eligible/returning_open`.
- **`splash_arm`** stamped by the gateway on every event (and screen view) while known, like `splash_wait_arm`.
  Absent = unknown (iOS, or before the deal).
- **`app_open_decision`** on the splash path: new outcome word **`skipped_instant_start`**. Show-rate math must count it
  as "no show attempted", never as a failure.
- `splash_ready` carries `splash_arm` through the stamp.

## 4. Measurement plan

**Arms compared:** `instant` vs `control` only (`not_eligible` is outside the test). Unit = phone (device id), first open
on 1.5.7+, release builds. Day 0 = the `splash_instant_assigned` row.

**Primary (funnel, per phone, by arm):** share passing the splash (`first_screen_reached`), reaching the invoice screen,
the business form, saved business, client, item, first invoice saved (`invoice_created_success`), G1 (confirmed share or
payment) within 24 h and 7 d.

**The price, shown in the same table, never alone:** ad revenue per first-time phone =
`SUM(ad_impression_value.value_micros) / phones in arm` within 24 h and 7 d of assignment, all formats and split by
format; app-open impressions per phone; `ad_clicked` per phone; first resume `app_open_decision` outcomes.

**Retention:** day-1 return (any `app_cold_start` or `app_foreground` on calendar day +1 after assignment), day-7 return.
Uninstalls: Play Console, read by hand; not attributable per arm.

**Guardrails:** crash / ANR (Play vitals + `app_cold_start.prev_exit`), first-time pass-through, G1, `sync_failed`
unchanged, premium views and purchases. One sentence for the owner at the end: "instant gained N points of first invoices
and earned $X less per 1,000 new phones" — a question for him, never a finding.

**Expected direction:** instant passes the splash more and sooner (it never waits up to 6 s + ad time), reaches the forms
more; revenue per phone lower in the first 24 h (no splash ad: about 300 splash impressions per 3 days on 1.5.6), partly
recovered by later moments if the extra engagement holds.

**Size and time:** about 1,500 first-time phones per arm to see +5 points on a 62 % base. First-time users are about
144 a day; at 20 % the instant arm gets about 25-29 a day, so **about 8 weeks** to reach 1,500 (control fills in 2). At
50 % it would be about 3 weeks. The 20 % arm will be slow; the owner decides whether to raise the share in a later build.

**Panel work still needed (not built here):** a `splash_arm` facet on the first-invoice journey; revenue SUM per phone by
arm (the event-detail endpoint cannot sum today, research §3); outcome x path for `app_open_decision`; a Health Centre
silence check for `splash_instant_assigned`; a synthetic data set with a known answer through the real road (rule 10).

## 5. Rejected / not decided

- **Show the ad later in the session instead** (e.g. on the landing screen): not chosen; the owner wants no hold and no
  catch-up ad for this arm, so the test measures the clean trade.
- **Shorter wait (6 s -> 3 s)**: not chosen for this test; it keeps a hold and mixes two levers.
- **A splash engagement design** (something to do while waiting): not decided yet.
- **Assign on the first run after Remote Config arrives**: rejected; that is the second open, so first-time users would
  never be in the test.
- **Bundled 0 (off) with Remote Config as the switch**: rejected; the test would be empty (section 2).

## 6. Remote Config (only on the owner's word)

Nothing is required to run the test at 20 %. Optional, on his word only:
- `splash_instant_start_percent` = `"0"` — stops dealing on phones that already hold a fetched value (not a real stop for
  first opens; see section 2).
- Any other value 1-100 changes the share for those same phones only.

## 7. Debug force (debug builds only)

```
adb shell am start -S -n invotick.invoicemaker.debug/invotick.invoicemaker.MainActivity --es splash_instant_force instant
adb shell am start -S -n invotick.invoicemaker.debug/invotick.invoicemaker.MainActivity --es splash_instant_force control
adb shell am start -S -n invotick.invoicemaker.debug/invotick.invoicemaker.MainActivity --es splash_instant_force clear
```

A forced arm applies at every open, is stamped as `splash_arm`, said once per process as `splash_instant_assigned`
(`percent_source=debug_force`), and never stored.
