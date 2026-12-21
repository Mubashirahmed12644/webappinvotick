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
