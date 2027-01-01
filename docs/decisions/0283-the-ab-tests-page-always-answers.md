# 0283 — The A/B Tests page always answers: no range and no number of phones takes its numbers away

- **Date:** 2027-01-01
- **Status:** live (backend `1350d0f5`, `5a1cc5e1` on `stage`, 2027-01-01). A narrow fix; 0284 replaces what is under it.
- **Decision:** three repairs of the read of decision 0222, and nothing else:
  - the default range is rounded so that it can never be longer than the page's own 92-day limit;
  - the cap on phone rows is 120,000, and a range over it is narrowed to its newest days, said in `requestedFrom`, instead
    of being answered with a warning and no numbers;
  - a view that ends "now" is kept under the range that was chosen, not under a clock that moves every 20 minutes, so the
    last good answer is shown with its time while a new one is made.
- **Why:** on 2027-01-01 the page answered "at most 92 days" for most of every hour, and after that was mended "too many
  phones". The earliest test had become older than 92 days; and the cap of 30,000 counted one row per phone **and test**,
  so ten tests reached it with 14,108 phones.
- **Rejected:**
  - only raising the two limits: both are reached again as the tests get older;
  - waiting for 0284: the owner had no numbers that day.
- **Consequences:** the default view took 49 s to make on production (39,842 rows). It is made in the background and kept,
  but the work grows with every test and every day. That is what 0284 ends.
