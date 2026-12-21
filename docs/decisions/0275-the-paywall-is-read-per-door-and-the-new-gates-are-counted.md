# 0275 — The paywall is read per DOOR, and the new gates are counted (no bar yet)

**Status:** built 2026-12-21 on branches only, not pushed, not deployed.
Backend `feat/paywall-doors-measurement` (from `stage` f83e3e76, commit 98d9b320), panel `feat/paywall-doors-measurement`
(from `main` 6d67842, commit 81828c2). Deploy order: backend first, then the panel. Each needs the owner's separate click.

## Why

Before this there was no list of paywall doors anywhere in the backend or the panel: the paywall opened from five places, and
the new work adds more (premium stamp, template wall on Save, the 4th-invoice ad-or-Premium card, the second business, translation).
Without a per-door read the owner cannot tell which door sells and which only annoys. The `entry` parameter on the `premium_scr`
screen_view (decision 0155) already names the door; nothing read it per door.

## What is decided

1. **One new section on Release Impact: "Paywall: darwaze aur naye gates"**, read from `GET /v1/webpanel/release-impact/paywall-doors`
   (admin only, 20-minute cache, 503 with a reason instead of a slow page, lazy on the page).
2. **One row per door**, in this order: save_ad_dialog, share_ad_dialog, invoice_list, drawer, preview_footer, estimate_save_ad_dialog,
   sync_sheet, share_as_pdf, stamp_design, template_wall, adblock_gate, second_business, translate; then `none` (a view with no `entry`) and
   `other` (a code the panel does not know, printed with its code, with a flag). Columns: phones that saw the paywall, pressed Continue, bought
   (a store `success` in the same window), net USD per viewer. Each number carries its denominator.
3. **One block per gate** (adblock_gate, second_business_gate, translate_gate, stamp wall), from the gate's own events with their `outcome`:
   shown, ad offered / ad unlocked, Premium pressed, bought within 24 h, walked away. Plus the strip: phones that saved with a look,
   with a Premium look, the wall's viewers and buyers, the top looks.
4. **Counting only. No colour, no verdict, no recommendation.** The owner has not set a bar for any door or gate; a line says so
   ("hadd tay nahi"). Below 30 phones a gate prints "data kam" and no rate (`MIN_SHOWN` = 30).
5. **"Not shipped / waiting for the key"** is its own state, never a zero: while the app build that sends a gate's events is not live,
   the gate says "Chabi ka intezar" and draws no table.
6. **Left out on purpose, said on the page:** ad money lost per gate, the G1 share of the people who hit a gate, invoice-saved completion,
   and errors. Each is the next layer once the owner sets a bar; the page says so instead of staying silent.

## The number, its denominator, its guardrails (definition of done, AGENTS.md rule 10)

- **Number:** per door, phones that bought (store `success`, joined to a real charge) over phones that saw the paywall via that door; per gate,
  phones that did the step over phones shown the card.
- **Denominator:** distinct phones (`app_instance_id`) in the window, Android release builds, our own phones and testing devices out; the gate's
  "shown" is the denominator for that gate's rows, the door's "viewers" for that door's rows.
- **Declared expectation:** none. No door and no gate has a bar yet. The section judges nothing until the owner writes one here.
- **Guardrails of the reading itself:** under 30 phones never a rate; "waiting for the key" never a zero; an unknown `entry` code is printed, not
  dropped; a window longer than 31 days, a read over its row cap, or a read over 15 s is refused with a word, not shown half.
- **Synthetic proof** (known answer, real road: track endpoint -> stored rows -> endpoint -> real Chrome on the panel), throwaway database, 132 invented
  phones. By hand: drawer 20 viewers / 10 Continue / 2 buyers / $5.00; adblock door 10 / 6 / 3 / $6.00; adblock gate 40 shown, 14 of 30 unlocked by ad,
  10 pressed Premium, 3 bought, 8 walked; second business 12 shown = data kam; translate = waiting for the key; stamp wall 31 shown, 8 pressed, 2 bought,
  23 walked; strip 15 phones saved with a look, 6 with a Premium look, wall 5 viewers / 1 buyer. An iPhone, a debug build and a build refused at
  ingestion (versionCode 90) are in none of them. Result: 17 numbers over HTTP and 56 checks on the rendered page, all green.

## Rejected

- Colouring a door "good" or "bad" with a bar of our own: the owner sets bars, not us.
- A new event for the door: `entry` and the gate `outcome` already exist; parameters on existing events only (AGENTS-EVENTS §1.1).
- A new page: a section on Release Impact (AGENTS.md: sections, not pages).

## Not done / open

- Health Centre silence check for "a gate that should send but sends nothing" is NOT built: the section's own "waiting for the key" state is the only silence
  signal today. It is the next piece, a `HealthCheck` component, once the builds with the gates are live.
- Never run against production data (no production admin token works here, 0141); numbers are from the invented dataset only.

## Addendum 2026-12-21 - offline: how many pass the 4th-invoice gate (or create invoices) while offline?

**Why.** The owner created six invoices with mobile data off and nothing stopped him. That is the gate's written exception
(`FourthInvoiceGateRules`: an offline phone cannot buy Premium or load an ad, so it is let through and the gate writes `skipped_offline`).
His question: "put a count on offline so that in the next update we can decide the offline policy." And, at once: "we have no data yet on how
many users create invoices while offline."

**Fact that shapes it.** The 4th-invoice gate is **not in a released build** (1.6.5 has no `fourthgate` code; it lives on
`feat/adblock-fourth-invoice-gate` and test bundles). `adblock_gate` / `skipped_offline` rows do **not exist in production** and will exist only
after a release that carries the gate. So the page has two blocks, and says which is which:

1. **Baseline, existing builds** (answers the question now). From `invoice_created_success` (the activation event, one row per invoice created) and
   the `net_online` the gateway stamps on every event (`SessionNetwork`, since 2026-07-31). One summed row per phone, in SQL.
2. **The gate's own offline exception** (fills after the release): per-reason split of the gate's skips, phones and invoices past the allowance
   that passed offline, who came back online and met the card.

**Baseline - the number, the denominators, the floor.**
- Event/fields: `invoice_created_success` + `net_online` (`true` | `false` | absent); builds with versionCode **>= 94** (1.4.2: above the
  ingestion floor of 90 and the first build with session ids); Android, release builds, our own phones set aside and counted beside.
- Phones = distinct `app_instance_id` with at least one such event in the range (denominator of "phones with an offline invoice").
- Offline share = offline rows / (offline + online rows). Rows with no `net_online` are `unstamped`, shown beside, **never read as online**.
- Distribution = phones with at least one offline invoice, by how many offline invoices (1, 2-3, 4-9, 10+); 4 or more offline of those phones;
  also made some online (flaky) versus no online row at all (only offline); the largest on one phone.
- **Trust limit (0129 section 4, 0214):** `net_online` is a HELD value, so a phone can be a little wrong either way; "offline" here is "the system
  reports no validated connection", which is **not** the gate's own check (`NetworkMonitor.isCurrentlyConnected`). The page says "andaza, sahi ginti
  nahi". The 1.4.8-1.5.2 noise is about `sync_failed` rows (which carried their own flag); the stamp on ordinary events is the held value of every build.
  A save happens in the foreground, where the value is least stale, which makes it better, not proven.

**Gate offline block - reads.** `skipped` (phones) stays as it was; beside it `skippedByReason` (offline / online_unknown / premium_unverified /
count_unknown), each as phones and events; for the 4th-invoice gate `offline`: phones and events, offline share of the gate's decisions
(offline skips / (cards shown + every skip)), invoices past the allowance per phone (distinct `invoices_made` among the phone's offline skips,
buckets 1 / 2-3 / 4-9 / 10+ / unknown, the maximum), phones that later met the card online, of those pressed Premium or unlocked with an ad, and
never came back within the range. State `waiting_for_key` (no `adblock_gate` row at all = the gate is not in a released build) says so plainly and
points to the baseline. `invoices_made` and `free_invoices` are existing parameters of `adblock_gate` (no new event).

**Declared expectation: none, no threshold.** The section shows the numbers and writes "owner decides". Do not turn any of these numbers into a
verdict without the owner's bar written here.

**The owner's three offline options, written down, NOT decided:** (1) no limit (today); (2) a limit of N extra offline invoices, then "go online
once"; (3) a full block (an offline phone cannot buy Premium or load an ad, so it could not make the invoice at all).

**Synthetic proof (known answer; real road: track -> stored rows -> reads -> report; throwaway DB).**

| Cohort | Invented | Answer by hand |
|---|---|---|
| Gate: A, B, C, D1-D5 | A: offline made 3, later card, pressed Premium. B: offline made 3 and 4, later card, ad unlock. C: offline made 3..9 and a retry of 9. D: offline, no `invoices_made` | offline 8 phones / 16 events; share 16 of 23; buckets 1:1, 2-3:1, 4-9:1, unknown:5; largest 7; came back 2 of 8, pressed 1, ad 1, never 6 of 8 |
| Gate: E, F, G | online_unknown (2 phones, 3 rows), premium_unverified (1), count_unknown (1) | `skipped` stays 12 phones; split 8/16, 2/3, 1/1, 1/1 |
| Baseline | P1-P10 online 2 each; Q1-Q6 offline 1,2,3,4,6,12 with online 2,0,1,0,3,0; U1 two unstamped | 17 phones, 56 rows (28 offline, 26 online, 2 unstamped); 6 phones with offline (35.29 %); offline share 28 of 54 (51.85 %); buckets 1:1, 2-3:2, 4-9:2, 10+:1; 4+ offline 3 of 6; mixed 3, only offline 3; largest 12 |
| Set aside | a phone on build 92 (below the floor), an iPhone, a debug build, our own phone | in none of them |

**Not done.** Never run on production data (the admin token expired 2026-09-20; no production read). The baseline has therefore never been seen
with real numbers: its first real reading is the owner's to look at. The gate block is empty by design until a release carries the gate.

