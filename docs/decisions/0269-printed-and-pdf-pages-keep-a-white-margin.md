# 0269 — Invoice and estimate PDFs and prints keep a white page margin

**Status:** built 2026-12-11 for Android 1.6.2 (126) and the web print. **No switch** (it is how the page is drawn).

## What the owner asked (2026-12-11, voice)

The header of a template with a header picture ran to the edge of the paper in print and in the PDF. Leave a white margin.

## The rules as built

- One number: the sheet is drawn at **92.4 %**, centred on the page (`PrintPageMargin` in the app). On A4 that is about
  8 mm at each side and 11 mm at the top and bottom.
- The whole sheet shrinks together, so nothing moves against anything else and nothing is cut.
- Android and iOS app: invoice and estimate Download, Print and Share as PDF; the received invoice's PDF too.
- Web: its own print rule (web commits 6e13b8b, f0f7d57).
- The picture share and the on-screen preview are unchanged.

## Rejected

- **A margin only around the header picture.** The totals and footer would no longer line up with it.
- **A margin only on Print, not on the PDF.** Download, Print and Share would then give three different pages.
  (The design comparison had suggested a full-bleed shared PDF; the task asked for the margin on the PDF too.)

## Also in 1.6.2: long Terms are never cut

A Terms or payment text too tall for a page now goes whole onto its own full-width pages (app 1e2901157, web c2e13e5).
Before, its start ran off the top of the page. The picture share and the estimate now draw the template's footer rows
(Terms) at all, and the create and edit preview follows the Show Terms switch.

## Measurement

None: a correction of how a page is drawn, nothing pressed.
