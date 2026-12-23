# 0276 — Panel reads have a time limit and at most four database connections

**Date:** 2026-12-23. **Owner:** clicked "Haan, server fix deploy karo".

**Why:** on 2026-12-22, 02:26-02:50 PKT, 521 of 1,218 requests answered 5xx. Our own agent's repeated
`event-detail` reads over 30 days had no time limit, kept running after the caller gave up and held all 20 connections.

**Done (backend `stage` 293d48e4, live 13:37 PKT):** 15 s statement limit on event-detail and the all-users list
(422 with a plain message); panel GETs use at most 4 of the 20 connections, one over waits 3 s then 503 "busy".

**Trade:** a very wide read may now say "choose a shorter range" instead of loading. No kill switch; undo is a revert.
**Open:** no Health Centre card for "busy" answers; CPU steal on the host is Hostinger's.
