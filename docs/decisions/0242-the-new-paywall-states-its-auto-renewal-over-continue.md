# 0242 — The new paywall (v2) states its auto-renewal over Continue

**Date:** 2026-12-02. **Owner's word:** "kero tayyar" (prepare it; no release).

## Context
Google Play's Subscriptions policy asks that price, billing frequency and auto-renewal terms are disclosed with no extra action
from the user. Checked 2026-12-01: paywall v2 shows the full yearly price, the "charged $X every year" line over Continue, one
screen, a dismiss button, true claims, 17/17 languages. One gap: "automatically renews … unless canceled at least 24 hours
before" and the cancel route sat only inside the collapsed "Details" (v1 shows them inline).

## Decision
- A new small line over Continue, for subscriptions only, at every font size: `renewalLine()` in `PaywallV2Text.kt`.
- Its sentence is `autoRenewSentence()` in `PaywallClaims.kt`, the same function the "Details" terms block now uses, so the two
  cannot disagree. No new string: the sentence already exists in all 17 languages.
- A one-time (Lifetime) plan shows nothing (nothing renews).
- Branch `feat/157-paywall-v2-renewal-line`, from `release/1.5.6` (live build 120). Tests: `PaywallV2TextTest` 13/13.

## Rejected
- A longer "cancel in Play Store" line: needs 16 new translations; the cancel route stays in "Details" and in the terms. Open
  question for the owner/design agent if Google asks for it in view too.
- Switching v2 on before this ships: v2 stays OFF in Remote Config (no change made).

## Still true
Needs a new release (1.5.7) to reach phones; Remote Config cannot change the wording. Release only on the owner's word.
Design agent to look at the three-line stack over Continue on a real phone at font scale 1.5.
