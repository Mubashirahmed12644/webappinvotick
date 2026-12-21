# 0274 — The first invoice is read on EVERY new phone, in three separate rows, and "abhi tak" is said out loud

**Status:** built 2026-12-20 on branches only, not pushed, not deployed.
Backend `feat/release-impact-simple-first-invoice` (from `stage` f83e3e76), panel `feat/release-impact-simple-first-invoice`
(from `main` 6d67842). The owner approved the change by a click on 2026-12-20 ("ASLI invoice, 7 din mein" to his simple method);
deploying needs his separate click.

## Why

The Release Impact row `g1_7d` ("ASLI invoice, 7 din mein") counted only phones whose 7 days were over. On 2026-12-20 that left 55
of 618 new phones for 1.6.4. Set against 1.6.3, "2 of 53 against 4 of 21" read as 3.8 % against 19 %: a gap made of an early,
tiny sample, not of the app. Its name also blended two things: a share OR a payment is not "an invoice", it is "a share or a payment".

## What is decided

1. **The base is every new phone of the version**: its own first-7-days window, our own and testing phones out (as every other row),
   Android release builds. Phones whose window is still open are in.
2. **Four separate rows, each named for exactly what it counts. Never one blended "real invoice".**

   | Row on the panel | Counts | Event |
   |:--|:--|:--|
   | Invoice banayi | the phone saved an invoice | `invoice_created_success` |
   | Share kiya | a confirmed share | `invoice_shared_success` |
   | Payment darj ki | a payment recorded on an invoice (a receipt on no invoice is NOT one: `direct=true` / `invoice_count=0`, decision [0265](0265-receipts-items-and-remarks-are-read-on-release-impact.md)) | `payment_added` |
   | Share ya payment | either of the last two (the old G1, named for what it is) | the two above |

3. **Three windows from the phone's own first open**: 24 hours, 3 days, 7 days. Each cell is x of n, the share, and a Wilson 95 %
   interval. A phone counts once per row (its FIRST such event in its first 7 days), so the three windows can never disagree.
4. **"abhi tak"** is printed on every figure where some phones' window is still open. **"sirf poore 24 ghante / 3 din / 7 din wale"** is the
   secondary line: only phones whose whole window had passed, with its own (smaller) base, and **"bohot kam data"** when that base,
   or the main base, is under 100 phones (`CohortFunnel.MIN_PER_ARM`).
5. **Same-age comparison.** The current version is read now; the previous one is read at the age the current one has now
   (`own.from + (now - section.from)`), so a phone's window is open on one side exactly where it is open on the other. Under each row
   one line gives current minus previous in points with Newcombe's 95 % interval: `farq pakka` (the interval leaves 0), `farq abhi pakka
   nahi`, or `bohot kam data` (a side under 100). Older releases are listed beside them on their own first 7 days.
6. **The old rows stay, renamed.** `g1_24h` is "Share ya payment, 24 ghante mein", `g1_7d` is "Share ya payment, 7 din mein" with its
   note "sirf wo phone jin ke 7 din poore hue". Their arithmetic is untouched: status colours, the recommendation, the A/B pages and
   every other reader of G1 read exactly what they read before. `real_action_7d` is untouched too (it still counts a receipt on no
   invoice as real use, as 0265 decided).

## The number, its denominator, its guardrails (definition of done, AGENTS.md rule 10)

- **Number:** phones that did the step within the window, over all new phones of the version in its window.
- **Denominator:** all new phones of the version whose first open is in its own first-7-days window (cap: `OLD_WINDOW_DAYS` = 7),
  minus our own prefixes / accounts and `testing_devices`.
- **Declared expectation:** none. This is a reading change, not a feature. It judges no release and changes no colour, no
  recommendation and no switch.
- **Guardrails of the reading itself:** under 100 phones is never coloured and always says "bohot kam data"; "abhi tak" is printed whenever
  any window is open; a difference is called `farq pakka` only when its whole 95 % interval is on one side of 0.
- **Synthetic proof** (known answer, through the real road: track endpoint, stored rows, report endpoint, panel page). Harness round 15
  (`invotick-apis/ops/harness/release-impact/seed_and_check_r15.py`), 44 numbers asserted over HTTP, and the labels and numbers on the rendered page
  (`invotick-admin-panel/tools/release-impact-first-invoice-page-check.mjs`):
  100 new phones on 1.6.4 (10 aged 156 h, 40 aged 120 h, 30 aged 48 h, 20 aged 12 h), expected by hand:
  created 11 / 15 / 17 of 100, shared 5 / 5 / 5, payment 0 / 2 / 3, share-or-payment 5 / 7 / 8 (24 h / 3 d / 7 d);
  mature lines 10 of 80, 10 of 50, 0 of 0. Our own phone, an iPhone, a debug build and a receipt on no invoice are in none of them.

## Cost (reading rules, AGENTS.md 5a)

How many rows does this touch? The cohort read already probes each new phone about 16 times on `idx_ae_instance_ts_cover`; this adds 3
probes per phone (first created / shared / payment within 7 days), each stopping at its first hit in index order: for a page of about
1,000 new phones (the two versions of the section, plus six older columns that are final and kept), about 3,000 extra index walks of a
phone's own events, once per 20-minute cache, and an older release's outcome is read once then kept 32+ days.
One-time effect: the kept final outcomes move from key `all` to `all2` (they now hold the three first-event times), so the older
columns are probed once more after the deploy.

## Rejected

- **Keep the mature-only 7-day row as the headline.** That is the artifact above.
- **One blended "real invoice" row, or keeping the name "ASLI invoice" for share-or-payment.** The owner wants labels that say exactly
  what is counted.
- **Deriving "within 24 h / 3 d" from the existing `g1d1` / `g1d7` flags.** They only know "within 1 day" and "within 7 days" and mix the
  events; one first-event time per row is what makes every window agree.
- **Excluding open windows from the base and printing the gap.** That is today's mistake with a different label.

## Deploy order

Backend first (it adds `firstInvoice` to the answer; the old panel ignores it), then the panel (it renders with or without the field).
No Flyway migration, no Remote Config, no app change.
