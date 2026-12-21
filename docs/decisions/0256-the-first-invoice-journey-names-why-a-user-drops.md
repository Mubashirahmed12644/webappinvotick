# 0256 — The first-invoice journey names WHY a user drops: the small steps before a press, and the background pieces of the start

**Date:** 2026-12-04. **Owner's order (2026-12-04, translated):** from install to the first invoice, every place a user drops must be traced in every way. Not only "he did not press Next" but also "did he type the name first". The splash must report its background pieces too, not only what the user sees, so each piece's contribution is caught. Make sure of it in the latest version going out.
**Built on:** app branch `feat/funnel-events-157` (from `release-candidate/1.5.7`, head `9ba929af6`), worktree `kaam/worktrees/invoice-kmp-app-funnel-events`. **State:** built and unit-tested on the Mac. Not pushed, not released, nothing installed on a phone, no Remote Config written, no backend or panel change. Android; the common parts also reach iOS (see 6).
**Audit behind it:** `kaam/research/funnel-event-audit-2026-12-04.md` (43 steps walked, 10 where the WHY could not be told, 5 fixed here). **Related:** 0006 (G1), 0023, 0110, 0150, 0234 (the tabs' typing proxies and refused press), 0252 (inline), 0254, 0255 (splash instant start), 0248 (Next-Gen), AGENTS-EVENTS 1.1, 1.7, 1.11, 1.22, 1.42.

## 1. What the data said before any change (2026-12-01 to 12-04 08:00 UTC, release, Android, 1.5.6)

- 95 inline phones, 50 never pressed Next. **0 of the 50 had typed the business name** (`business_form_text_typed`): the question "did he type the name" was already answerable, and the answer is no.
- Their first leave row: 12 an ad click, 6 an ad on top, 12 back, 6 the X (a median of 5 s, `had_input=false`), 3 screen off, 3 `reason=unknown`, 4 no row at all, 1 covered by the consent form. Control: 43 of 88 never opened the business sheet, none tapped the card, 21 left with an ad on top.
- What those rows could not say: whether the keyboard ever came up, whether Next was pressed and refused, what the field held when the person left. And for the splash: first frame at a median of 2.7 s and a p90 of 7.0 s on first opens (n=454), with nothing inside it.

## 2. Decided

All of it is measurement. No screen, ad, paywall, string, sign-up, purchase or Remote Config key changes (`tools/analytics/measurement-only-check.sh release-candidate/1.5.7` is OK: no file under `core/ads` is touched).

### 2.1 `startup_steps` (new coded event, Android, once per cold open)

Nothing is pressed, so it is coded (AGENTS-EVENTS 1.5). It is sent right after `app_cold_start`, on the first foreground of a process that timed its steps. `MyApplication.step` already timed each step of `Application.onCreate` (it runs on the main thread before the first frame) for logcat and Crashlytics; the same numbers now also go to `StartupTimings` and from there to this row.

Keys, whole milliseconds, nothing typed by anyone:
`pre_ms` (what the system spent before our first line), `create_ms` (the whole `onCreate`), `kind` (`foreground|background|unknown`: how the process began), and `<step>_ms` for each step that ran: `koin`, `app_language`, `billing`, `consent`, `play_services`, `ad_managers`, `analytics`, `play_referrer`, `analytics_lifecycle`, `auth_session`, `auth_session_bg`, `guest_restore`, `sync_manager` (builds the Room database), `foreground_params`, `store_review`, `exchange_rates`, `work_manager`. The names are a fixed table (AGENTS-EVENTS 1.8), never code symbols. A step that did not run is absent, never 0 (1.7); a step this table does not know is not sent.

**Why a separate event and not parameters on `app_cold_start`:** `app_cold_start` already carries 45 distinct keys and the panel's Event detail reads 30 to 40, commonest shape first (1.22): 17 more keys would be the first cut and invisible. The row costs +566 a day.

### 2.2 `first_forms_button` `outcome=refused` (rows of an existing event, inline arm)

A Next pressed while the field is not ready (empty, no digit, over the money limit), by the button or by the keyboard's key. The screen does what it did (the cursor comes back, the person is told nothing); only the press becomes a row. It is the **same row** as a ready press (`tab`, `button`, `method`, `order`, `step`) with `outcome=refused`, and, only here, `field` (`name|price`) and `reason` (`empty|no_digit|over_limit|not_a_number`), the tabs' own shape (0234) so one query reads both roads. No text typed ever. At most the first 3 refusals of a step visit leave a row; all are counted in `ff_refused`.

This **reverses the "said nowhere" line of 0252** for analytics only. The disabled bar consumes the tap, so it was not even a `dead_tap`: the press was invisible. It is not a coded twin of a tap (1.11): the disabled bar has no tap id of its own, and the keyboard's key never had one.

### 2.3 The leave state: 7 parameters on the two rows that say the person left (zero rows)

On `app_background` and `invoice_screen_close`, **only while an inline step is open** (stamped by the gateway by event name, the way `sdk` is on ad events, so no call site can forget it):

| Key | Values | Absent when |
|:--|:--|:--|
| `ff_step` | `business`, `client`, `item_name`, `item_price` | no step is open |
| `ff_text` | `empty` (blank or spaces), `not_ready` (typed, Next still disabled), `over_limit` (the price's red line shows), `ready` (Next enabled), `saving` | no step is open |
| `ff_keyboard` | `up` (now), `down` (it was up in this visit and is not now), `never` (not up at any time in this visit) | no step is open |
| `ff_ms` | ms since the step was shown | no step is open |
| `ff_kb_ms` | ms from the step shown to the keyboard first up | the keyboard never came up |
| `ff_kb_hides` | times the person put the keyboard away in this visit (first back, a tap on the dim) | no step is open |
| `ff_refused` | refused presses in this visit, counted past the three rows | no step is open |

A "visit" is one showing of one step. The words come from the flow's own rules (`InlineVisit.textState` reads `canProceed` and `priceRefusal`), so they cannot disagree with what Next does. Closed words and counts only.

### 2.4 The splash decision's two marks: `sdk_ms`, `consent_ms` (zero rows)

On `app_open_decision` with `path=splash` only: `sdk_ms` (ms from process start to the ad SDK's `initialize` returning) and `consent_ms` (ms to the consent gate's answer first being known; a stored answer is known at start, so a small value is normal). **Absent = it had not happened by the decision** (the `rc_ms` meaning, 1.7), never 0. Stamped by the gateway; the ad gate itself is not edited. They complement the existing `ad_request.sdk_wait_ms` (the SDK wait inside one request) and the `consent_state` / `ads_mode` stamps (the state at the decision).

## 3. The one number, its denominator, the expectation, the guardrails (rule 10, item 1)

| Row | The number the owner reads | Denominator | Declared expectation | Guardrails |
|:--|:--|:--|:--|:--|
| `startup_steps` | per step, p50 and p90 of `<step>_ms` and its share of `create_ms`, first opens and returning apart, by RAM class | cold opens with the row, release, Android, last 7 days | the steps explain at least 70 % of `create_ms`; a step over 25 % of `create_ms` at p90 is the first to read | n shown, under 100 "data kam"; never a colour verdict on a phone class |
| `outcome=refused` | refused presses per 100 visits of a step, and the leave rate after one | `first_forms_inline_<step>` views, inline arm | a high `empty` rate on one step says the step is unclear; printed as a count, never a verdict | ready presses and G1 invoice created must not fall |
| `ff_*` | of the inline leaves, the share with `ff_keyboard=never`, and the table `ff_step` x `ff_text` | inline `invoice_screen_close` and `app_background` rows with `ff_step` | `ff_keyboard=never` is rare; if it is not, that is a defect to fix before reading anything else | a leave row inside an inline visit with no `ff_step` is a gap in the stamp |
| `sdk_ms`, `consent_ms` | on splash decisions, the share where the SDK was not up and where the consent answer was not known, per outcome | splash `app_open_decision` rows, build 121+ | `load_timeout` and `consent_pending` are explained by an absent mark rather than the network | read beside ad revenue per first-time phone, never alone (AGENTS.md section 1) |

Panel read, silence checks, and the invented-data test plan are in section 4 of the audit note. **Not built.** The work order for backend and panel follows the owner's yes.

## 4. Rows a day (against 37,096 events a day, release, 2026-12-02)

| Item | Rows a day |
|:--|--:|
| `startup_steps` | +566 (one per cold open; 566 `app_cold_start`) |
| `outcome=refused` rows | about 20 to 100, unmeasured; ceiling 3 x 4 steps x about 72 inline phones = 864 |
| `ff_*` and `sdk_ms` / `consent_ms` | 0 (parameters) |
| **Total** | about +600 to +700 (+1.7 %) |

## 5. Rejected

- **A coded `first_forms_step_ended` row per step visit** (one summary row with typed, keyboard, ready, result): it repeats facts already in the step view, the typing proxy and the button row (1.11), and it cannot be sent for a process that dies, which is exactly the case wanted. Parameters on the two leave rows do the same job with zero rows.
- **`field_focused` / `keyboard_shown` as their own events:** the inline field focuses itself, so a "focus" row would fire on every visit and say nothing; the keyboard state is a parameter on the rows that need it.
- **`ff_*` on every event while a step is open:** volume in bytes on about 10 rows a visit for a fact only the leave rows need, and it would push the Event detail's key budget on every event.
- **A persisted "last step" read at the next cold start** (the splash marker's pattern) for the forms: it explains a process killed mid-step only when the phone returns, and the leave rows already cover the returning case. Left for a later decision if the silent 8 % matters.
- **Startup steps as parameters on `app_cold_start`:** see 2.1.
- **`startup_steps` per step as one packed string** (`koin:310,billing:80`): a string cannot be grouped or sorted (1.22); one numeric key per step can.
- **Editing the ad gate or the consent switch to record the marks:** the marks are written where the app already starts the SDK and the consent gate (`MyApplication`), and stamped by the gateway, so `core/ads` stays untouched.
- **Naming the ad on top in `app_background`:** needs the analytics module to know the ads module (it does not, and must not); the join belongs in a panel read.
- **Stamping the control arm's sheets now:** a different composable per sheet (business, client, item, line), more screen-side change; asked as the owner's question 2 in the audit.

## 6. Limits, in plain words

- A phone that dies with no leave row and never returns is not explained by any event (4 of 50 inline phones).
- `reason=unknown` on `app_background` is unchanged.
- A share chooser that is backed out sends nothing.
- `ff_*` rows are rare keys: until the backend ingest stores them they are read through Copy/Download on Live Events (1.22).
- iOS: the refused row and `ff_*` are common code and ride on the iOS build; `startup_steps`, `sdk_ms` and `consent_ms` are Android only (absent on iOS, which is unknown). Not run on an iPhone or the simulator in this work; whether iOS is dealt the inline arm was not verified.
- Proven by unit tests (what each row carries, that it fires once, that it cannot fire twice for one action, that a mutation turns the test red). Not yet seen on a phone: a debug-device logcat run is owed before release.

## 7. Files

App (branch `feat/funnel-events-157`): `core/common/.../debug/StartupTimings.kt`, `composeApp/.../MyApplication.kt` (records the steps and the two marks), `core/analytics/.../AnalyticsLifecycle.kt` and `AnalyticsLifecycleObserver.kt` (the row), `core/analytics/.../FirstFormsStepState.kt` and `AnalyticsGatewayImpl.kt` (the stamps), `domain/.../firstforms/InlineFirstInvoiceFlow.kt` (the refused effect), `domain/.../firstforms/InlineVisit.kt` (the visit state), `feature/document/invoice/.../InvoiceScreen.kt` (wiring). Tests: `StartupTimingsTest`, `FirstFormsStepStateTest`, `AnalyticsLifecycleTest` (two new), `TheInlineFlowNamesAPressItRefusedAndWhereThePersonWasWhenTheyLeftTest`, `TheFunnelEventsAreWiredAndOnlyMeasureTest`, and the updated `TheInlineFlowMovesOnlyOnAReadyFieldAndSavesOnceTest`.

## 8. Addendum (2026-12-04): the Kaghaz paper adds ONE parameter to each inline step's `screen_view`

The owner approved option A of the first-step design (the "Kaghaz": a small invoice paper above the open field of the inline first-invoice flow; mockup `first-step-business-name`) for everyone on the inline arm, behind the Remote Config text key `first_forms_paper_enabled` (code default on; only `false`, `0`, `off`, `no` switch it off).

- **`paper` on the step's `screen_view`** (`first_forms_inline_business`, `_client`, `_item_name`, `_item_price`), beside `order` and `step`: `full`, `compact` or `none`. It is what the person actually had above the field, decided once when the flow opened from the window and the tallest step, so it is the same word on all four views of one visit. `none` is sent when the switch is off (known: no paper). **Absent = unknown** (a build before the paper, or a window that had no size yet): never read an absent `paper` as `none` (AGENTS-EVENTS 1.7).
- **No new event, no second row for any press.** The paper sends nothing and takes no press. It is a parameter on the surviving event (AGENTS-EVENTS 1.44's rule), so `ff_step`, `ff_text`, `ff_keyboard`, `ff_ms` and the `refused` outcome on `first_forms_button` are untouched.
- **Reading it:** the panel splits the first-Next share, the `invoice_created_success` share and the G1 shares by `paper in (full, compact)` against `none` and against builds without the parameter. A phone whose window was too small for the paper is a `none` phone, not a control: it is a different kind of phone, so the comparison must not be read as a clean arm.
- **Total rule (verified in code 2026-12-04):** the paper prints a Total only while the document's own total is the price times one: the item is written with quantity 1 and no discount or tax, and a new document has no document discount, tax or shipping. If a kept draft brings one of those, the paper prints no Total.
- **Decided with it:** the item-name chip on the price step is dropped where the paper stands (the name is a line on the paper, a rename is Back); where there is no paper (switch off, or no room) the chip stays as it was. The business field's hint becomes `first_forms_inline_name_hint`, "Your name or business", while the switch is on.
- **Not measured yet:** the panel read of `paper` (rule 10 of AGENTS.md: a synthetic run through the real road) is owed before the owner reads any number from it.

## 9. Addendum (2026-12-04): every Save press gets an id, and `gate_result` says how it ended

**The question it answers: for every Save press, what did it end in?** The events of one press (`create_inv_saved_click`, `ad_dialog_shown`, `watch_ad_click`, `ad_dialog_dismissed`, `ad_dailog_premium_click`, the interstitial's `ad_shown` / `ad_dismissed` / `ad_show_failed`, `invoice_created_success`, `error_shown`) had no common key, so a press could not be followed from Save to its result. App branch `feat/save-path-events-157` (from `release-candidate/1.5.7`), worktree `kaam/worktrees/invoice-kmp-app-save-path`. Parameters only: **0 new rows** (AGENTS-EVENTS 1.1: a parameter on the surviving event, never a second event).

- **`save_press_id`**: a random 12-character id minted per Save press. A **join key** (1.18): the panel counts distinct ids and never groups by one. On: `create_inv_saved_click` (the auto-captured tap; the tap pipeline does not take a parameter at this call site, so the gateway stamps it by event name, the way `sdk` and `ff_*` are stamped), and the preview-first sheet's `preview_sheet_save` (the same "Save pressed" step, decision 0234); `ad_dialog_shown`, `watch_ad_click`, `ad_dialog_dismissed`, `ad_dailog_premium_click` (only the invoice's gate before the save: `document=invoice` and `position=before_save`, so an estimate's dialog and the dashboard's moved dialog carry none); the Save interstitial's `ad_shown`, `ad_dismissed`, `ad_show_failed` (`type=interstitial`, `placement=interstitial`); `invoice_created_success`; `error_shown` with `action=save`; and `ci_save_validation_failed` (added beside the list so a press refused by validation does not end with no id). Present only while the press is open; absent = unknown (1.7). A press with no dialog (premium, switch off, the first-invoice test's move) still gets an id.
- **`gate_result`** on `invoice_created_success` only: `ad_shown | no_fill | timeout | show_failed | consent_skip | unverified_skip | premium | no_dialog`. `premium` = a premium phone's save, or Play said premium at the gate; `no_dialog` = no dialog stood in front of this save (the switch is off, or the first-invoice test's `move` arm, whose dialog is owed later on the dashboard: split by `gate_arm`, already on the row). For the dialog's door the word is read from the ad layer's own rows after Watch (`ad_shown`, `ad_show_failed`, `ad_load_failed`, a request with no answer = timeout) and, where the gate stepped aside with no row, from the ad layer's state when it handed the save back (consent not yet answered, Play not yet confirmed). **Absent = unknown**: a gate that left no trace, a load that crashed, and a gate that was skipped for a reason that has no row (Play Services missing, the switch for loading off) are never guessed into a word.
- **`ms_since_save_press`** on `invoice_created_success` only: milliseconds from the press (the tap) to the row.
- **How it is stamped:** `SavePressTrail` (core/analytics) is called by the gateway on both its paths (a coded event and a screen view, because `ad_dialog_shown` is one). The ad module (`core/ads`) and the dialog are **not edited**; the screen only says which door the click took and reads the ad layer's state when its gate hands the save back (read only).
- **Rejected:** a separate "save press" event (1.1); the id on every event while a press is open (volume, and the Event detail key budget, 1.22); a `gate_result` on the dialog rows (they happen before the result exists); editing `core/ads` to emit the result (the ad gate stays untouched).
- **Panel read:** not built. Rule 10 of AGENTS.md (a synthetic run through the real road) is owed before the owner reads a number from these two parameters.

### 9.1 The check that moved before the dialog (behaviour, same branch)

A Save that is **certain to be refused** is refused before the ad-or-premium dialog opens, so the person never watches an ad for it (30 days to 2026-12-04, audit figure not re-measured here: 33 such events on 4 phones). Moved before the dialog, on the dialog's own door only: the invoice number another invoice of the business already has (typed numbers only; the app's own numbers are moved on quietly at the write as before) and the checks `validateFields` makes after the ad (currency, a blank number, a discount or a money amount over its limit). The refusal is shown exactly as the save shows it (the same message, `ci_save_validation_failed` or `error_shown`), reported once, and no dialog and no ad request follow. The save keeps its own checks where it writes (a number can be taken between the press and the write). Not touched: which saves show the dialog, the gate arms, the ad unit, the dialog, premium, timing, `core/ads`; the edit screen keeps today's order. No remote flag: it is a correctness fix that only removes an ad impression from a save that could not succeed, and the repo's flag rule (PROJECT_RULES universal 1) is for changes of what a user sees at a decision, not for refusing earlier with the same message.
- **Seen on the way, not changed:** the sentence a person reads for a taken number is the generic "Couldn't save this invoice. Please try again." (`ShownError.save`). Trying again gives the same answer. A sentence that says the number is taken, and opens the number field, needs the owner's wording.
