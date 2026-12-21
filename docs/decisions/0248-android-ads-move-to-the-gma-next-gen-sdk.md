# 0248 — Android ads move to the GMA Next-Gen SDK, with preloaders for App Open and the save interstitial

**Date:** 2026-12-04. **Owner's word (2026-12-04):** "implement Next-Gen in a good way, and especially FIX THE LATENCY
issue with it"; then: only Next-Gen, never both SDKs, the legacy one removed completely; implement it completely and well
(ad revenue is small right now); he tests ads himself on the phone first; the Play rollout is ONE step at 99 %, no 5 % / 20 %
staging; he checks himself after the release.
**Built on:** app branch `feat/gma-nextgen` (from `feat/ledger-payment-urdu` `4c7a04e49`), worktree
`kaam/worktrees/invoice-kmp-app-nextgen`. **State:** built and unit-tested on the Mac. **Not pushed, not released, nothing
installed on a phone, no Remote Config written, no server touched.** iOS untouched (a separate SDK).
**Supersedes:** the paused plan in memory `gma-nextgen-migration-plan` (2026-08-10). Related: 0043, 0061, 0103, 0150, 0188.

## 1. Mediation verdict (checked first, because it decides everything)

Meta Audience Network **is supported** on Next-Gen. Google's Next-Gen Meta guide: bidding, all formats we use, adapter
**5.10.0.0 or later** (we ship 6.22.0.0; Google lists 6.22.1.0 as latest). Adapters still depend on the legacy artifact; the
guide's own instruction is to exclude `play-services-ads` and `play-services-ads-lite` globally, because "GMA Next-Gen SDK
includes all classes required by mediation adapters" (the 1.7.0 jar carries 95 classes in `com.google.android.gms.ads`
for them). Incompatible platforms named by Google are AppLovin MAX, Chartboost, DT FairBid, Gravite, Nimbus — none used.
`NextGenSdkOnTheClasspathTest` fails if the Meta adapter class disappears from the build.

**Not a blocker.** One owner-side check stays: AdMob → Privacy & messaging must list Meta as a GDPR / US-states ad partner
("Failure to do so can lead to partners failing to serve ads"). Unchanged from today, but now written down.

## 2. SDK version

`com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk:1.7.0` (2026-11-18, the version Google's guides name today).
1.6.0 fixed an R8 full-mode `WorkManagerInitializer` crash and the "no Activity passed to third-party SDKs" mediation bug;
1.4.0 added the adapter-init error callback. 1.7.0 collects coarse location only where `ACCESS_COARSE_LOCATION` is granted:
**the app does not request that permission**, so nothing changes. minSdk 24 / compileSdk 34+: the app already is (24 / 36).

## 3. The latency problems of the legacy stack, where they live, and what Next-Gen gives

Numbers: legacy 25.4.0 baseline, build 120 release, 2026-12-01..03 (`kaam/research/splash-and-ad-baseline-2026-12-04.md`).

| # | Problem | Where | Evidence | What Next-Gen gives | Built |
|---|---|---|---|---|---|
| L1 | **The save interstitial is loaded at the moment it is needed.** The shipped config is `loadAndShow=true`, and `InterstitialController.preload` returns at once when `loadAndShow` is true: every save that earns an ad requests one then and the user waits on the spinner up to `timeoutMillis` (10 s); a timeout is a save with no ad. | `InterstitialController.kt:56`, `AdsRemoteConfigRepositoryImpl.android.kt` defaults | interstitial fill 76.8 % (151 requests, 34 failed); every one of them a wait | `InterstitialAdPreloader`: holds an ad ready, refills when one is taken, retries by itself | Preloader started at the first real foreground (and when consent answers); a save takes the ready ad with no wait; the single load stays as the fallback. Which saves earn an ad is unchanged. |
| L2 | **App Open cache empties after every show and every failure.** A consumed ad left nothing until the next `preload()` (onStop / dismiss); a failed load was never retried until someone asked again. | `AppOpenAdManager.loadAd` (legacy) | resume `no_cached_ad` 271 of 1,145 resume decisions (24 %) | `AppOpenAdPreloader`: refill on poll, automatic retry | The manager keeps the ad in the preloader; resume finds one ready more often |
| L3 | **Stale cached creative.** An ad aged up to 4 h in our own cache; the creative's script context can die meanwhile (the measured cause of the empty "Continue to app" pill, `createScriptURL ... no longer runnable`). | legacy cache + `expiryHours` | memory `app-open-ad-measured-facts` | "Expiration handling: refreshes ads before expiring" — Google's managed freshness | The SDK owns freshness. `expiryHours` is not read for preloaded ads and is **not** re-implemented as an age cap (memory: no-jugaad). It still bounds the single-load fallback. |
| L4 | **Splash `load_timeout`: 311 of 651 splash decisions (48 %)** on a cold start. | `AndroidAppOpenAdGate.runSplashAd` | baseline §1 | A fresh process has no preloaded ad (Google: "a cold start … no preloaded ad is ready"). Next-Gen's own transport (Cronet, no Play-services RPC) may be faster — **not proven** | Not "fixed" by the preloader, and not claimed. The request still leaves at the first `onStart`; Next-Gen requires `initialize` first, so the request now waits for it — measured as the new `sdk_wait_ms` on that `ad_request`. Read on the panel before claiming anything. |
| L5 | **Init before load.** Legacy loaded before `MobileAds.initialize` finished; Next-Gen refuses that. Waiting for the adapter callback can take up to 30 s. | `MyApplication` | — | `initialize()` on a background thread; ads may load as soon as it returns | `NextGenSdk.runWhenReady` queues every ad call until `initialize` returns — NOT until the 30 s adapter callback. A request before Meta's adapter is up gets no Meta bid; `ad_source` shows the share. |
| L6 | **Request timing was unknowable for SDK-made requests** (banner auto-refresh rows outnumbered our requests: loaded + failed 4,778 > requests 4,257). | banner telemetry | baseline §3 | Next-Gen reports the ad unit's own refresh separately (`onAdRefreshed`) | Written as `ad_request trigger=sdk_refresh requested_by=sdk` + its outcome. |

Buffer size: **one ad per format** — the same depth as the legacy single cache, so request volume moves only by what the
refill, retry and refresh add. Google suggests two; that is a tuning step for after the panel has numbers.

## 4. The design

- `NextGenSdk` (core/ads): initialisation on MyApplication's IO thread with the app id read from the manifest meta-data
  (UMP still reads it there); `runWhenReady` queue; `onMain` hop for every SDK callback (Next-Gen does not promise the main
  thread; our watchdogs, navigation and Compose state need it).
- `AdPreloadController` + `PreloadRequestLedger` (commonMain, pure, tested with a fake ad client): one preloader per
  full-screen format, the request ledger, load-side events, callers waiting for the next ad (the splash joining a preload).
- `FullScreenAdCallback`: the ONE event callback of a full-screen ad, paid handling built in. `AdPaid` reports an earning
  to both consumers in one call.
- Gates unchanged in what they decide. Added only: start the preloader after their own checks pass; **stop it** the moment
  Play or the saved flag says premium, consent closes, or the placement / preloading is turned off.
- `FullScreenAdActivity` (core/common): one answer to "is this an ad's activity", Next-Gen's `common.AdActivity` and Meta's
  `com.facebook.ads.*`, used by App Open, interstitial, consent, WebView warmer, inspector and the leave classifier.
- Remote switches with no release (code defaults, nothing written to Remote Config): `preloadEnabled` (default true) inside
  `ads_app_open_config` and the interstitial config JSON. `false` = one load at a time on Next-Gen (the legacy shape).
- Banner: `BannerAdRequest` carries unit + size; callbacks installed on every loaded `BannerAd`; hidden = `View.INVISIBLE`.
- Debug: the test unit is forced for App Open (as before) and now for the interstitial too (Remote Config could hand a
  debuggable build the production unit). A real phone becomes a test device in the AdMob console, not in code.

Every existing gate is kept: consent (land-first, never a form on the splash), premium (now also an active stop), the
first-foreground latch, excursions (photo picker, permissions…), never stack on a full-screen ad, Play's not-premium
verdict, the late landing show and its window, the splash budget and watchdogs, the save gate placements. No frequency or
placement rule was touched.

## 5. Where revenue could die silently, and what now fails loudly

| Risk | Without a guard | Guard |
|---|---|---|
| R1 One callback slot: a show-time callback replaces a load-time paid handler → `ad_impression_value` and Meta tROAS stop | nothing fails | `FullScreenAdCallback` has paid handling built in; `TheOnePaidHandlerTest` (both consumers receive value, currency, precision); `OnlyTheOneCallbackIsEverAssignedTest` fails if anything else is assigned to `adEventCallback` or any legacy listener API remains |
| R2 `AdView.pause()/resume()` do not exist → banner refreshing unviewable under a full-screen ad (policy) | nothing fails | `View.INVISIBLE` while hidden + our loop gated on `effectiveVisible`; source guard |
| R3 Ad-activity name changed → flags cleared under a live ad, show aimed at the ad's own activity | nothing fails | `FullScreenAdActivity` + `NextGenSdkOnTheClasspathTest` loads the real class; `FullScreenAdActivityTest` |
| R4 Banner paid handler moved from the view to each `BannerAd` | nothing fails | `installCallbacks` on every load; guard counts loads vs installs; `TheOnePaidHandlerTest` banner case |
| R5 Legacy artifact sneaks back (Meta adapter declares it) → duplicate classes | build may pass with the wrong class | root `build.gradle.kts` global exclusion; `NextGenSdkOnTheClasspathTest` checks legacy-only classes are absent |
| R6 Callbacks off the main thread → splash watchdog/navigation races | crash or stuck splash | every callback through `onMain`/`dispatch`; source guard |
| R7 A load before `initialize` | refused, no ad | every load/start through `runWhenReady`; source guard |
| R8 Preloader keeps buying ads for premium / no-consent users | wasted requests, no shows | gates stop it on verdict / consent / config; `AdPreloadControllerTest` (stop releases waiters, late outcomes not reported) |
| R9 Missing app id → no ads | silent | `NextGenSdk` logs it; guard checks the manifest still carries the placeholder |

## 6. Events: same names and parameters, plus what is new

Unchanged names: `ad_request`, `ad_loaded`, `ad_load_failed`, `ad_load_crashed`, `ad_shown`, `ad_dismissed`, `ad_show_failed`,
`ad_impression_value`, `ad_clicked`, `app_open_decision`, with `ad_request_id` joins, `since_request_ms`, `reason`,
`refused_by`, `adapter_*`, `message`, `ad_host_dns`, `path`, `placement`, `type`.

- **`sdk = nextgen`** on all ten ad events, stamped by the analytics gateway (`AdSdkStamp`), from the first event of the
  process. **Absent = a legacy Android build, or iOS** — read with `platform` and `app_version_code`.
- `code` keeps the legacy integers (Next-Gen's enums carry them; checked from the SDK's bytecode) and `reason` keeps its
  words. New words only for codes legacy did not have: load `timeout` (4), `cancelled` (5), `not_found` (7),
  `ad_response_already_used` (12); show `h5_show_ad_not_loaded` (5); `preloader_refused` (our own: the SDK refused to start
  a preloader, e.g. the app-wide cap of 6). `precision` keeps 0..3.
- **Gone on load failures:** `cause_reason`, `cause_domain`, `cause_message` (Next-Gen's `LoadAdError` has no cause; the
  refusing network is in `adapter_*`). Show failures keep `cause_*` from the mediation error.
- New parameters: `requested_by = sdk` on an `ad_request` the SDK made on its own (retry, pre-expiry refresh, banner
  refresh), with no `since_request_ms` on its outcome (unknown, never zero); `sdk_wait_ms` on an App Open `ad_request` that
  waited for initialisation; `trigger = sdk_refresh` (banner); `since_request_ms` now also on interstitial `ad_loaded` /
  `ad_load_failed`; `ad_request_id` now also on interstitial `ad_shown`.
- **Reading changes to declare, not discover:** App Open and interstitial `ad_request` counts rise by the refill after each
  show and by SDK retries/refreshes (`requested_by=sdk`); fill = loaded / requests stays comparable only on rows **without**
  `requested_by`, or read as loaded / (loaded + failed). An `ad_request` opened when a preloader is stopped (premium,
  consent) has no outcome row, as legacy's pending requests had none (196 of 2,284).

## 7. Why legacy and Next-Gen cannot be switched at runtime

Both SDKs occupy `com.google.android.gms.ads` (duplicate classes; proven 2026-08-10, `MobileAds.openAdInspector` stopped
resolving with both present) and Google requires the legacy modules excluded from every configuration. A build carries one
SDK. So there is no Remote Config arm between them; the arm is the **build** (`sdk` absent vs `nextgen`). The only runtime
switches are inside Next-Gen: `preloadEnabled` per format, and the existing `enabled` (App Open) — turning a placement off is
a revenue decision, the owner's.

## 8. Rollout: one step at 99 % (owner's order), so the proof comes BEFORE the release

### 8a. Pre-release proof — every box, by the owner on his phone, before any upload

Build: a debug APK of this branch (test units) **and** a minified run (`benchmarkRelease` or the release candidate, R8 on).
The phone is registered as an **AdMob test device** (AdMob → Settings → Test devices, its advertising id), so production
units serve test-labelled ads and no invalid traffic is filed.

- [ ] (a) Banner, interstitial (a save that earns one), App Open on the **splash** (cold start) and on **resume** (home, wait,
      return) each load and show; the save interstitial appears **without** the spinner wait on the second save of a session.
      No rewarded format exists in this app.
- [ ] (b) `adb logcat -s InvotickAds AnalyticsGateway`: `[NextGen] SDK 1.7.0 initialised`, then for each format
      `ad_request`, `ad_loaded`, `ad_shown`, `ad_impression_value` each with `sdk=nextgen`; `[Meta] AdImpression sent` once per
      impression (Meta tROAS); the same events in Firebase DebugView (`adb shell setprop debug.firebase.analytics.app <pkg>`).
- [ ] (c) Mediation: Ad Inspector (the app's debug entry) shows Meta Audience Network **initialised**; the debug log's
      `[Mediation] … FacebookMediationAdapter state=COMPLETE`.
- [ ] (d) EEA consent: with a VPN / debug geography set to EEA, a fresh install shows no form on the splash and the form at
      the first ad moment; ads only after an answer.
- [ ] (e) Premium (a test purchase or the internal premium account): no banner slot, no interstitial, no App Open, and
      logcat shows `preloader stopped — premium`.
- [ ] (f) The R8/minified build starts, shows each format once, and logcat has no `ClassNotFound` / `NoSuchMethod` from
      `ads_mobile_sdk`, `com.google.ads.mediation` or `com.facebook.ads`.
- [ ] (g) A full-screen ad hides the banner (banner invisible under it) and an App Open never opens over an interstitial.
- [ ] (h) Return from the photo picker / a permission dialog shows no App Open (excursions).

### 8b. After the release: the halt rule, read hourly by build on the panel

Compare the new build against **build 120 phones in the same hours** (not against last week), release builds only.
Legacy baseline (120, 2026-12-01..03): App Open fill 64.4 %, show rate (shown / loaded) 58.1 %; interstitial fill 76.8 %,
show 94.8 %; banner loaded / (loaded + failed) 32.6 %; 1.78 impression rows per impressed phone-day (5.35 per 3 days);
splash `load_timeout` 48 %; failures 75 % `no_fill`, 24 % `internal_error`, "Unable to obtain a JavascriptEngine" 16.5 %.

**HALT the rollout in Play Console** if any of these holds over **6 consecutive hours with at least 300 new-build ad requests**:

1. `ad_impression_value` rows = 0 for any format that has ≥ 30 `ad_shown` in the same hours (a dead paid handler), or the
   `sdk` parameter is absent on new-build ad rows.
2. App Open fill (on rows without `requested_by`) below **54 %** (10 points under legacy), interstitial below **65 %**,
   banner loaded / (loaded + failed) below **25 %**.
3. Impression rows per active phone-day below **80 %** of the build-120 phones' value in the same hours.
4. `ad_impression_value` SUM per active phone-day below **85 %** of build 120's for **12 hours** (needs the panel SUM, §9).
5. Play vitals: user-perceived crash rate above **1.09 %** or ANR above **0.47 %** (Play's bad-behaviour thresholds), or
   either more than 0.3 points above 1.5.6's on the same days; any crash stack in `ads_mobile_sdk`.
6. `since_request_ms` median of App Open `ad_loaded` (rows without `requested_by`) above 1.5 × build 120's, or splash
   `load_timeout` share above 58 %.

### 8c. What a halt does and does not do (Google's Play help, answer 6346149)

Halting **stops further distribution only**. Phones that already updated keep the build; Play cannot roll users back, and
lowering a staged percentage is not a reliable remedy. The remedy is a **new build with a higher versionCode**. So, within
hours of a breach:

1. Halt in Play Console (owner).
2. Read the panel by build and format: which of 1–6, which format, which `reason` / `message` / `adapter_*`.
3. If the cause is the preloader (fill or request volume on App Open or interstitial only): set `"preloadEnabled": false` in
   that format's Remote Config JSON (owner's yes in chat) — Next-Gen then loads one at a time like legacy, no release.
4. Otherwise ship the fix build. **Kept ready before the upload:** a branch `revert/gma-nextgen-<versionCode+1>` = the
   release branch with this change's commits reverted (legacy 25.4.0 back, nothing else), version name/code already bumped,
   so the fastest fix is `clean :composeApp:bundleRelease` from a clean worktree by the release script — on the owner's word.
5. Resume the rollout only on the fixed build.

## 9. Panel measurement (rule 10: not done until the panel can read it)

Exists today: Release Impact "Release overview" compares a build against the previous one (eight guardrails, ad + premium
money per phone-day as LTV); `event-detail` gives one-key marginals by `appVersionCode`. **Gaps the baseline report proved,
which this release needs** (backend `invotick-apis` + panel `invotick-admin-panel`, a separate task, not built here):

1. A **Release Impact section "Ads SDK"** keyed on `sdk` (nextgen vs absent) and build, per format: requests, loaded, failed,
   fill (rows without `requested_by`) and loaded / (loaded + failed), shown, show rate, clicks, `ad_impression_value`
   **SUM** and rows per active phone-day, `since_request_ms` **p50 / p90 computed in SQL** (not from top-200 values),
   `sdk_wait_ms` p50 / p90, `requested_by=sdk` share, `reason` × format, App Open `outcome` × `path`.
2. Hourly granularity for the first 72 h, with the six halt rules of §8b drawn as lines and a red state naming
   "halt in Play Console" and the `preloadEnabled` switch.
3. Health Centre: a silence check "new build sends `sdk=nextgen`" (any ad row in 2 h without it on a build ≥ this one is
   red) and "paid rows per shown row by format" (0 with ≥ 30 shown is red).
4. Test with invented numbers through the real road (0141 harness): a synthetic 120 vs new-build set with a known answer
   (e.g. new-build App Open fill 50 % → rule 2 red; paid rows 0 → rule 1 red).
5. FEATURE-REGISTRY row for 1.5.7: ONE number = ad money per active phone-day, new build vs 120 in the same days; guardrails
   = §8b.

## 10. Rejected

- **Both SDKs in one build, switched by Remote Config** — impossible (§7).
- **Staged 5 % → 20 % → 100 %** — the owner chose one step at 99 %; the pre-release checklist is stronger instead.
- **Waiting for the 30 s adapter callback before loading** (Google's mediation advice) — would add up to 30 s to a cold
  start's first request; loads start when `initialize` returns, as legacy did. `skipUninitializedAdapters()` also rejected:
  it would drop Meta's bid on early requests by design.
- **Buffer size 2** (Google's suggestion) — doubles held ads and requests before we can read the effect.
- **Re-implementing `expiryHours` as an age cap on preloaded ads** — the SDK refreshes before expiry; age was never the cause.
- **Dropping the single-load path** — kept as the `preloadEnabled=false` way back and the fallback when the SDK refuses.

## 11. Size, R8, WebView, cold start (see the app report for measured numbers)

Debug APK, same base commit, built the same day: legacy 91,058,437 bytes → Next-Gen 92,329,527 bytes (**+1.27 MB, +1.4 %**).
Cronet arrives as the Java "fallback" plus Play Services' Cronet provider: **no new native library** in the APK. minSdk
unchanged (24). R8: `:composeApp:assembleBenchmarkRelease` (the release build type, minified, debug-signed, test app id —
not an uploadable artifact) builds clean with no missing-class warnings: 27,927,359 bytes. ProGuard: Next-Gen ships consumer rules (mediation
adapter keeps, obfuscated-name keeps); no app rule referenced the legacy package except a `-dontwarn`. WebView: Next-Gen's
ad WebView still needs a WebView provider; the existing catches on every load path stay ("Unable to obtain a
JavascriptEngine" was 16.5 % of legacy failures — the number to watch). Cold start: `initialize` runs on IO as before; the
first App Open request now waits for it (`sdk_wait_ms`).

## 12. Not verified (no device test was allowed)

No ad has been loaded or shown on a device with this build; threading of real Next-Gen callbacks; Meta adapter
initialisation under Next-Gen; the INVISIBLE banner stopping the SDK's own refresh; the R8 release build on a phone; actual
latency. All of §8a.

## 13. Addendum 2026-12-04 — the 1.5.7 candidate (owner: "build it", one candidate APK)

Branch **`release-candidate/1.5.7`**, worktree `kaam/worktrees/invoice-kmp-app-157`. Not pushed. versionCode / versionName
**not bumped** (still 119 / "1.5.5" in `composeApp/build.gradle.kts`; release prep is the owner's word).

**In it, in this order:**
1. Base `a1e694966` — `feat/ledger-payment-urdu` as committed on 2026-12-04 (ledger v3b, payment form v2 and receipt
   numbers, the statement's paid-invoice line, Repeat R2 + the reminder sheet, the nudges, the Urdu interface and invoice,
   the catalogue).
2. `89a3dfcdc` — `git merge --no-ff feat/gma-nextgen` (this decision). Merged clean: the Next-Gen branch starts at
   `4c7a04e49`, an ancestor of the base, and touches no file the 7 base commits after it touch.
3. `d202c3c3f` — cherry-pick of `e0c4ca82a` (`feat/157-paywall-v2-renewal-line`, made from `release/1.5.6`): the
   auto-renewal line over Continue on the **v2** paywall. One conflict in `PremiumPaywallV2.PlanBarV2`, resolved by keeping
   the base's charge lines (it has no `second` line) and adding the renewal line under them. It draws only inside
   `PaywallDesign.V2`, which stays behind its switch (OFF); v1's terms text is the same sentence via `autoRenewSentence`.

**Not in it:**
- The client page bottom bar (B1, decision 0247 on the other branch) — still being edited, uncommitted, in worktree
  `invoice-kmp-app-urdu` on `feat/ledger-payment-urdu`.
- Letters (`feat/letters`, decision 0247-letters) — not in 1.5.7.

**When B1 lands** (committed on `feat/ledger-payment-urdu`), from the candidate worktree:
`git merge --no-ff feat/ledger-payment-urdu` into `release-candidate/1.5.7` (nothing else; Next-Gen and the renewal line are
already in), then re-run the uncatalogued scan, the release gate, the debug APK and the R8 build.

Checks on the candidate (counts in the agent's report): uncatalogued `RuntimeText` literals = 0 (591 literals, 1,021
`rt_` keys); the release gate `testDebugUnitTest nonAndroidTests :composeApp:compileKotlinIosSimulatorArm64
:composeApp:compileDebugKotlinAndroid --continue --rerun-tasks`; debug APK and R8 `benchmarkRelease` built, nothing
installed on a phone.

## 14. Addendum 2026-12-04 night: what the device run changed

- **Fixed:** the save interstitial's preloader was never wired: `AdsInterstitialModule` did not pass `manager` (commit
  `a1cd6aa66`, guard `theInterstitialGateIsGivenItsPreloader`). On the emulator the save then showed a preloaded ad with no
  load wait.
- **Banner `reason=cancelled` (code 5)**: Next-Gen reports a banner request cancelled when a newer load replaces it (our
  120 s loop beside the ad unit's own refresh). Not a lost ad. **Banner fill on the panel excludes `reason=cancelled`.**
- **Meta adapter** cannot be seen initialising on a debug build: its app id is Google's sample, whose mediation list has no
  Meta. It is checked on the release build only (§8a c).
- The candidate grew after §13: B1 (`830a90926`), the splash instant-start A/B (`b62a8aaed`), the language-picker fix
  (`4843333ce`), the Urdu invoice (`8f3572a62`, renderer = web 4d6af68 build, sha256 246e173c…) and two Urdu strings
  (`2b7003a12`). Release branch `release/1.5.7` = that + `ac8829eeb` (121 / 1.5.7). Results:
  `kaam/research/rc-157-pixel-test-2026-12-04.md`.

## 15. Addendum 2026-12-04 early morning: the bundle and the release

- **The release bundle keeps only the written languages** (`androidResources.localeFilters`, commit `d1613c61c`).
  - Play refused the first 1.5.7 bundle at upload because of the library `uk` strings ("not supported for translation: uk").
  - With the filter, the uploader's dry run passes.
  - Ad SDK strings in other languages fall back to English, the same as the rest of a non-written language.
- Final release head `05e7cd659` (121 / 1.5.7). AAB sha256 `c77ade6c…`.
