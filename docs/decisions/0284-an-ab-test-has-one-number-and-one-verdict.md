# 0284 — An A/B test has one number, one verdict, and results that are ready before the page is opened

- **Date:** 2027-01-01
- **Status:** built on branches (`invotick-apis` `feat/ab-precomputed`, panel `feat/ab-tests-decision-page`), not deployed.
  The owner approved the mockup, 3 points as the smallest difference worth acting on, and going live in one go (popup,
  2027-01-01).
- **Decision:**
  1. **Nothing is counted when the page is opened.** One background worker writes one row per phone and test (`ab_phone`)
     as the phone's event arrives, asks what the phone did only once its own days are over, and stores every test's result
     each hour (`ab_result`). One test that fails leaves the others, and its own last good result, alone.
  2. **Each test has one number, written down in `ExperimentCatalog` before it is read.** The others are guardrails.
  3. **The verdict is taken once.** The phones needed are worked out for 3 points (80 % power, 5 % two-sided) from the rate
     of both sides together, so the plan cannot see who is ahead. At that number and at least 14 days, and after the last
     phone's days are over, the verdict is taken and kept in `ab_verdict`. Later phones are shown beside it and never move it.
  4. **The split is checked** against the share each phone says it used. One in a thousand or rarer: no verdict.
  5. **A test on ads is never given advice.** Both sides and the ad money are shown and the decision is the owner's.
- **Why:** the page had met a new limit three times as its tables grew, and its "PROVEN" was wrong too often: looked at every
  day, a test that changes nothing was called a difference in 17 of 100 simulated runs.
- **Rejected:**
  - sequential tests, Bayesian reading, corrections over many numbers: one planned look at one number needs none of them;
  - a bought tool or a warehouse: a new road for personal data, for about 120 new phones a day;
  - pooling all phones when a test's share was changed: it compares different weeks. The difference is worked out inside each
    share and put together;
  - a second verdict for the banner test: 0282 decides it on money per banner phone-day, on Release Impact;
  - listing the 4th-invoice gate's `premium_only` side and `save_dialog_premium_percent`: the first has its own report and is
    at 0 %, the second is a switch for everybody and not a split.
- **Consequences:** four new tables, nothing existing altered. Old tests keep their history after the events are deleted at
  180 days. Changing a test's number or the rule of the verdict means raising `VERDICT_LOGIC`: every test is then judged again.

## The numbers

| Test | The one number | Of whom | Written expectation |
|---|---|---|---|
| tour, French, translated, first forms, first post, first gate | real invoice (shared or a payment on it) in 7 days | new phones | none was written before the start |
| splash instant, splash guide, guide ad, guide mode | invoice saved in 24 h | phones dealt | instant: more first invoices (0255); guide ad: +3 points; guide mode: +5 points on the guide's button (0259) |
| nudges | another invoice in 7 days | phones dealt after a first invoice | +4 points, 14.2 to 18.2 (0227) |
| sign-up invitation, sign-up card | signed up in 14 days | guests dealt | none |
| Premium screen | pressed Continue in 7 days | phones that saw it, 12 to 27 Dec 2026, 1.5.9 and newer | none |
| banner | decided on Release Impact (0282) | | |
| splash wait, ledger look | none: no number was ever agreed | | |

**Guardrails of every test**, at 99 %: invoice saved in 24 h, came back on day 2 to 7, a crash or freeze in 7 days, ad money a
phone in 7 days (US dollar rows), Premium bought in 7 days. The same at 99.9 % while a test runs is a warning on the page and in
the Health Centre, never a verdict.

## What can mislead

- About 5 tests in 100 that change nothing will still be called a difference. The page says so.
- A difference can be real and under 3 points; the page says that too.
- The Premium screen: Continue is not a purchase. Purchases were too few to compare (0 and 1 by 28 Dec).
- "Premium bought" counts a started free trial.
- `splash_guide`: a phone held back first and dealt later counts from the real deal.
- First forms and first gate used the same dice on 1.5.5, so their phones before 1.5.6 are in no comparison.
- A phone counts from its first deal ever. The old page counted the first inside the chosen range, so small differences
  between the two are expected.

## Silence

Health Centre card `ab-tests-refresh`: results older than 3 h (24 h critical), an `..._assigned` event no test lists, a running
test that dealt no phone for 72 h, a crooked split, early harm.

## Proof

`AbDecisionTest` (known answers, tests that change nothing, a true 3 points), `AbTestsStoreOnARealDatabaseTest` and
`AbTestsStoreVolumeTest` on a real MySQL, and `ops/harness/ab-tests/run.sh`: 7,945 invented phones through
`POST /v2/analytics/track` to the endpoint, every number worked out by a second implementation, then the page in real Chrome
(`tools/ab-tests-page-check.mjs`). `AB_SEED_ARGS=--drop-arm` must make it fail.

## Going live, in this order

1. `V20270101_20__ab_test_tables.sql` alone. 2. The code: worker on, page on the old read. 3. The worker fills the tables in a quiet
hour. 4. `ops/harness/ab-tests/compare.py` on one closed stretch of days. 5. `ABTESTS_READ_FROM_STORE=true`. 6. The panel.
