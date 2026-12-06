# 0261 — RELEASE IMPACT OPENS ON THE LATEST RELEASE, read on its own first days against the previous release's own first days

**Date:** 2026-12-06. **Status:** built, tested (unit, real MySQL, throwaway-backend harness), deployed 2026-12-06 10:08 and 10:40 UTC (see §7).
**Owner's words (2026-12-06, in chat):** "Release Impact must show the LATEST version; the others too, but the latest is not in it at all."
**Related:** 0228 (panel round one), 0229 (the four goals), 0260 (stale-while-revalidate, keep-warm), 0141 (harness), the
day store (2026-12-01, `release_impact_chunk`), AGENTS.md 5a, `docs/measurement-definition-of-done.md`, `.claude/agents/release-impact.md`.

## 1. What was wrong

- The backend catalog stopped at 1.5.4 (118) and drew 1.5.5 as "not cut yet" while 1.5.7 (121) was live at 99 % (fixed the same
  morning, stage `1602bd5`: 1.5.5, 1.5.6, 1.5.7 listed, planned card 1.5.8).
- The page's main report (the scorecard's last two columns and the big section) was still pinned to the staged pair
  1.5.3 (117) against 1.5.2 (116): `ReleaseCatalog.SECTION_CODE = 117`.
- The silence check (`feature-events-arriving`) watched no 1.5.6 or 1.5.7 event.
- The main report's own compute took **43,395 ms cold and 12,836 ms warm** on 2026-12-06 08:39-08:40 UTC (server log), because
  its section read the "since 1.5.3" range: 48 days of cohort probes.

## 2. Decision

1. **The section reads the newest listed release by default** (`ReleaseCatalog.CURRENT = ANDROID.last()`), today 1.5.7 (121)
   against 1.5.6 (120). Any listed release with a listed predecessor can be asked for: `GET /v1/webpanel/release-impact?release=117`.
   On the page each such release card is a button; the newest is selected on open and labelled **latest**; the section title
   names the pair it reads (`1.5.7 (121) bamuqabla 1.5.6 (120)`).
2. **A release that went to 99 % at once (`Comparison.BEFORE_AFTER`) is read on its own first days.** After a 99 % rollout
   nobody gets the old build, so "the same days" hold almost no old-build installs (120: 25 first opens on 5 Dec, 3 on 6 Dec,
   against 150 a day before). So:
   - each side's window starts at its **first release cold start** (our own phones out), read once per build and kept in memory:
     1.5.7 at 2026-12-04 18:55:57 UTC, 1.5.6 at 2026-11-29 18:08:00 UTC (the typed dates are midnight 4 Dec and 30 Nov);
   - both windows have the **same length**: the current release's age, at most 7 days (`OLD_WINDOW_DAYS`), the read the
     scorecard's older columns already used;
   - the previous side is read **at the same age** (`ReleaseImpactReport.asOf`): a 120 phone counts in a 24 h / 7 / 14 / 30-day
     row only if that window had ended by 120's start + 121's age. Every probe looks only inside its own window, so this is
     exactly the read 121 gets now;
   - the page's range chooser no longer moves this section (it moves the timeline); the section says so.
   - A staged release (1.5.3) keeps the same-days read and the balance check. For own days the balance is `own_days`: no share
     to check, `a` and `b` are each side's new installs.
3. **"Data kam", never a verdict, while thin.** Unchanged rules: every row needs 200 phones a side and 10 outcomes (other
   minimums per row as before) or it is grey "data kam". Seven-day rows have no 1.5.7 phone until 2026-12-11 18:55 UTC; the page
   says "7 din wale number 11 Dec ke baad aana shuru honge". Read dates are counted from the real start (24 h: 2026-12-05 18:55).
   A red row still names its switch, never "remove an ad or paywall".
4. **The release's features are not read twice.** The section's "Badlav" line names what 1.5.7 changed and links to the
   sections that read each feature's arms: Ads SDK, Onboarding, Splash foran shuru, Splash guide, Guide ke do test.
5. **Older columns read final outcomes from the day store.** Every cohort probe looks at most 30 days past the first open, so a
   phone whose first-open day ended 32 days ago (30 + 2 days of late rows) has a final outcome: it is kept per first-open day
   (`release_impact_chunk`, kind `outcome`, the same 24-36 h time to live and fingerprint as the other kept days) and not probed
   again every 20 minutes. Columns now: 1.5.0, 1.5.1, 1.5.2, 1.5.3, 1.5.4, 1.5.5 (own first 7 days), then 1.5.6 and 1.5.7 (own days).
6. **Silence check, verified names only** (§4).

Rejected: keeping 1.5.3 as the headline (the owner's complaint); comparing 1.5.7 with 1.5.6 on the same days (1.5.6 has ~1 %
of new installs after 4 Dec: a comparison of 150 a day against 2 a day); typed midnight as the window start (gives 1.5.7 19 hours
with no install); counting the previous release's phones finished by now (they are older than the current ones: unequal reads);
a new section endpoint for the older columns (not needed once their outcomes are kept, §7).

## 3. Measurement (rule 10)

| | |
|---|---|
| **Number** | per release pair: G1 within 24 h of the first open (confirmed share or payment, 0006), new installs whose 24 h are over; the same rows as before (G1 7 d, PDF 24 h, active days, real action 7 d, return 2-7 / day 7 / day 30, gone 14 d, LTV, ad money and premium net, errors, sync defects, splash pass) |
| **Denominator** | new installs (first release cold start with `is_first_open=true`, Android, release builds, our own and test phones out) in each build's own window whose row window has ended at the current release's age |
| **Declared expectation** | the release must not break a guardrail (reconstructed, as the page says: no win can be claimed from it). Each feature's own expectation lives in its own section |
| **Guardrails** | the eight standard guardrails and the four goals (0229), unchanged thresholds |
| **Production, 2026-12-06 ~09:00 UTC** | 1.5.7: 237 first opens since 4 Dec 18:55 (15 + 150 + 72 by day); 1.5.6 own first days: 147-164 first opens a day; 121 had 232 phones with an open in 24 h, 120 90. So on 6 Dec the 24 h rows have about 100-150 finished phones a side: grey "data kam" until about 200, expected on 7 Dec |

## 4. Silence check rows added (each name checked in the shipped branch and on production)

| Event / parameter | Build | Code evidence | Production rows (24 h unless said) | Rule |
|:--|:--|:--|:--|:--|
| `splash_instant_assigned` | 121+ | `SplashInstantStart.ASSIGNED_EVENT`, release/1.5.7 `a01fe3f7c` | 205 rows / 202 phones (5 Dec) | 24 h, 100 phones |
| `howto_assigned` | 121+ | `SplashHowToSplit.EVENT_ASSIGNED` | 279 / 194 (5 Dec) | 24 h, 100 phones |
| `howto_shown` | 121+ | `SplashHowTo.EVENT_SHOWN` | 101 / 79 (5 Dec) | 24 h, 100 phones |
| `ledger_design_assigned` | **120 only** | `LedgerDesign.kt` (release 1.5.6); **absent from 1.5.7** (`LedgerDesign.kt` has only the enabled switch) | 3, 14, 15, 21, 4 a day (1-5 Dec), 0 on 121 | 7 d, 1,000 phones, off by default (`ledger_design_v2_percent`), new `lastCode = 120` |
| `ad_request.sdk` | 121+ | gateway stamp (0248) | 2,407 of 2,407 rows on 121, 0 on 120 | param, 20 rows |
| `splash_ready.splash_arm` | 121+ | gateway stamp (0255) | 286 of 286 | param, 20 rows |
| `watch_ad_click.dialog_variant` | 121+ | `PremiumSaveSheetSplit.PARAM` | 30 of 30 (`ad_dialog_shown` has 0 rows on 121: it is a screen_view) | param, 20 rows |

**Very rare events (added after the first deploy).** Once 1.5.6 (120) was listed, the check judged its rare events for the
first time (1,057 phones in 7 days, past the 1,000-phone rule), and `unpaid_reminder` read "no data yet": 0 rows on 120 in
7 days, 7 rows on every build in 45 days; it would have turned CRITICAL at 168 h (about 18:08 UTC on 6 Dec) for a feature
that is simply rare. Measured, 7 days to 6 Dec, build 120: `rate_sheet_result` 1, `next_step_card` 2, `first_forms_close` 2,
`support_help_whatsapp` 3, `unpaid_reminder` 0. These five now need **5,000 phones in 7 days** (`VERY_RARE_MIN_PHONES`);
until then they are listed as "too few phones to judge", never green, never red. `repeat_action` (17), `reminder_opt_in` (11),
`signup_invite_result` (32) and the gate result (30) keep 1,000. Live check after the change: §7.

Not added, and why: `howto_ended` (8-44 a day: too close to zero for a 24 h rule), `howto_start_tapped` (an auto-captured tap id,
denylist-governed), `app_open_decision.splash_ad_arm` (only the guide's phones carry it: 187 of 632), `premium_sheet` (a value,
not an event). If the owner turns the guide off (`splash_howto_enabled` = false) the two `howto_*` rows go silent by design and
must be taken out of `ReleaseCatalog.FEATURES` in the same change.

## 5. Tests with a known answer

- `ReleaseImpactReportTest` (3 new): 45/300 against 40/400 with 40 pending 121 phones and 100 late 120 finishers in no denominator
  (+5.0 pt); seven-day rows thin, recommendation WAIT on `return_2_7`; the as-of read keeps 400 of 500.
- `FeatureEventsArrivingCheckTest` (2 new, production's counts): every new row "arriving", Ledgers never judged on 121, not
  critical; on 7 Dec 120 with no `unpaid_reminder` row is listed "needs 5000", not red; a silent `howto_shown` is WARNING at 41 h
  and CRITICAL at 53 h.
- `ReleaseImpactControllerRangeTest`: default range from 2026-12-04; `release=117` accepted, 122/114/abc/999 refused.
- `ReleaseImpactReadsAreBoundedTest`: the new first-seen read has a statement limit, a named index, both bounds and a cap.
- `ReleaseImpactOnARealDatabaseTest`: the 7 staged-path tests green, plus 1 for kept final outcomes (4 phones 40 days back: cold one probe statement, warm none, the same rows); with the stored outcomes ignored on purpose it goes red.
- Gate: release-impact and health packages, controller, bounded reads, real MySQL: 437 of 437 (fresh run, `cleanTest`); CI suite 2,334 tests green on `1cba5d9` and `bcf1baa`.
- Harness round 10 (`ops/harness/release-impact/seed_and_check_r10.py`, `RI_ONLY_R10=1`): results in §6.

## 6. Harness (throwaway backend, branch jar, local `invotick-test-mysql`, never production)

- **Round 10 alone** (`RI_ONLY_R10=1`, clock 2026-12-06 09:14 UTC, 773 app-shaped batches): **24 of 24** over HTTP. The section
  read 121 against 120 with no `release` parameter, both windows 38 h 19 min, starting 2026-12-04 18:55 and 2026-11-29 18:08;
  G1 24 h **40 / 197 against 23 / 227** (+10.2 pt, 95 % 3.4 to 17.2), worked out by hand in Python at the answer's own
  clock; status **thin** (197 < 200); the 20 pending 121 phones and the 40 late 120 finishers (all with G1) in no denominator;
  G1 7 d thin; balance `own_days` with 280 new installs on 121; our own phone set aside (1); 24 h read date 2026-12-05 18:55;
  silence check: `splash_instant_assigned` and `howto_assigned` "150 rows" on 121, silent `howto_shown` WARNING at 38 h (not
  red), `ledger_design_assigned` never judged on 121. The first run of this round failed 5 checks on my own wrong
  expectations (hand counts made at the seed's clock, not the answer's): the checks can fail.
- **Round 1** with `release=117` (the staged pair): **44 of 44**. Its first run returned the T1 answer for T2-T10: the harness
  took a stale neighbour answer (decision 0260 shows the newest answer of the same range shape, marked stale, while a new
  window is computed). The harness now waits for a fresh answer of its own window; the backend behaviour is as designed.

## 7. Speed and deploy

Backend `stage`: `6659381` (this change), `1cba5d9` (CI: the test worker's heap), `bcf1baa` (very rare events). Panel `main`:
`e6adc88` (Vercel).

- **CI.** The catalog fix `1602bd5` and this change's first pipeline (3160083488, 3160152518) never deployed: the Gradle test
  worker ran out of its 768 MB heap at the end of the suite (2,257 of 2,259 and 2,322 of 2,334 passed; the failures were
  "Failed to obtain JDBC Connection" in unrelated webpanel tests after `OutOfMemoryError`). `1cba5d9` raises the worker to
  1,024 MB and lowers the cached Spring contexts from 4 to 3 (about 2.9 GB of the Mac runner's 3.5 GB container). Pipelines
  3160192231 and 3160253457 passed: test, docker, deploy:new-server.
- **Speed, measured on the live API** (admin bearer, `https://stage.invotick.com`, default range):

  | Moment | What | Time |
  |:--|:--|:--|
  | before (server log, 2026-12-06 08:39-08:40) | the old main report, "since 1.5.3" | 43,395 ms cold, 12,836 ms warm |
  | first compute after the first deploy (10:08) | every older column's days and final outcomes read and kept for the first time | 125,484 ms (computing, then 200 at 2 min 9 s after the first ask) |
  | a second key right after (10:11) | the kept days and outcomes reused | about 9 s end to end |
  | a cached answer | | 0.63-0.76 s |
  | after the second redeploy (10:40, day store already filled) | cold JVM, kept days | 21,600 ms (computing, then 200 at 33 s) |
  | section endpoints after deploy | all ten | 200, 0.47-1.3 s, splash-guide 7.3 s (its own compute) |
  | `release=117` / `release=122` | | 200 in 7.1 s / 400 |

  No `computation stopped at the statement limit` line from `[release-impact]` in the new container. The compute is still
  above 10 s after a restart (21.6 s); visits do not wait for it after the first answer (stale-while-revalidate, keep-warm),
  and the first answer after a deploy arrives through "computing" in about half a minute. If that is too slow, the next step
  is the older columns as a section of their own (they do not change: their outcomes are final).
- **Live answer, 2026-12-06 10:40 UTC:** section 1.5.7 (121) against 1.5.6 (120), own days, both windows 39 h 44 min;
  G1 24 h **4 / 108 against 2 / 134** (+2.2 pt, 95 % -2.2 to 7.8), status thin ("data kam": under 200 a side), every 7-day
  row thin, recommendation WAIT; balance `own_days` 264 / 258 new installs; scorecard columns 114-119 own first 7 days,
  120 and 121 own days; read dates 24 h 2026-12-05 18:55 (now), 7 d 2026-12-11 18:55, 30 d 2027-01-03 18:55.
- **Live silence check after `bcf1baa`:** all seven new rows arriving (`splash_instant_assigned` 232, `howto_assigned` 296,
  `howto_shown` 90 rows on 121; `ledger_design_assigned` 57 in 7 d on 120; `ad_request.sdk` 2,507 of 2,507,
  `splash_ready.splash_arm` 297 of 297, `watch_ad_click.dialog_variant` 28 of 28). The card is WARNING only for
  `first_invoice_preview_close` "waiting for its Remote Config key" (`first_invoice_post_arm` is off by default: true).
  The earlier "No build has 100 phones in 24 h" warning is gone; `unpaid_reminder` and `rate_sheet_result` on 120 are listed
  "1059 phones in 7 d, needs 5000".
