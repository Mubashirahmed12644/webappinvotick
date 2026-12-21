# 0257 — The Save dialog becomes a premium-first bottom sheet for everyone, with a hold-back switch (Option A)

**Date:** 2026-12-04. **Owner's decision (2026-12-04):** "apply Option A" — and apply it to everyone, but keep a way to hold some
phones back. Mockup (published): https://claude.ai/artifact/6eWUWnWAfWvrfLPxdrvaH7.
**Built on:** app branch `feat/premium-save-sheet` (from `release-candidate/1.5.7`), worktree
`kaam/worktrees/invoice-kmp-app-premium-sheet`. **State:** built and unit-tested on the Mac. Not pushed, not released, no Remote
Config written, nothing seen on a phone. Android and iOS share the code (common); iOS compiles, was not looked at.
**Related:** 0233 (the dialog's `position`, the first-invoice gate), 0155 (the paywall's `entry`), 0236 (one bucket helper),
0199 (one press, one event), 0242 (the paywall's renewal line), billing agent rules 2, 7.

## 1. What changed

The small ad-or-premium card (`AdOrPremiumDialog`) is, for the phones dealt `premium_sheet`, a bottom sheet:

- Before Save (create/edit screen, every invoice after a user's first; and the estimate's gate): title `Premium`; `No Ads`,
  `No Invotick footer`, `Your Footer` (only while `own_footer_enabled` is on, and not above 1.25x text, the paywall's own rule);
  the only filled button `Go Premium` with the **store's** price and period under it (`formattedPrice` + `billingPeriod` of the
  yearly product, nothing typed); `Cancel anytime` (subscriptions only); a divider `or`; the outlined `Watch an ad to save`, as wide
  as the premium button and one tap away.
- On the dashboard after a first invoice that already saved: `✓ Saved` on top (nothing is blocked), the ad button keeps today's
  words `Watch a Short Ad`. The saved-invoice share gate has no `Saved` line and keeps `Watch a Short Ad` too (its ad saves nothing).
- Kept as today: the ✕ is 48 dp and always there (off only while an ad loads); ✕, swipe, a tap outside and back close it through
  the same callback, so the draft is kept by the same code (`keepWorkAfterGateDismiss`); Go Premium opens the same paywall
  (`entry=save_ad_dialog`, `estimate_save_ad_dialog`, `share_ad_dialog`) with its renewal line and terms, no purchase from the
  sheet; the ad button runs the same interstitial call and the save proceeds as today; premium users never see it.
- States: price loading (skeleton); billing unavailable or offline (price and benefits hidden, `Go Premium` stays, outlined, and
  the ad becomes the filled button; offline adds an `Offline` sign); pending purchase (`Payment pending`, premium disabled, read
  from `BillingRepository.purchaseState`, which is cheap); ad loading (spinner, premium and ✕ disabled, as the card).
- **Not wired:** "No ad right now". The ad call's hide callback does not say whether an ad was shown or failed, and the callers close
  the dialog on either, so the state cannot show up. The sheet draws it (`adFailed`), a caller that can tell sets it. The save still
  goes ahead after a failed ad, exactly as before.
- Never written: Save N%, per-month equivalents, refund claims, social proof, ratings, "secure", "instant", countdowns, invented
  discounts, Cloud Sync, Reminders, Payment Forms.

## 2. The switch and the measurement

- **Remote Config `save_dialog_premium_percent`** (text): the share of phones that get the sheet. Code default **100** (blank, absent,
  unreadable = everybody). `90` keeps one phone in ten on today's card (the held-back group). `0` is the kill switch: today's
  card for all. Bucket = `ExperimentBucket.of("save_dialog_premium_v1", device id)` (0236); a phone with no usable id gets the
  sheet only at 100.
- **No stored arm** (deliberately unlike the other tests). A stored arm would be written at 100 for every phone, so a later 90 could
  hold nobody back and a later 0 could not reach the phones already dealt. The variant is worked out from the device id and the
  share every time: stable between opens, moves only when the share moves, and raising the share never takes the sheet from a phone
  that had it. Held-back phones are the top buckets (>= share).
- **`dialog_variant`** = `premium_sheet` | `classic`, one parameter on the dialog's four existing events (`ad_dialog_shown`,
  `watch_ad_click`, `ad_dailog_premium_click`, `ad_dialog_dismissed`, including the dismissal the create/edit view models send with
  `outcome`). Absent = unknown (rows before this build; never read as `classic`). No new event. The dismissal method codes are the
  card's (`close_button`, `back_or_outside`: a swipe, the scrim and back all arrive as the latter), so the two variants' closes compare.

### Measured alongside (never one side alone)

Premium taps per 1,000 dialog views; paywall Continue (`premium_scr`, `entry=save_ad_dialog`); `premium_purchase_result`; purchases per
1,000 dialog views and per 1,000 new phones (read at 90 days: buyers are < 10 per group, so the verdict is on taps and Continue);
`ad_shown` and `ad_impression_value` per phone (type interstitial, save), and the watch-ad share; closes without a choice (today
**66 %** before Save, **87 %** on the dashboard); invoice-created rate; draft-kept rate; time to save (`ad_dialog_shown` to save);
refunds and cancellations; 7-day return; crashes and `sync_failed`.

### Guardrails (they name the switch, they never decide automatically)

Invoice-created rate -2 points, day-7 return -2 points, errors +50 %: red, and the panel names `save_dialog_premium_percent` as the
switch. The owner decides. Ad revenue falling is a trade shown beside premium, never a finding (AGENTS.md section 1). The panel section
and KPI choice belong to the release-impact agent (`FEATURE-REGISTRY`, rule 10: synthetic data through the real road before it is "done").

## 3. Rejected

- **Option B** (today's small card, premium on top): least change, but 2 benefits, little premium look, and a small effect that would be
  hard to read.
- **Option C** (plan choice and purchase inside the sheet): one tap fewer, but drops Lifetime, "Already have Premium?", restore and the
  terms or rebuilds them, needs the renewal line (0242) inside a long sheet, the ad button can fall below the fold at 1.5x, and it
  can read as pressing a purchase (G3). Revisit only if A works.
- A stored per-phone arm (above), and a code default of 0 (the mockup's first proposal): the owner chose "everyone".

## 4. Open

Real Play prices and period strings (Rs, ₹, ৳, AED, Rp) were not seen: the debug build has no Play products (billing rule 7); the
price the sheet prints is whatever Play sends. iPhone not looked at. 15 languages of 7 new strings are machine-made (DE and UR from
the mockup): a native read is owed. "Should premium stay open while an ad loads" and "what an ad on the dashboard means" remain the
owner's questions from the mockup.
