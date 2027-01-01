# 0286 — Invoice and estimate numbers start again at 001 each month

Date: 2027-01-01. Owner's decision, after a client asked why January 2027 opened at 045.

**Decided.** The automatic number stays `<initials><YY><MM><seq>`. The sequence is the highest of **this month**
plus one, so each month starts at 001. Numbers already issued are never rewritten. Numbers stay unique because
the month is part of the number. Estimates (`E-…`) follow the same rule.

**Unchanged.** Payment receipts (`PR-26-0001`), vouchers (`PV-26-001`) and expenses (`EXP-0001`).

**Asked, not built.** A "Number reset" setting (every month / every year / never). It needs a mockup first, and it
has to be stored with the business so the web and the other phones follow it.

**Order of release.** Web and app share one series. Until a phone has the update it still counts on from its highest
number of any month; nothing is duplicated, the series only looks uneven until the app release.
