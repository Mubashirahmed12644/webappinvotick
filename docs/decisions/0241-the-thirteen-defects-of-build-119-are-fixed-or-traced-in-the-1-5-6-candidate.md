# 0241 — The thirteen sync defects of build 119: the known ones are fixed, the untraced ones carry their own evidence

**Status:** the owner's order, 2026-11-19 (*"jin ka cause maloom hai unka fix likho; jo abhi untraced hain unka tracing code likho; sab 1.5.6
candidate mein"*). **Built in the 1.5.6 candidate, tested with Gradle, not pushed, not released, not deployed.** No version bump
(versionCode 119 / name `1.5.5` stay). No Room schema change, no new event, no migration, no Remote Config key.
- App: `release-candidate/1.5.6` (worktree `kaam/worktrees/invoice-kmp-app-156-candidate`), commits listed in section 6.

**Applies** the sync owner's second mandate (2026-10-13): `sync_failed` is a real, fixable failure, and a failure without a named
cause is a gap to close. **Extends** 0050 (the evidence net: its table of columns per stage). **Related:** 0029 (a reported failure
is an attempt the server refused), 0080 (a record the database refuses is refused alone), 0161 (the held ask), AGENTS-EVENTS 1.1,
1.7, 1.18, 1.19.

## 1. What the panel's Device sync card showed

Build 119 (1.5.5), 7 days to 2026-11-19, `GET /v1/webpanel/sync-health/signatures` (read-only).

| # | Signature | Seen | Verdict | This decision |
|--:|:--|--:|:--|:--|
| 1 | taxes `updatedAt` MISSING_REQUIRED_FIELD | 42 | cause known | fixed (`42f3bae43`, before this) |
| 2 | terms `updatedAt` MISSING_REQUIRED_FIELD | 14 | cause known, same class | **fixed for every entity** |
| 3 | businesses.name / clients.name CREATE, MySQL 1406 | 39 / 12 | cause known | **entry limit** at the column |
| 4 | invoiceItems.subtotal CREATE, MySQL 1264 | 19 | cause known | verified covered (nothing to add) |
| a | MISSING_ON_SERVER inventoryItems "device holds 357, server holds 300" | 51 | untraced | tracing |
| b | OWNERSHIP_VIOLATION invoices CREATE, "signature reference ... does not belong" | 43 | untraced | tracing |
| c | INVALID_REFERENCE invoices.clientId, "Client ... not found" | 31 | untraced | tracing |
| d | HTTP_401 "Invalid token: bad signature", pull | 22 | untraced | tracing |
| e | templates SQLite "FOREIGN KEY constraint failed" (787) | 6 | untraced | tracing |
| f | STALE_CONFLICT inventoryItems | 2 | untraced | tracing |
| g | queue_stuck_backlog, UNKNOWN | 10 | consequence of the others | names its entities |
| h | ConnectionShutdownException "batch: unknown error" | 1 | not a failure (0029) | no longer reported |

## 2. The known causes

### 2 (and 1). A record with no time is never sent without one

The server dates an update by `updatedAt`, falls back to `createdAt`, and refuses a record with neither
(`MissingOperationTimestampException`, contract P5/P6). A row an older build saved holds neither `dateCreated` nor `dateUpdated`, and a
mapper that sent them as they were sent a record the server could not weigh. The tax fix (`42f3bae43`) closed one entity. Terms had
exactly the tax's mapper, and so did ten more. **Every push mapper whose row can hold no `dateCreated` now falls back to its own
`lastModifiedAt`**: `createdAt = dateCreated ?: lastModifiedAt`, `updatedAt = dateUpdated ?: dateCreated ?: lastModifiedAt` (the
mapping the header, stamp, background, signature, template and tax rows already used).

Changed: business, client, category, unit type, payment method, merchant, product, invoice line, invoice payment, estimate line,
terms (updatedAt and createdAt), stamp and signature and template (createdAt). Left alone, because they cannot send a null: invoice,
estimate, expense, payment, header and background (`dateCreated` is not nullable, and the server's fall-back to it is the rule).

A UPDATE that **gave up** on this exact refusal is put back in line **once**, for every entity (`reviveRefusedForNoTime`, was
`reviveTaxRefusedForNoTime`): `lastError LIKE 'Missing update timestamp for % record%'`, an UPDATE (the server dates a CREATE by
`createdAt`, which every build sends), FAILED, at or below the revival ceiling, lifted above it so it is never taken twice. A refusal for
any other reason is not touched.

Rejected: stamping the missing times into each of the 13 tables on the push, as the tax handler does (a DAO statement and a handler
change per entity: the mapper fallback gives the server the same time, the row on the phone keeps its NULLs, and nothing reads a NULL
`dateUpdated` as newer than anything); a backend change (the server's rule is right: it must not guess a time).

### 3. A name stops at the column

`businesses.name` and `clients.name` are `varchar(1000)` (read on the live database, 2026-11-19; clients was widened from 255 by
`V20260914_03`). MySQL 1406 on `name` therefore means a name of more than 1,000 characters, typed or pasted whole. The record stayed on
the phone, never reached the server, and every push after it carried it again.

`NameLimit` (core/ui) is the one place: `BUSINESS_NAME = 1000`, `CLIENT_NAME = 1000`, a counter that appears from 800 characters
(`801/1000`), and `cap` (= `capTextLength`: up to the limit everything is kept; a name already longer can shrink and never grow;
a paste stops at the limit and never splits an emoji). The same shape as an item's name (0080's amendment), which is the
precedent. Wired into every field that takes either name: the business form, the business sheet, the first-invoice tabs
(business and client), the onboarding's business and client pages, the client sheet; and capped again in the five view models that
receive a name (voice input, a picked contact and a restored draft bypass the field). `EveryNameFieldHoldsItsColumnLimitTest` reads the
source and fails on a screen or view model that does not use it, on a new file that sends a name and is not listed, and on a second
spelling of the number. No sentence is shown, so no string and no translation: the counter says why a field stopped taking letters,
as the item's name does. **Never cuts a stored name** (the owner's rule).

The 255-character columns (`short_name`, address lines, city, `business_number`, phone, e-mail, website, `company_name`...) can fail the
same way and have not: each is an entry cap to add to `NameLimit` when a row of the panel names one. Not done here: nothing in 7 days
named them (the server names the column of every refusal, 0080).

Rejected: 255 for these names as for an item's (the owner said "matching the column"); clamping on save (silent loss); a server-side
truncation (silent loss, and the record would no longer be the user's); a sentence under the field (a new string in 17 languages for a
state a counter already shows).

### 4. An item's subtotal cannot exceed its column: verified, nothing added

`invoice_items.subtotal` is `decimal(21,4)`. The money cap (`MoneyLimit`, `521735644`: an amount at most 999,999,999,999, a quantity at
most 999,999,999, and quantity x price at four decimals at most 999,999,999,999) is at every place a line's numbers are typed
(the item sheet, the edit-line sheet, the first-invoice tab, onboarding), and **the four documents' Save** refuses any document whose
line is above it (`MoneyLimit.document`, in `InvoiceDocumentUiState` and `EstimateDocumentUiState`), which is where every path ends:
a copied invoice (Repeat) and a converted estimate both open the create screen. There is no stepper on a quantity. The tax and
discount columns are bounded by the subtotal (a rate is refused above 100 %, `TaxListViewModel`). Nothing is left uncovered by a path.
`EveryMoneyInputGoesThroughTheLimitTest` holds it.

What the cap cannot do: a line saved **before** it (the 19 refusals) is left exactly as it is, and stays on the phone (section 7).

## 3. The untraced defects: what the next occurrence will carry

All of it is **parameters on the existing `sync_failed` event** (AGENTS-EVENTS 1.1), added to the stage that can see the fact
(2.8), in `SyncFailureEvidence.STAGE_PARAMS` and its test. Absent means unknown (1.7); a value outside its closed list is dropped;
ids are join keys, never breakdowns (1.18); **never a name, an amount, a note, an e-mail or a token**.

| Parameter | Values | On |
|:--|:--|:--|
| `account_kind` | `guest` \| `account` | every whole call (`push_failed`, `pull_failed`, `push_unreachable`, `pull_unreachable`, `reconcile_failed`) and every refusal row |
| `token_age_days` | whole days since the pass was issued, from the token's own `iat` | the whole-call rows |
| `local_count`, `server_count` | the two sides of a drift, for one entity | `reconcile_drift` (a stage with no row keeps what it knows) |
| `age_bucket` | `lt_1h` `lt_1d` `lt_7d` `lt_30d` `gte_30d`: the record's age; on the ask, the oldest record the server did not hold | the refusal rows, `queue_asked_server`, `queue_stuck_backlog` |
| `outbox` | `none` `pending` `failed` `terminal` `completed`, or `mixed` for several records | `queue_asked_server` |
| `ref_entity`, `ref_id` | the server group and the id of the record the refusal points at (`ref_id` is a join key) | the refusal rows, `pull_apply` |
| `ref_state` | `missing_here` `deleted_here` `other_owner` `unsent` `synced` | the refusal rows, `pull_apply` |
| `ref_outbox`, `ref_age_bucket` | the referenced record's newest queue state, and its age | the refusal rows |
| `age_gap_bucket` | `lt_1m` `lt_1h` `lt_1d` `lt_7d` `gte_7d`: how far apart the two copies were | `push_stale_divergence` |
| `pulled_since` | `true`/`false`: this phone had (not) pulled since the edit was queued | the refusal rows |
| `id_class` | `seeded` \| `user` | `pull_apply` |

The refusal rows are `push_non_retryable`, `queue_repeated_failure`, `queue_quarantine`, `queue_refused_repeatedly`,
`push_stale_divergence`. 14 new keys in all, each only on the rows that can see it. The read is `SyncCauseFacts` over a read-only DAO
(`SyncCauseDao`: no table, no schema change, nothing written, no queue row touched).

- **a. MISSING_ON_SERVER.** `reconcile_drift` says "357 here, 300 there" (`local_count`/`server_count`, one entity). The ask about a
  drift that stood (0161) says, of the records the server did not hold, **how old the oldest is and where they stood in the queue**,
  read **before** the record is offered again (offering writes a queue row of its own). `outbox=completed` on an old record is the
  signature of "sent, answered stored, and the server does not hold it": a server-side loss or another account; `none` with
  `age_bucket=lt_1h` is a record that never entered the queue.
- **b. OWNERSHIP_VIOLATION on a reference.** `ref_entity=signatures`, `ref_id`, and what this phone holds of it: `other_owner` (the
  signature still sits under the guest the work was made as: a migration that missed it), `synced` (here and the account's own, so the
  server holds it under someone else), `unsent`, `missing_here`. With `account_kind`.
- **c. INVALID_REFERENCE.** `ref_entity=clients`, `ref_id` (the answer's own `referencedId`), `ref_state` and `ref_outbox`: a client
  that was never pushed (`unsent` + `none`/`pending`), whose own CREATE gave up (`failed`/`terminal`), deleted here, owned by another
  account here, or never here.
- **d. HTTP_401 "bad signature".** `account_kind` and `token_age_days`. A pass minted before the server moved (2026-10-06) reads as 44 or
  more days on 2026-11-19. Every build talks to the same host (`NetworkConfig.BASE_URL`), so there is no debug-host class to add; the
  gateway already stamps `build_type`.
- **e. SQLite FOREIGN KEY on a pulled template.** `ref_entity` (`headers`, `backgrounds` or `businesses`) of the first parent this
  phone does not hold, `ref_state=missing_here`, and `id_class` (a template the app seeds, whose id starts `00000000-0000-0000-`, or one a
  person made). Only when the failure is a FOREIGN KEY. Other pulled entities with a FOREIGN KEY are not traced: none appeared.
- **f. STALE_CONFLICT.** `age_gap_bucket` (the server's `serverRecord.updatedAt` against the time the operation was queued) and
  `pulled_since`. Not added: "which side wrote last". The server's `lastModifyBy` is not a documented device id, and the push handler
  holds no device id.
- **g. queue_stuck_backlog.** The sentence now ends with the piles by entity (`: invoiceItems 3, clients 1`, the biggest first), and the row
  carries the **oldest stuck record**: `entity`, `op`, `record_id` (a join key to the root-cause row), `age_bucket`, and `error_type` (the
  server's last word to it, from its journey). The newer ones usually wait on it.
- **h. ConnectionShutdownException.** `ConnectionShutdownException` (OkHttp's HTTP/2 shutdown under a call, no message) joined the network
  classes of `NotASyncFailure.kt`: the attempt still fails and is retried, the report goes (0029). The server card's own list
  (`SyncFailureCheck.TRANSPORT_EXCEPTIONS`) must get the same class: **not changed here (backend repo)**.

Rejected: a new event for each (1.1); a structured blob in one parameter (it cannot be grouped, 1.22); the record's name or its
amount in any form (rule 2); a hash of the token (a token's `iat` answers the question and a hash answers nothing); a
`server_writer` parameter (no honest source); counting the missing ids on the phone before the ask (the phone does not know which rows
are missing until the server says: the ask is where it learns).

## 4. The panel

Event detail on the panel reads a limited number of keys, the commonest shape first (AGENTS-EVENTS 1.22), so these rare keys are the first
cut. **A person reads them today through Copy/Download on Live Events, or through the analytics rows.** To read them on the Sync Health page
the backend's `DeviceSyncFailureIngest` must store them (it keeps the columns of 0050) and the page must show them: **not built here**.

## 5. Safety

Additive evidence only. Behaviour changes: (i) a legacy row is now sent with a time (and an UPDATE that gave up on that refusal is sent
once more); (ii) a new name stops at 1,000 characters; (iii) one more exception class is not reported. No kill switch is added for (ii):
the cap only stops a name the server would refuse. Every read for the evidence is wrapped so a failure leaves a parameter absent and never
touches the report or the push.

## 6. Commits (release-candidate/1.5.6, not pushed)

- `42f991634` the missing-time fix, for every entity (and its one-time revival)
- `d750df1e2` the name limit
- `06812cc0e` the connection-shutdown class
- `af4e88aa3` the tracing

Before them, in the same candidate: `42f3bae43` (the tax), `521735644` (the money cap). Tests with Gradle, 2026-11-19: data 876,
core:ui 118, feature:company 34, feature:document:invoice 402, composeApp 451, all green; the 14 mapper files reverted fail 3 of the 5
tests of the missing-time fix.

## 7. What needs the owner

1. **Rows already stuck, for good.** A phone that holds a name longer than 1,000 characters keeps the record on the phone: it is never cut.
   Repair is a **person's edit** (the field opens, takes shortening, and the next push sends it), or, where it is one of our own test
   phones, deleting it. A server-side widening of the column (`MODIFY COLUMN name VARCHAR(4000)`) is a reversible, additive Flyway
   migration that would let those 51 records arrive; **not done, the owner's call** (a 4,000-character business name on an invoice is
   not a real name). The same for the 19 over-limit invoice lines: the server column is `decimal(21,4)`, so a repair is the person's edit.
2. **The server card's list** gets `ConnectionShutdownException` (backend).
3. **The panel** shows the new keys when the backend ingest stores them (section 4).
4. **Read after the release** (rule 2 of the sync mandate): `age_bucket`/`outbox` of `queue_asked_server`, `ref_state` of the refusal rows
   and `token_age_days` of the 401s, 14 days after 1.5.6 reaches 99 %. A tracing change is not "fixed" until the second reading
   names the cause and a fix follows.
