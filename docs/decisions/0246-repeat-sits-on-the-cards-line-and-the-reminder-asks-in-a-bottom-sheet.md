# 0246 — Repeat sits on the card's line (R2) and the reminder question is a bottom sheet (A)

**Date:** 2026-12-04. **Owner's word:** "a = r2 kro and bottom sheet ko apply kero" (on
`mockups/invoice-list-repeat-and-reminder-2026-12-04.html`).
**Built on:** app branch `feat/ledger-payment-urdu` (worktree `kaam/worktrees/invoice-kmp-app-urdu`, after `4c7a04e49`).
**State:** built and tested on the Mac, **not pushed, not released, not installed on a phone, no Remote Config written.**
Amends the surfaces of decision 0227 (nudges B and C); who is asked and the test's arms (0228) are untouched.

## What changed

**Repeat (nudge B) = R2.** The newest saved invoice's card (`RepeatOffer.latest`, unchanged) loses its footer row and
hairline (52 dp). A small tonal pill, copy icon + "Repeat", sits at the end of the card's third line
("TL2612001 · Due in 7 days"); the start in Urdu. 36 dp seen, 44 dp to touch (the extra 4 dp above and below overlap the
card's padding instead of adding height). Beside the line only while both fit at full width and the font scale is
at most 1.25 (measured by the layout: `RepeatPlacement`); otherwise the pill takes its own line under it, at the same
end. The line's words are never shrunk or cut for it. Same press (`RepeatClicked`, entry `list_latest`), same
screen-reader words (`repeat_action_cd`), same `repeat_action` row; long-press selection and the top bar's Repeat are
untouched. The third line now spans the card's whole width (it used to stop at the delivery tag's column), so the pill
reaches the card's edge. The estimate list has neither Repeat nor the question and is unchanged.

**The reminder question (nudge C) = A, a bottom sheet.** The strip at the top of the invoice list is replaced by the
app's standard sheet (`InvotickBottomSheetWrapHeight`: 28 dp corners, Material handle, scrim), about 0.6 s after the
list is in front. First a picture of the reminder, then the question, then two single-tap answers: "Remind me" (filled)
and "No thanks". Swipe, scrim or back = leaving it unanswered (as before, never asked again). After "Remind me" the sheet
is already down when the phone asks for notifications; then a 2.6 s snackbar "Reminders are on." (or, if notifications
are refused, the existing "Reminders will show here…" line with Open Settings) instead of a strip that stayed until
closed. The in-app "TL… is still unpaid. [Send reminder]" line (`ReminderStrip.Unpaid`) is still a strip: it is a
separate mockup.

**The picture says what the notification says.** The mockup drew "TL2612001 is still unpaid." in a notification. The
real notification names no invoice, on purpose (anyone may see a lock screen; `TheUnpaidReminderNotificationNamesNothingTest`).
A picture that named the invoice would be a false claim about what the person will get, so the sheet shows the
notification's own words ("Unpaid invoice" / "An invoice is still unpaid. Send a reminder?") and "In 3 days" counted
from the schedule's real day (3 days after the share, or the due date when later). All sentences already existed in all
18 languages; no string was added. Switching to the invoice number is a one-line change if the owner prefers it.

**Trigger rules are the strip's, exactly.** `ReminderOptInPolicy` (supported, switched on, not held out, never asked,
an unpaid confirmed share waiting, no merge strip, not selecting, the process's one ask), asked once per phone. New:
the 0.6 s wait comes **before** anything is written; if selection starts, the merge strip appears or the list is left
during the wait, nothing is used up and it is asked on a later open.

## Rejected

- **R1** — icon-only Repeat on the amount line: smallest, but the word disappears and a new user reads the copy icon as "copy".
- **R3** — Repeat inside a ⋮ menu on every card: hides the nudge (a hidden nudge measures nothing) and adds a ⋮ to every card.
- **B** — a floating strip above the nav: covers the last card and Create Invoice; no room for the reason.
- **C** — a centred dialog: blocks the screen, and "Remind me" is followed by the phone's own dialog: two popups in a row
  (the owner closed unexplained popups on 2026-10-09).
- **D** — a one-line strip in the list: still pushes the list down (~60 pt), so the complaint is half solved.

## Events (AGENTS-EVENTS §1.39, §1.1)

- **No new event.** `reminder_opt_in` keeps its name and `entry=list_strip` (so one query spans strip and sheet) and gains
  **`surface=sheet`** on every row from this build; **absent = the strip** (builds before it). On `outcome=left` from a
  gesture it gains **`method`** = `swipe` | `scrim_or_back` (decision 0023's words); `left` with no `method` = the list
  stopped being seen with the sheet up.
- **`shown_ms`** on the sheet is the sheet's time on screen until the answer press (for `on`: until "Remind me", not
  until a confirmation strip was closed, which no longer exists). Compare `on` durations only within one `surface`.
- The sheet has no `analyticsSheetId`, so it sends no `screen_view` and no `_close` tap: the question's one row stays the
  question's one row. Its buttons go through the touch gate with no tap id, like the strip's (§1.39). `repeat_action` is
  unchanged. `tools/analytics/shared-id-check.sh`: no shared ids.

## The A/B test (`nudges_holdout_percent`, live since 2026-12-01)

Only the **on** arm ever sees Repeat or the question, so only the on arm's surface changes; the off arm sees nothing, as
before. Assignment code is untouched. Read the result **on vs off within each build**, never pooled across builds: on
builds with the strip the on arm saw the strip, on this build it sees the sheet and the pill. One number across builds
would mix two treatments. The alternative (hold this change until the test ends, ~9 weeks per 0228) was not chosen.

## Proof (Mac, 2026-12-04)

See the report of this change: unit tests, compile (Android, iOS simulator), i18n guards, screen-map shots at 844 and
740 dp, font 1.0 and 1.5, light and dark, English and Urdu (`mockups/shots-invoice-list-r2/`). Not yet seen on a phone.
