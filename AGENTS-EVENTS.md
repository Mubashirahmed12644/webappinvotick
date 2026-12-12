# Event management — the constitution for analytics

> Read this **before touching any event, in any repo**. `AGENTS.md` is the project constitution;
> this is the same thing for the event system, which spans three repos and breaks in ways that look
> like data rather than defects.
>
> Every rule here was paid for. Where a rule has a date and a number attached, that is the incident
> that produced it — those lines are not illustrations, they are the reason the rule is not a
> preference. **Add to this file the moment a new rule is decided; do not let it live only in a
> conversation.**

## `ms_since_start` measures time since launch — from 2026-09-06, and not before

The parameter is stamped on every event by `SessionJourney.stamps()`. Until 2026-09-06 it counted
from `startedAtMillis`, set when that object is **first touched** — and the first thing that touches
it is `app_cold_start` itself. It was measuring its own distance from itself. Across 1,826 launches
in seven days the median was **4 ms**, which reads as "the app starts instantly" and is a fact about
nothing.

It now counts from `AppStartClock`, marked on the first line of `Application.onCreate` — before Koin,
billing, the ad SDKs and the Room build. That makes it the real time since launch on **every** event
that carries it, which is what makes "how long had they been waiting when they left" answerable from
any event rather than only from the few with a bespoke timing.

**The name did not change and the meaning did.** Rows written before 2026-09-06 carry the old,
meaningless value; rows after carry real elapsed time. Any query that spans that date is mixing two
different measurements — filter by date, or by the app version that ships this. The name was kept
because the old values say nothing worth preserving, but the boundary is real and this is where it
is written down.

Related: `app_cold_start` does **not** fire at launch. It is deferred to the first foreground, after
`Application.onCreate` has finished, so it was never a marker for "the app started" either. The
platform's own splash is on screen well before it — measured once on a Pixel 7 Pro at 2.13 s to the
icon and 4.88 s to our first frame — and nothing marks that stretch.

## 0. What this system is for

A funnel that can answer **G1**: did this person create an invoice with their own real data, and if
not, where did they stop. Firebase can count events; it cannot tell you that the user sat on the
business form for 72 seconds and then swiped it away without typing. That is the bar — not "we have
analytics", but *the row explains what happened without anyone reconstructing it*.

Two consequences that decide most arguments:

- **A number nobody can act on is not worth an event.** Before adding one, name the decision it
  changes.
- **A number that can lie is worse than no number.** Silence is visible; a wrong figure is not.

---

## 1. The rules

### 1.1 One action, one event. The variation is a parameter.

A bottom sheet closed by the ✕ and one swiped away are the **same action**. They are one event name
with `method=close_button|swipe|scrim_or_back`, never two names.

> **Incident (2026-08-16).** A separate `sheet_dismissed` was added beside the per-sheet close id
> that had *just* been created. One dismissal of the client form then produced **three** events —
> the ✕'s own tap, the new event, and the view model's `client_form_dismissed`. Counting dismissals
> meant knowing which of the three to trust. Decision
> [0023](docs/decisions/0023-one-dismissal-event-the-method-is-a-parameter.md).

Splitting one fact across several names forces every query to OR them together, and the first one
anybody forgets lowers the number silently.

### 1.2 One screen, one event.

The **navigation host** names every screen automatically. Bottom sheets are not navigation
destinations, so `InvotickSheet` announces those — also automatically, using the name it already
carries for its dismissal.

> **Incident.** Two mechanisms ran in parallel: `nav_screen_view` from the hosts and eight
> hand-written `trackScreen` calls. A screen with both arrived twice under two naming conventions
> (`create_invoice_screen` and `Create_invoice_Scr`), and the screen-flow report — which reads
> `screen_view` — could see only those eight of twenty-odd screens.

**The same rule applies to the screen an event is *stamped with*, not just to the screen event.**
There are two readers of "where am I": auto-captured taps read `LocalScreenId`, coded events read the
gateway's own current screen. They must resolve to the same string, and only `InvotickSheet` and the
nav shell may set it.

> **Incident.** They disagreed on every single tap, 2ms apart:
> `create_CreateClientScreen.tap_4 screen=create` next to
> `contacts_permission_requested screen=invoice_client_form`. Two causes. `LocalScreenId` pre-stripped
> the route to its leaf before calling `meaningfulScreenName`, and that function resolves a name from
> the **owner** (`InvoiceRoutes.Create` → `create_invoice_screen`); given a bare `Create` it matched
> nothing and returned the leaf. And a sheet is not a nav destination, so the id did not move when one
> opened — taps inside the client form were filed under the screen behind it. Nothing was missing and
> nothing was misordered; the run simply read as though the user kept leaving screens they never left.
> Fixed in `a3ed3571`: the whole route, and the sheet provides its own name to its subtree.

### 1.3 Make the automatic thing meaningful. Do not write a manual twin to get a good name.

The owner's rule, in their words: *"tm automatic waly ko meaningful banao gy, na ky meaningful ky
liye alag sy aik or manual coding likh do."* A coded call is allowed **only where automatic cannot
reach** — today that is exactly one place, the ad dialog, which is neither a route nor a sheet.

### 1.4 An id used in two places is a bug.

Not a shortcut, not "close enough". Two call sites sharing an id means two different things arrive
under one name and neither can be told from the other.

> **Incidents.** `Topbar.topbar_back_1` was hardcoded in the top bar, so ~70 screens and sheets
> reported the same event when closed. `DocumentPartyCard.tap_1` covered the business and client
> cards. `CreateProductScreen.tap_2` covered Discount, Tax and Net Price. All three looked fine in
> the file they were written in.

**Resolved structurally on 2026-08-23, not case by case.** The cause was not carelessness at 550
call sites: a codemod stamped `analyticsId = "<File>.<label>_N"` on every clickable, and every
emitter preferred that id over the screen-derived fallback — so the stamp *removed* the screen from
the name. `tap:invoice_client_form:Save` and `tap:invoice_business_form:Save` are two names for the
same component because no id was stamped there; `Topbar.close_4` was one name for 60 screens because
one was.

The damage was in naming. `analytics_event_config` is keyed by event name, so a shared id can only
ever be given one display name — true on one screen, a lie on the other 59 — and switching it off to
quieten one screen silences all of them. "Which screen do people close and leave from" was
unanswerable for exactly the controls the question is about.

`guardedTrackedClick` now qualifies the identity with the screen, idempotently (anything already
starting with `tap:` is left alone). One gate, 550 ids, no call site edited — and that is the point:
44 agents working file by file had left 57% of them behind, because a fix spread across call sites
reaches the ones somebody remembered. `InvotickButton` was the proof it keeps happening: it held a
fourth copy of the emit, so it bypassed both the screen and the double-tap guard.

Unique is now structural; **meaningful is not**. 182 of the 550 labels say nothing (`tap_2`, `btn_3`,
`ib_1`), and 141 of those have nothing in the surrounding code to name them from. They are listed in
`invoice-kmp-app/docs/AUTO-EVENT-NAMES-REVIEW.md`, each to be named or deleted — some are not
actions at all (`SpotlightShadow.tap_1` is a scrim).

### 1.5 Auto-captured and coded are different channels. Know which one you are in.

| | Auto-captured (`trackedOnClick`, `Tracked*`) | Coded (`analytics.trackClick`) |
|---|---|---|
| Release build sends it | **unless it was switched off** | always |
| How to stop it | Sending toggle in Discovery — no release | delete the call from source |
| Marked in the panel | `params.auto = true` | absence of that flag |

**Never build a channel that bypasses the send policy.** A `LocalCodedEventLogger` was added for
exactly that and removed the same day: the policy is the agreed control, and a second path that
ignores it makes the control a half-truth.

### 1.5a Send everything except what somebody switched off. Not the reverse. *(decided 2026-08-23)*

`AnalyticsSendPolicy.shouldSend(key) = key !in denied`. Empty means send everything.

This was an allowlist and had to be inverted, for a reason worth keeping: **an allowlist cannot
discover anything.** A key can only be listed once it is already known, and a key only becomes known
by arriving. So a button added in a later release is absent from the list, silent in release, and
stays undiscoverable for ever. "Turn everything on so the important events get found" is not
expressible as an allowlist.

It also had the emergency lever backwards. The old shape was `DEFAULT || override`, which could only
ever ADD — a key baked into a release could not be switched off without shipping another one. What
an emergency needs is *make it stop*, and that is what a denylist is: one toggle, no release.

> **The incident.** `AnalyticsAllowlist` documented a backend override applied through
> `setOverride`. **`setOverride` had no caller, and nothing ever fetched `/v2/analytics/allowlist`.**
> With a bundled default of `emptySet()` the gate was a constant `false`: release builds had never
> sent a single auto-captured tap, and the panel's Track toggle had never once affected a release
> build. The list was not empty by accident — it was not connected. Filling it would have changed
> nothing. Note what hid it: a documented mechanism, a working-looking UI, and a plausible reason for
> the silence ("the list is deliberately empty"). **A control nobody has watched take effect is a
> control you have not got.**

Empty meaning "send everything" is also the right failure mode: a device that cannot reach the
network is noisy rather than silent, and noise can be discarded while a gap cannot be told apart
from a user who did nothing.

### 1.5b `denied` is not `NOT tracked`. *(decided 2026-08-23)*

A config row is created the first time anyone touches an event — **renaming it is enough** — and
`tracked` is false on a fresh row. Building the denylist from `NOT tracked` would therefore mean
that **giving an event a meaningful name silently switches it off**, which is the opposite of why
anyone names one.

They are different facts: `tracked` is "was opted in", `denied` is "was opted out", and most events
are neither. The upsert field is nullable for the same reason — absent means unchanged, so editing a
name cannot toggle sending as a side effect.

### 1.6 Presence is not the event feed.

`app_heartbeat` is a 25-second ping whose only content is "still here" — it keeps the live dot lit
and is **not** a row in a feed of things the user did. `session_break` is the meaning: one row when
a pause ends, carrying `break_ms`.

> **Incident.** These were briefly the same event name, and every setting was then wrong in one
> direction: hiding the noise hid the meaning, showing the meaning showed the noise. Removing the
> ping instead took the live indicator out with it — the app stopped showing as live at all.

> **Incident, 2026-08-22.** The panel's `PRESENCE_ONLY` also listed `nav_screen_view`, and had done
> since before the two screen events were unified. The app stopped sending that name; the entry
> matched nothing from then on and nothing said so — measured at the time as **3,334 screen firings
> across 37 identities, every one arriving as `screen_view` and none as `nav_screen_view`**. The
> app's own comment on that unification had already named the trap: a check *"keeps working right up
> until the event it names stops being sent"*. It was fixed in the app and the stale copy survived in
> the panel. **A filter keyed by an event name is a claim about what the app sends. Re-check it when
> a name changes — including in the places that did not change.**

### 1.7 An absent parameter means unknown. Never encode unknown as a value.

`had_input` is omitted when nothing in scope can see the form's state. `false` would be a claim that
the form was empty. Same for a planned event's `firings = 0` and `lastSeen = null`.

### 1.8 Event names are stable identities. Never derive them from code symbols.

R8 renames classes in release, so `this::class.simpleName` produces `a`, `b`, `c` **in exactly the
builds being measured** — and it looks like data the whole time. Sheet names are spelled out in a
`when`. Renaming a class must not rename an event a dashboard is counting.

**Stable also means: do not rename them.** *(2026-08-23)* `rename-applied` moves the config row to
the new name and deletes the old one. It **never touches `analytics_events`**. So a rename costs two
things, permanently:

1. **The event's history splits in two.** Old rows keep whatever name was sent at the time, so one
   button becomes two events for ever, and any funnel spanning the rename sees a cliff.
2. **The old rows lose their name too**, because the config row that held it was deleted.

Meaning belongs in the **Meaningful event name** (`displayName`) instead: instant, no release,
nothing split, and old rows stay labelled.

When an identity genuinely must change, it is a **bulk migration, never a per-row field**. Discovery
used to offer "Replace name" — you typed the new identity and then had to remember to press a second
button once the release shipped it. That is 550 chances to forget, each one silently stranding a
row's name, layer and tested mark. It was removed; `applyEventRename` stays, to be called by a script
that rewrites the ids in code and carries every key over **in the same run**, passing `to`
explicitly.

> The 182 ids renamed on 2026-08-23 were free of cost 1 — release builds had never sent an
> auto-captured tap (see 1.5a), so there was no history to split. **That will not be true again.**

### 1.9 An event that explains another must be stamped before it.

`session_break` is emitted *above* `occurredAt` for the event that ended the pause, so its timestamp
is genuinely earlier.

> **Incident.** Emitted after, it carried the later timestamp of the two — a tap at `.869` and its
> own break at `.870`, and once a dead tie at the same millisecond, where the order is then whatever
> the reader happens to do. A comment claimed the correct behaviour and had never been checked
> against the line above it.

### 1.9a A bounced finger is not a second event. It is stopped at the button.

Two taps closer together than `DOUBLE_TAP_GUARD_MS` (400ms) never reach the feed, because the second
one never runs at all. Every clickable in the app passes through `guardedTrackedClick`, which owns
the whole click rather than emitting beside it.

Do not answer this in the analytics layer. Counting around a duplicate leaves the duplicate *action*
in place, and two businesses from one finger is a data problem where two rows are only a counting
one. See decision [0024](docs/decisions/0024-a-double-tap-is-stopped-at-the-button-not-counted-later.md).

A suppressed tap is deliberately **silent** — emitting it would put back the row this removes. To
find buttons that feel slow, measure response time; do not count taps we threw away.

`repeatable = true` opts a control out, for steppers and add-row buttons where every tap is its own
action. Keep that list short: a wrong `true` restores the bug, a wrong `false` eats an action
somebody meant.

> **Incident.** Two fast taps on "add business" put two rows in the live feed. The guard existed
> nowhere, and three helpers were each doing emit-then-call, so a guard added to any one of them
> would have covered part of the app and looked finished — the same shape as the filter chip that
> lived in six files in `LAYOUT_RULES.md`. `trackedOnClick` also opened with
> `LocalUiActionLogger.current ?: return onClick`, which hands back the caller's own lambda in
> release builds: a guard behind that line protects debug devices and nobody else.

### 1.11 When one press produces two events, the UI layer keeps it. *(decided 2026-09-05)*

An `analyticsId` / `navigationAnalyticsId` on the clickable **and** an `analytics.trackClick` in the
view model for the same press are one action recorded twice. **The auto one survives; the coded one
is deleted.** The tap carries the screen, and one denylist toggle stops it from the panel — a coded
call can only be stopped by shipping a release.

> **The measurement, 2026-09-05.** The Health Centre's `DuplicatePressCheck` returned **16 pairs** in
> six hours. Nine were this shape and were removed in 1.4.3. The counts were exactly what a duplicate
> looks like: `discard_confirmed` 44, `Discard_click` 44, `create_inv_discard_click` 44 — one finger,
> three rows. **This was never new.** Re-running the same pairing over versionCode 92 (1.4.1) found
> the same pairs, and versionCode 91 already carried 35 `tap:` identities, so every build production
> has ever stored auto taps for is affected. There is no clean "before" to compare against, because
> builds ≤ 90 are refused at ingestion (§3.11).

Two things the rule does **not** settle, and both cost something the day it is applied:

1. **The parameters do not move by themselves.** The coded call is usually the one carrying the
   payload — `optional_fields_filled`, `has_logo`, `has_description`. Deleting it keeps the count and
   loses the meaning, and for G1 the meaning *is* the metric. Move them onto the surviving event as
   parameters (§1.1) in the same change, or write down that they are gone.
2. **The tap may not see every route.** A view-model handler is reached by the system back gesture,
   by a post-ad callback, by a picker — none of which the button can see. `saved_inv_back_click` lost
   the back gesture this way, and `DB_create_Invoice_click` covered every dashboard create press
   while its survivor covers only the first-invoice empty state. Count both sides before deleting;
   where the tap cannot reach, the fix is `InvoiceScreenClose.kt`'s shape — report the extra route on
   the **auto** channel under the same name with a `method` parameter.

Deleting a coded call also splits nothing, which is why it is cheap: the name simply stops arriving.
A **rename** does split (§1.8), and `add_item_click` → `add_item_added` is one — so every funnel step
that reads it lists the old spellings too.

### 1.12 A dimension is only as alive as the row it hangs on. *(decided 2026-09-05)*

Before splitting a funnel by anything stored **beside** the events — anything on
`analytics_sessions_v2` — count how many of the events in the range can actually reach it. Not how
populated the column is. **How many rows exist to be populated.**

> **The incident.** The owner asked to split the first-invoice journey by device language.
> `device_language` is 99.8 % populated across all 31,098 session rows, which reads as a solved
> problem and is the wrong number. The right one: of **20,017** distinct session ids on seven days of
> events, **111** had a row at all — 0.6 %. So the split reached **129 of 521** first-open devices.
>
> The cause was upstream and silent. A session row is written only when the app sends
> `session.action="start"`, and `startSession()` opens with `if (!isNew) return`. App commit
> `0bcc846a` (2026-07-28, *"Never send a session-less event"*) made the first event of a process mint
> the session — a correct fix for `app_cold_start` arriving with `sessionId=null` — and after it
> `isNew` is essentially never true, so the announcement stopped. Coverage went from **72.8 %** on
> builds ≤ 90 to **0.6 %** on versionCode 94, taking `device_language`, `device_class`,
> `screen_width`/`height`, `network_type`, `city` and `device_manufacturer` with it. Nothing failed:
> every batch answered 200 and every event kept its `session_id`, which is exactly what the fix set
> out to achieve.

Three rules out of it:

1. **A column's fill rate is not its coverage.** Measure the join, from the events side, over the
   window you are about to report on. A near-perfect percentage over a table that has stopped
   growing is the most convincing wrong number available.
2. **Nothing the app already sends on every batch may depend on one branch to be stored.**
   `deviceLanguage` was on the top level of every `/v2/analytics/track` request the whole time. Read
   it where it arrives; `AnalyticsTrackingServiceV2` now upserts the session row from any batch that
   carries a session id (decision [0039](docs/decisions/0039-language-is-read-from-the-session-not-re-sent-per-event.md)).
3. **Facet, do not filter, while coverage is partial.** A filter drops the devices it cannot name and
   the remainder reads as the whole population. A facet puts them in an `unknown` row (§1.7). And
   check the survivors for bias before reporting a difference: the 25 % of devices that *did* have a
   language averaged **783 events and 4.5 opens** against **121 and 1.7** for the rest, so any funnel
   gap between the two groups was a gap between heavy and light users wearing a language label.

**A dimension that lives on the session gets a Health Centre check, not a page.**
`SessionMetadataCoverageCheck` watches this one.

### 1.13 A language tag is not a language. *(decided 2026-09-05)*

`device_language` holds BCP-47 as `Locale.getDefault().toLanguageTag()` produces it — language,
region **and** Unicode extensions. Production carries **37 distinct Arabic tags** and 15 French ones:
`ar-EG-u-nu-arab`, `ar-SD-u-nu-latn`, `en-US-u-fw-sun-mu-fahrenhe`, `zh-Hans-CN`. Grouping by the raw
tag scatters one language across dozens of rows, each small enough to read as noise, and the
second-biggest language in the app disappears.

Normalise to the primary subtag through `LanguageTag` (backend, `service/analytics`) before grouping,
always. An unlisted subtag keeps its code rather than getting a guessed name — a wrong language name
on a dashboard is worse than a bare `sw`, because nobody re-checks a word that reads like an answer.

Two things this value is **not**:

- **Not the phone's system language.** The in-app picker calls
  `AppCompatDelegate.setApplicationLocales`, so this is the app's *effective* locale. That is the
  more useful fact, but the column name claims otherwise. Do not report it as the device's language.
- **Not evidence the user saw the app in that language.** As of 1.4.3 the app ships `values-fr` and
  `values-es` with **one string each** (`app_name`; the Spanish one reads `Invoteeck`). The invoice
  flow has no translated strings at all. So a "localized" user is one we did **not** serve in their
  language — which is the question worth asking, and the opposite of how the label reads.

### 1.14 A name says what was seen, never why. *(owner's instruction 2026-09-07)*

This applies to every derived label as much as to an event: funnel stop reasons, buckets, facets,
anything a reader will later count.

Two stop reasons were called `left_waiting_for_ad` / `died_waiting_for_ad`, and the panel spelled it
out — *"Ad ka intezaar karte hue chala gaya"*. Nothing in the signals observes waiting. What that
branch actually requires is that **`splash_ready` had already fired — the app was usable** — and that
an ad request had been made and not resolved. The name took a branch where the app was ready and told
every future reader that the ad had held the user up. `save_watch_ad_no_invoice` did the same by
juxtaposition, and the panel's own wording carried the verdict further still: *"phir bhi chala gaya"*,
*"idhar udhar tap kiya"*, *"(bug shape)"*.

**Why this is a rule and not a style note.** A funnel is read by counting its categories. If the
verdict is already inside the category name, the funnel returns that verdict no matter what the
numbers do — nobody has to argue for it, and nobody can argue against it, because it reads as data.
That is precisely the failure `memory/monetisation-measure-never-assume.md` exists to prevent, and
the owner has now had to say it twice.

So:

| don't | do | because |
|---|---|---|
| `left_waiting_for_ad` | `left_after_splash_ready_ad_pending` | waiting is a state of mind; "splash ready, ad request open" is a fact |
| `save_watch_ad_no_invoice` | `save_then_watch_ad_clicked` | the first arranges two facts into a conclusion |
| "phir bhi chala gaya" | "phir gaya" | *phir bhi* is a judgement about the user |
| "idhar udhar tap kiya" | "tap hue, koi item add nahi hua" | *idhar udhar* is contempt, not a measurement |
| "(bug shape)" | nothing — put it in the check, not the label | a label is not the place to file a hypothesis |

Anyone may still conclude the ad cost the session. They should reach it **from the count, not from
the name.**

These labels are derived at query time (`JourneyStopReasons.reasonFor`, called by
`LiveEventsController`) and never stored, so renaming one costs nothing and needs no app release —
which is exactly why there is no excuse for leaving a dishonest one in place.

### 1.15 One parameter name, one code space. A raw code is not a dimension. *(decided 2026-09-07)*

`code` on `ad_load_failed` and `code` on `ad_show_failed` are **different integer tables that
overlap**. `3` is `NO_FILL` on a load and `APP_NOT_FOREGROUND` on a show. Both events carry the key
`code`, so any panel row, filter or `GROUP BY` that spans the two adds two enums together and
returns a confident number for a question nobody asked. 5,668 rows were stored this way, 100 %
populated — a fill rate that reads as a solved problem, which is §1.12 in a different costume.

Three rules out of it:

1. **A vendor's integer is not a value.** Store it (it is the ground truth and it never lies), but
   put the SDK's own **word** beside it in a parameter of its own, resolved by the table that
   integer actually belongs to. `reason` is that parameter here.
2. **Never translate an integer across code spaces.** A mediation adapter's `AdError` carries its
   own numbering; Pangle's `3` is not AdMob's `3`. Name a code only when the error's `domain` says
   it is in the table you are reading, and send the domain alongside so the pair is self-describing.
   `cause_domain=com.pangle.ads` + `cause_reason=unknown_20001` is a complete fact;
   `cause_reason=no_fill` there would be fiction that nobody could ever catch.
3. **An unrecognised code keeps its number** — `unknown_<n>`, never folded into the nearest named
   bucket. A new SDK version adds codes; folding them makes the biggest bucket quietly grow while
   every reader believes the SDK said something it never said. `unknown_17` names itself as work.

Corollary, from the same change: **a constant `placement` is not attribution.** Every App Open
request in the app's history carries `placement=app_open`, so grouping by it returns one row. What
separates them is `path` — `splash|resume|landing|preload` — and without it "80 % of our App Open
requests were fired by background process wakes, for nobody" was true for months and invisible.
Before splitting anything by a parameter, check how many distinct values it actually has.

Second corollary *(2026-09-12)*: **when an outcome can be caused by our own code or by the vendor, the
event says which.** `app_open_decision` reported `show_failed` for five different refusals, and only
the SDK's sent anything of its own: 10 of 12 failed shows on 1.4.5 had no explanation, because our four
guards in `AppOpenAdManager.show()` refused in silence. The fix names the refusal (`reason`) and its
source (`refused_by=guard|sdk`), because `host_not_resumed` (ours) and `app_not_foreground` (the
SDK's) are nearly one fact seen by two observers, and a reader must not have to know which list a word
came from. Decision [0061](docs/decisions/0061-a-failed-app-open-show-says-who-refused-and-in-what-words.md).

### 1.16 Attribution matches whole, or it does not match. *(decided 2026-09-08)*

A campaign tag is matched by **equality on every value at once** — never a substring, a prefix, a
case fold or a "contains". This is not a style preference about SQL; it is the difference between a
number and a claim.

> **The incident.** `JourneyFacets.installSource` bucketed install sources with `"facebook" in v`.
> Facebook-for-Android sets its **own** Play install referrer on anything that reaches the store
> through the FB app — `utm_source=apps.facebook.com`, `utm_campaign=fb4a`, where `fb4a` is the
> Android client naming itself, not a campaign — and Play stores whatever the referring app set,
> whether or not we ever built a link. The substring was true of both. **927 installs that were
> nothing to do with us joined our 8 tagged ones in one bucket**, and the panel wrote *"Facebook
> campaign"* across the pair: a label wrong by a factor of 116, on screen for as long as the bucket
> existed, reading like an answer the whole time. Fixed in `8320714`; the matcher is now
> `UtmTag` with `UtmTagTest` as the guard.

Three rules out of it, and they generalise past UTM to every join between something we created and
something a vendor sent back:

1. **A vendor's identifier lives in the vendor's namespace, not ours.** `apps.facebook.com` is
   Facebook's word for Facebook. `facebook` is ours. That they share six letters is a coincidence of
   spelling, and a matcher that reads it as agreement will find the same coincidence again with the
   next network. Under equality the two are simply different, which is a property nobody has to
   remember.
2. **Match on the fields, not on the whole raw string.** `install_referrer` carries `referrer_raw`,
   which is exact and therefore tempting — and it breaks the day a network appends its own
   parameter. Google Ads adds `gclid`; a raw-string match would then return **zero installs for a
   campaign that had them**, and a zero on an attribution page reads as "the campaign failed". Match
   the three tag values; extra parameters are allowed to be there.
3. **State what the key cannot separate, in the row.** The short code never reaches the install
   referrer, so seven links carrying an identical tag have **one** install count between them and no
   query can divide it. Splitting it evenly, by click share, or by "newest link wins" is invention
   wearing a number. Each link shows the same figure and says on its own row that the figure belongs
   to the tag. Decision [0044](docs/decisions/0044-an-install-belongs-to-a-tag-not-to-a-link.md).

**And a zero is an answer.** Most tags produce no installs; that is the finding, not a failure to
measure. Rendering it as `—` or a blank cell puts back the state the page was already in, where
nobody could tell "nothing came from this link" from "nothing was ever read". The only cell allowed
to print as not-applicable is one where the thing could not have been measured at all — a link with
no Play URL, which never had an install path (§1.7).

### 1.17 A second surface joins the pipeline; it does not start one. *(decided 2026-09-09)*

The `/i/{token}` share page is the first non-app client to send events. Four things had to be settled
before it could send one, and each generalises to whatever comes next — the web dashboard, a future
iOS build, an email pixel. Decision
[0045](docs/decisions/0045-the-share-link-page-reports-its-own-journey.md).

1. **The same action on a new surface keeps its name; the surface is a parameter.** Approving from a
   browser and approving in the app are one action (§1.1). A web-only twin would split one funnel
   step across two names, and the first query that forgot one half would report a smaller number with
   nothing saying so. **And it must fire at the same MOMENT** — the app fires
   `shared_invoice_approved` on the backend's confirmation, so the web does too. One name meaning
   "decided" on one surface and "tried" on the other is a metric that moves for a reason that never
   happened.

2. **A new name is needed when the populations differ, even if the words match.** The app's
   `shared_invoice_opened` fires only after senders have been routed away to their own invoice, so
   its rows are receivers-only by construction. The public web page cannot tell a sender from a
   receiver at all. Reusing the name would have put two populations under one id (§1.4) and quietly
   raised the app's own count. `shared_invoice_page_view` is the twin, not the same event.

3. **The surface must be stamped ON the event.** `analytics_events` had no platform column —
   platform lived on `analytics_sessions_v2`, and §1.12 and §3.8 are both about why that join cannot
   carry a dimension. *(From 2026-09-14, 0088 adds `analytics_events.platform`. `surface` still names the
   page within `Web`.)* So every web event carries `surface`. **The gap this leaves is real and is
   named rather than papered over:** the app does not send `surface`, so the facet reads
   `web_share_link` against **NULL**, and NULL means unknown, not app (§1.7).

4. **Client-supplied identity is decided by the server, or it is not identity.** Three things are
   never taken from a public browser body: the **event id** (`save()` on an existing id updates that
   row, so accepting one lets anyone overwrite any analytics event we hold), the **surface**, and the
   **platform of the viewer**. And the event **name** comes from a fixed list — a public endpoint that
   accepts arbitrary names lets anyone forge `invoice_shared_success`, which is the G1 metric itself.
   Volume limiting is the second line, not the first.

**One more, and it is the trap that would have swallowed the whole thing:** the ingestion floor
(§3.11) refuses any batch with no `appVersionCode`, and a web page has no Android build number. Every
event would have been refused the way this system refuses things — 200 OK, summary says accepted,
zero rows written. The page would have shipped, sent everything correctly, and produced a funnel that
read as *a step nobody reached*. `AnalyticsVersionGate` now exempts `Platform.Web`, because the floor
was never about age; it is about one body of event work on one client. **Before adding a client,
walk the ingestion path and ask what silently drops it** — the answer is not in the client's code.

**Walk the delivery path on the client too** *(2026-09-14)*. iOS got past the version floor on 09-11 and still
stored nothing. Its scheduler was a `println`: the drain lived in androidMain, and nothing on iOS could call it.
A client joins the pipeline only when something on that platform empties its queue. There is one shared drain,
and the platform decides only when it runs. Decision
[0083](docs/decisions/0083-ios-sends-its-analytics-through-the-one-shared-drain.md).

**An update is not a first open** *(2026-09-14)*. A counter can meet an install that ran before the counter existed.
It then starts at 2, as a minimum, never at 1. The proof of an earlier run must be something only an earlier run could
have created, such as the analytics database already on disk before the process writes anything. It must never be
something the app's own startup can create first. Decision
[0085](docs/decisions/0085-one-lifecycle-for-both-platforms-an-update-is-not-a-first-open.md).

### 1.18 An id on an event is a join key, not a dimension. *(decided 2026-09-11)*

`request_id` and `record_id` on `sync_failed` (decision 0050) exist to find one failure: in the
server's log, and in its `sync_failure` row. Grouped, they return 200 values of 1 each. So Event
detail must show id-like keys as a distinct count, never as a breakdown.

Two more rules from the same change:
- Every parameter is stored as a string, so CAST before comparing versions or statuses.
- A class name reaches us only if R8 keeps it. `exception_class` depends on
  `-keepnames class * extends java.lang.Throwable`.

**The same night, the §1.17 trap again, on a client that already existed.** The version floor refused
every iOS batch. iOS sends its build number (15) as `appVersionCode`, which is below 91, so TestFlight
testers read as zero while every batch was answered 200. The floor is now Android's: Web and iOS are
exempt.

### 1.19 A cancellation is not a failure, on any event. *(decided 2026-09-12)*

Kotlin's `CancellationException` is an `Exception`, so every `catch (e: Exception)` that feeds a
failure event catches the user leaving and reports it as the app failing. Sync learned this first
(decision 0029: 155 devices reported a stopped sync as a failure). The shared-invoice receiver learned
it again: on 1.4.5, 2 of the first 3 `shared_invoice_open_failed` reasons were
`exception_CancellationException`, each a screen the dashboard replaced 225 and 316 ms after it opened,
reported as a failed open once it was gone.

The rule: a catch that feeds a failure event rethrows `CancellationException` first — at the place
that turns the exception into a result, not at the screen that reads the result. A `reason=cancelled`
value exists only where a decision chose to count it (`invoice_share_link_fallback`), never as the
default. Decision [0062](docs/decisions/0062-a-request-whose-screen-closed-is-not-a-failed-open.md).

### 1.20 A queued event keeps the identity it was recorded with. *(decided 2026-09-14)*

An event's device id, build number and session are fixed when it is queued. When a delivery bug is fixed, the backlog
arrives with those old values. On the Simulator, 284 rows arrived under the all-zero device id within 90 s, from builds
4, 9 and 11, with event times going back to 08-24. Build 17 will do the same on every real iPhone.

So read a burst like that by `event_timestamp`, and never count it as new users. Never rewrite a queued event to make
it look current: a rewritten id is a guess stored as a fact (§1.7). Decision
[0083](docs/decisions/0083-ios-sends-its-analytics-through-the-one-shared-drain.md).

### 1.21 A step of a loop names the thing it belongs to, in the name the next step already uses. *(decided 2026-09-15)*

On 2026-09-15 the share → install chain was audited. Every step had rows, but two joins could not be made.

1. **The link.** Web page views and Play presses named no link, while the install named it as `iv_doc`.
2. **The door.** `shared_invoice_opened` did not say whether the open came from a tapped link, a Play install or
   the received list. The install door is the loop itself, and it could only be found by joining another event on
   `app_instance_id`.

**The rule.**
- When a step's row cannot be joined to the step before or after it, add the join key as a **parameter on the
  existing event** (§1.1).
- Give it the **name and value space the neighbouring step already uses**. Here that is `iv_doc`, the raw token,
  because `install_referrer` and `findShareLoopInstalls` already use exactly that.
- Stamp it **where it can be observed** (§2.8):
  - the web route reads the page's own address from `Referer`, never the body (§1.17);
  - the app sets `entry` where the door is known: the link parser, the one install-referrer builder, the received
    list.
- A closed set, and absent when unknown (§1.7).

A hash, a second name for the same value, or a new event were each rejected. Decision
[0110](docs/decisions/0110-the-share-loop-events-name-their-link-and-their-door.md).

### 1.22 A vendor's sentence rides beside the vendor's word, never in its place. *(decided 2026-09-21)*

`reason` names the integer the SDK sent, and for `internal_error` (86 % of app-open failures on 1.4.7) the integer
says nothing more. The SDK's message and the answers from the ad networks it tried were in logcat and nowhere else.

**The rule.**
- Free text from a vendor may be stored only **beside** a closed-vocabulary key that still does the counting.
  Here that is `message` beside `reason`.
- It is cleaned first: query strings are dropped, whitespace is collapsed, and it is capped at 200 characters,
  ending in `…` when cut.
- When the vendor lists several answers, report **one**, chosen by a stated rule (the first network in the SDK's
  order that answered with an error), plus the list's length. A list inside a params row cannot be grouped.
- The chosen network's code is named only in its own code space (§1.15).
- A count is sent only when the vendor gave a list. No list means absent, never `0` (§1.7).

Also decided with it: **a format joins the pipeline under the events that already exist.** The banner sends
`ad_request → ad_loaded | ad_load_failed | ad_load_crashed → ad_shown → ad_impression_value` with `type=banner`,
not a `banner_*` family. The format is a parameter (§1.1).

⚠️ **The panel's Event detail reads a limited number of keys** (30, and 40 from backend `04ae889`). They are
taken commonest shape first, so the keys a new build adds come last and are the first to be cut, with nothing on
the page to say so. Count an event's keys before adding more.

This reverses 0043's rejection of `error.message`. Decision
[0150](docs/decisions/0150-a-failed-ad-says-the-sdks-sentence-and-the-banner-joins-our-pipeline.md).

### 1.23 A result the store gives is one coded event per attempt; a door is a parameter on the screen it opens. *(decided 2026-09-22)*

**What went wrong.** In the 30 days to 2026-09-22, 70 phones pressed the paywall's Continue and 3 bought. The
other 67 left no trace: nothing recorded whether Play's sheet opened, or whether the purchase was cancelled,
declined, pending or refused by our server. The door was just as blind. `prev_screen` said `dashboard` for both
the invoice-list crown and the drawer, and one coded tap covered the Save and Share ad dialogs. The door could only
be guessed from whichever tap landed in the 10 seconds before the sheet.

The rules:
- **A store's answer is a coded event, one per press.** Nothing is pressed when Play or the App Store answers, so no
  auto tap can carry it (0064). The attempt is taken exactly once, because Play can report one refusal twice: as
  `launchBillingFlow`'s return value and through the listener. Anything that is not an answer to a press is not an
  attempt: a restore, a launch's check of what is owned, a pending purchase that completes later.
- **The outcome is a parameter**, never an event per outcome (§1.1). Where it failed and which of our own checks
  refused it are parameters too, each present only on the outcome it explains (§1.7).
- **The press that opens a screen says which door it is**, as a parameter on that screen's own `screen_view`,
  through `trackScreen(name, params)`. The gateway writes its own stamps last, so a caller can never replace
  `build_type` or `prev_screen`.
- **Never derive a door from the neighbouring tap** once the screen can be told.

Events: `premium_purchase_result` (`outcome`, `plan`, `response_code`, `failed_at`, `reason`) and
`screen_view.entry` for `premium_scr`. Decision
[0155](docs/decisions/0155-the-paywall-names-its-door-and-each-continue-names-its-result.md).

### 1.37 A press that hands off to someone else's screen is one coded result; the door keeps the name `trigger`. *(decided 2026-10-19)*

Option A of the rating redesign (decision
[0225](docs/decisions/0225-rate-invotick-goes-straight-to-the-stores-own-sheet.md)). The lists' support icon opens a
sheet with "I need help" (topics, a note, WhatsApp) and "Rate Invotick" (the store's own sheet). Both presses end on a
screen that is not ours, so what happened is only known after the press, and no tap can carry it (§1.23).

**Both platforms show both cards** (owner, 2026-10-19, after iOS build 33 opened the help directly; iOS 1.0.2 build 34
on). On an iPhone, "Rate Invotick" opens the App Store's own "write a review" page by Apple's link
(`https://apps.apple.com/app/id6757918977?action=write-review`), never StoreKit's capped, silent request. iOS build 33
had no Rate card and sent no `rate_sheet_result`.

- **`support_help_whatsapp`**, coded, one per press of Open WhatsApp or Copy message: `trigger`, `feedback_topics`,
  `has_note`, `outcome` (`whatsapp_opened|unavailable|copied`). `whatsapp_opened` means WhatsApp opened with the
  message typed, **never** that it was sent: nothing tells us. Never the note's words (`has_note` only).
- **`rate_sheet_result`**, coded, one per press of Rate Invotick: `trigger`, `outcome`
  (`card_completed|fast_end_listing|error_listing|listing_opened|listing_unavailable`), `elapsed_ms`. Only on a failure,
  each absent otherwise (§1.7): `error_code` and `error` in Play's own table (§1.15), `reason` for our own check
  (`prompt_taken`, `no_screen`), `exception_class`. `card_completed` is a flow that ran past 1,500 ms; it does not say
  that a card was drawn or that anyone rated.
  - **On iOS only two outcomes exist:** `listing_opened` = the App Store's review page opened, `listing_unavailable` =
    it could not open (no `error*` fields; `exception_class` if the open threw). On Android `listing_opened` means
    "no Play Store, the listing opened instead". **Split by platform** before reading `listing_opened`: the same word
    is the normal path on an iPhone and a fallback on Android.
- **The door is `trigger`**, the stars dialog's existing name, and the topics are `feedback_topics`, the dialog's
  existing name for the same codes. A second name for one fact (`door`, `topics`) would split every query that
  reads both paths (§1.15).
- The press's own tap stays auto-captured (`support_sheet_rate_card`, `support_sheet_help_card`); the result is the
  coded row. Open WhatsApp and Copy message have no tap of their own: the coded row is their one event (§1.11).
- **Remote Config `rate_sheet_direct_enabled`** (text; off only on `false`): off, the support icon opens the stars
  dialog and neither event is sent.

⚠️ **`outcome=play_store` on the stars dialog's submit id can carry 1–4 stars from the build after 1.5.3.** Until then
every row was five stars (89 of 89), because the Play button showed only after five. Read `stars`, never infer it
from the outcome. `store_review_not_requested.reason` gains `rate_sheet_this_session`.

### 1.38 A question's whole life is one coded row; its answers are codes read with the question. *(decided 2026-10-19)*

The paywall's exit question (decision
[0226](docs/decisions/0226-leaving-the-paywall-asks-one-tap-what-stopped-you.md)). After the paywall is left without
buying, "What stopped you?"; after the store's own purchase sheet is closed by the user, "What happened?". One strip,
one-tap answers, Skip, and nothing typed.

- **`paywall_exit_reason`**, coded, **one row per strip shown**, sent the moment the strip ends:
  - `question`: `exit` | `sheet_closed`;
  - `outcome`: `answered` | `skipped` | `timed_out` | `interrupted`. `timed_out` is the strip leaving by itself after
    8 s (12 s at a large font); it does **not** mean the user did not care (§1.14). `interrupted` is the user moving on
    before an answer: another screen, the app left, a touch outside the strip, another sheet opening, the paywall closing
    under it;
  - `reason`, **only on `answered`** (§1.7): for `exit` `too_expensive|not_now|unclear_value|free_is_enough|payment_problem|other`;
    for `sheet_closed` `price_unexpected|wrong_plan|cannot_pay|only_looking|other`;
  - `entry`: 0155's door code, when known; `plan`: the product of the visit's last Continue, the same text as
    `premium_purchase_result.plan`, only when Continue was pressed (a plan merely shown selected is not a choice);
  - `position`: where the chosen chip stood, 1 first, only on `answered`; `shown_ms`: time on screen, steps of 100 ms.
- **Coded, because the event is the strip's whole life, not a press** (§1.23). The chips and Skip carry **no
  auto-captured id**, or one press would be two rows (§1.11).
- **Read `reason` with `question`, always** (§1.15). `other` is the one code both share, with one meaning and one
  string; no other code appears in both.
- **The denominator is in the same event**: every strip shown leaves one row, so shown, answered and skipped come from
  one name. Only a strip during which the process died leaves none. A refusal sends nothing.
- **Never** any typed text (there is none), a user id or invoice data. Country and platform are the gateway's stamps.
  `entry` and `plan` are counted codes, not ids.
- **Remote Config**: `exit_question_enabled` (text, off only on `false`; the denylist cannot stop a coded event, so this
  is its only switch) and `exit_question_gap_days` (default 30; empty, unreadable, below 1 or above 365 reads 30).
- `store_review_not_requested.reason` and `rate_us_not_shown.reason` gain **`exit_question_this_session`**: the
  question holds the process's one ask (`OneAskGate.Ask.EXIT_QUESTION`).

⚠️ **Answers are hints, not proof.** Read `too_expensive` and `price_unexpected` beside net revenue per paywall viewer,
never alone. No first session is ever asked, and 57 % of Continue pressers press on their first open: "What happened?"
cannot speak for them.

### 1.39 A nudge's whole life is one coded row; a copy and a reminder are parameters on the events that already count. *(decided 2026-10-19)*

The second-invoice nudges (decision
[0227](docs/decisions/0227-the-second-invoice-is-one-press-away-and-an-unpaid-one-is-remembered-only-on-request.md)):
the Next step card on the saved invoice (A), Repeat on the list (B), and the opt-in unpaid-invoice reminder (C, Android),
behind one 20 % control (decision [0228](docs/decisions/0228-owner-decisions-2026-10-19-panel-round-one-g1-pdf-and-the-test-groups.md)).

- **`next_step_card`**, coded, **one row per card shown**, when its life ends: `entry` (`first_share`), `outcome`
  (`pressed` | `dismissed` | `left`), `layout` (`full` | `title` | `button`: how much fitted over the preview), `shown_ms`
  (steps of 100 ms). `left` = the card was on screen and the screen stopped being seen (§1.14: not "did not care"). A card
  decided but never drawn (no room, or the screen went first) sends nothing and is not remembered as shown.
- **`repeat_action`**, coded, **one row per press of Repeat**: `entry` (`list_latest` | `list_selection`), `outcome`
  (`opened` | `failed`), `reason` **only on `failed`** (`source_missing` | `no_business` | `no_client_or_items` |
  `db_error`). The press and its result are one moment (the copy is checked on the phone). "Make another invoice" on the
  card is not a Repeat row: it is `next_step_card` `outcome=pressed`.
- **`reminder_opt_in`**, coded, **one row per question shown**, when it ends: `entry` (`list_strip`), `outcome` (`on` |
  `declined` | `left`), `permission` **only after Remind me** (`not_needed` Android ≤ 12 | `granted` allowed before |
  `asked_granted` | `asked_denied` | `blocked` = refused with no dialog, read from an answer under 300 ms), `shown_ms`.
  Shown once per phone; `left` is never asked again.
- **`unpaid_reminder`**, coded, **one row per reminder when it leaves the person's hands**: `outcome` (`shared` = Send
  reminder and a target picked | `dismissed` | `stopped` = "Stop these reminders", every reminder on the phone ends, only
  the one on screen sends a row | `unanswered` = 14 days after it was due, written when the app next opens), `entry`
  (`notification` | `list_strip`: how the person reached the card; **absent on `unanswered`**), `delivery`
  (`notification` | `in_app` | `none`), `days_since_share`. A reminder whose invoice was paid (any part), deleted or left
  the phone ends **silently, with no row**: it never reached the person.
- **`nudges_assigned`**, coded, **once per phone**, the moment it is dealt its arm (the first time a nudge asks): `arm`
  (`on` | `off`), `bucket` (0–99), `bucket_source` (`device_id` | `random`), `holdout_percent`, `percent_source`
  (`remote` | `missing` | `invalid`, the tour test's code space, §1.15). The arm never changes afterwards.
- **On existing events, parameters, never a new event (§1.1):**
  - `invoice_created_success.origin` = `new` | `repeat` (a converted estimate is `new`); on `repeat` only,
    `repeat_entry` (`next_step_card` | `list_latest` | `list_selection`) and `amounts_changed` (`true` when a copied line's
    price or quantity moved, or a line was added or removed, before Save; **a yes/no, never an amount**). Rows before
    this build have no `origin`: absent = unknown, never `new` (§1.7).
  - `invoice_shared_success.purpose` = `reminder` **only on a reminder's share**; absent = the ordinary share. **A
    `purpose=reminder` row is not a G1 share** (decision 0006) and never counts toward the store's card (0176): read
    `purpose IS NULL` before counting confirmed shares.
  - `store_review_not_requested.reason` and `rate_us_not_shown.reason` gain `reminder_opt_in_this_session`
    (`OneAskGate.Ask.REMINDER_OPT_IN` holds the process's one ask).
- **No tap of their own:** the card's button and close, Repeat (row and top bar), the strip's buttons and the reminder
  card's buttons go through the touch gate with no auto-captured id; the coded row is the press's one event (§1.11).
- **Never in any of them:** an invoice number, a client's name, an amount, a link, a token, a message's words. Country and
  platform are the gateway's stamps.
- **Remote Config** (all text): `next_step_card_enabled`, `repeat_action_enabled`, `unpaid_reminder_enabled` (off only on
  `false`; the events are coded, so these are their only switches; `unpaid_reminder_enabled=false` also silences
  reminders already scheduled), and `nudges_holdout_percent` (the control's share; blank or unreadable = the code's 20,
  never 0, because about a quarter of new phones decide before the first fetch).

⚠️ **Read every nudge row per arm**, and the headline (a second `invoice_created_success` within 7 days of the first)
only on phones whose 7 days have passed (§3.15). The bundle cannot say which nudge worked. C never proves a payment: the
app sees only payments the person records. C is Android only; an iPhone sends no `reminder_opt_in` and no
`unpaid_reminder`.

### 1.40 An invitation's showing and its end are coded rows; the arm is dealt once, when the phone earns it. *(decided 2026-10-22)*

The signup invitation at app exit and the Account safety line (decisions
[0231](docs/decisions/0231-the-signup-invitation-lives-at-app-exit-and-never-blocks-invoice-iap-or-ads.md) and
[0232](docs/decisions/0232-how-the-panel-proves-the-signup-invitation-worked.md), registry 157, app branch
`feat/157-signup-at-exit`, build 1.5.5 or later). Two surfaces only, both opened by the person: the exit dialog (a back
press at a root screen) and the top bar's cloud sheet (a tap). Never in the invoice, purchase or ad paths
(`NoSignupAskSitsInTheInvoicePurchaseOrAdPathsTest`).

- **`signup_invite_assigned`**, coded, **once per phone**, the moment a guest first becomes eligible (a confirmed share,
  3+ invoices, premium, or 3+ days of use) with the switch on: `arm` (`invited` | `holdout`), `reason`
  (`premium` | `share` | `invoices` | `days`, strongest first), `level` (`at_risk` | `better` | `safe`; **absent when
  not known**, often at the moment of the deal because the device list is read after it), `paying` (`true` | `false`),
  `bucket` (0-99), `bucket_source` (`device_id` | `random`), `holdout_percent`, `percent_source` (`remote` | `missing` |
  `invalid`, §1.15). FNV-1a with its own salt; the arm never changes. A phone that later buys premium keeps its arm
  and is invited anyway: read `paying` on the rows below, never the arm alone.
- **`signup_invite_shown`**, coded, **one row per invitation drawn**: `surface` (`exit` | `sheet`), `level` (absent =
  unknown), `reason`, `paying`; at `exit` also `exits_since_last` (**absent for the phone's first invitation**) and
  `shown_this_week` (this one included). A plain dialog, the holdout and the switch off send none.
- **`signup_invite_result`**, coded, **one row per press on an invitation**: `surface`, `action` (`google` | `email` |
  `sign_in` | `stay` | `exit` | `dismiss`), `paying`; `sign_in` is an iPhone's one filled button, which opens the sign-in
  screen with Apple beside Google (App Store guideline 4.8; no iPhone ever sends `google` or `email` here); `outcome` **only on `google`** (`done` | `cancelled` | `error`, where `done`
  is the whole sign-in road finished, sent when it does, not at Google's own yes); `error_class` **only on `error`**
  (`google_sheet`, `no_token`, `server_refused`, `closed_account`, `save_failed`, or an exception's class). `email`
  says the existing sign-in screen opened, nothing more: its end is `register_success` / `login_success`. On the sheet,
  `dismiss` is sent when it closes after an invitation nobody acted on, whatever closed it (the sheet's own
  `sync_status_sheet_close` row still says how).
  - ⚠️ **Stay and Exit are two rows**: `app_exit_cancelled` / `app_exit_confirmed` (the dialog's own, unchanged, every
    arm) and this result (invited arm only). 0232 decided both; count dialogs from the first, the invitation's end from
    this one, never add them.
- **`top_bar_icon_shown`**, coded, **once per state per process**: `icon` (`cloud`), `state` (`resting` | `dot` |
  `syncing` | `done` | `offline` | `failed`). `resting` is the standing cloud with nothing on it; it is not in 0232's list
  and was added so the standing icon's showings are counted at all. Both arms send it (the holdout for 0159's states
  only). This reverses 0159's "nothing per icon state" for this one purpose: taps per 100 showings.
- **On existing events, parameters, never a new event (§1.1):** `sync_status_sheet` `screen_view` `state` gains `resting`
  and `dot`; `app_exit_dialog_shown` gains `after_sign_in=true` **only** on the dialog that opens by itself after a
  sign-in that began at it finished ("You're all set"); absent on every back press. `premium_scr` `entry` gains
  `sync_sheet` (the signed-in free account's "See Premium" in the cloud sheet, 0155's code space).
- **No tap of their own:** the Google button and "Use email" are guarded and carry no auto-captured id; the coded result
  is the press's one row (§1.11). "See Premium" (`sync_status_sheet_see_premium`) and the sheet's Close
  (`sync_status_sheet_close`, `method=close_button`) are auto-captured.
- **Remote Config** (all text): `signup_exit_invite_enabled` (off only on `false`; the coded rows' only switch, and the
  one a guardrail breach names), `signup_invite_holdout_percent` (blank or unreadable = the code's 20, never 0),
  `account_safety_line_enabled`, `top_bar_cloud_icon_standing_enabled` (off only on `false`), `signup_invite_cap_exits`
  and `signup_invite_cap_per_week` (default 3, never below 1).

⚠️ **The arm is the phone's, the level is the moment's.** Read the verdict per arm on `signup_invite_assigned` with
`paying=false`, and the steps on `signup_invite_shown` / `_result` joined by device. The level is computed from the
account's other devices seen within 90 days and never guessed: an unread list is no level, not `at_risk`.

### 1.41 A moved ad keeps its own events; where it stood is a parameter, and its whole life is one coded row. *(decided 2026-10-22)*

The first-invoice gate test (decision
[0233](docs/decisions/0233-a-new-users-first-invoice-saves-first-and-the-ad-gate-moves-to-the-dashboard-for-20-percent.md),
registry 158, app branch `feat/158-first-invoice-gate-move`, build 1.5.5 or later). A phone that has never saved an
invoice is dealt `move` or `show`. In `move` its first invoice saves at once and the same ad-or-premium dialog is
shown once on the dashboard afterwards; in `show`, and everywhere else, the dialog stands before the save as today.

- **`first_invoice_gate_assigned`**, coded, **once per phone**, when the create screen first opens with the test on
  (before any Save): `arm` (`move` | `show`), `bucket` (0-99), `bucket_source` (`device_id` | `random`), `move_percent`
  (the share in `move`), `percent_source` (`remote` | `missing` | `invalid`, the tour test's code space, §1.15). The arm
  never changes. **Never dealt, and no row**, when the key is 0 or absent (the code default: nothing changes), or when
  an invoice was ever saved on the phone (see below).
- **`gate_arm`** (`move` | `show`) on **`invoice_created_success`** and **`invoice_shared_success`** (both the ordinary
  and the `purpose=reminder` share), on every row of a phone that has an arm. **Absent = no arm**: a phone outside the
  test, or a build before 1.5.5. Never read absent as `show` (§1.7).
- **`position`** on the dialog's four existing events, `ad_dialog_shown`, `watch_ad_click`, `ad_dailog_premium_click`
  (sic) and `ad_dialog_dismissed`: `before_save` (the invoice create and edit screens' gate, every phone) |
  `after_save_dashboard` (the moved dialog). **Absent on the estimate gate and the saved-invoice share gate** (they did
  not change), and on every row before 1.5.5. The moved dialog is the same dialog: the same names, `document=invoice`,
  the same ad call (the save interstitial's unit and placement), the same premium door (`premium_scr` `entry=save_ad_dialog`).
  Its `ad_dialog_dismissed` has no `outcome`: nothing is kept behind it, the invoice is already saved.
- **`dialog_variant`** (`premium_sheet` | `classic`) on the same four events (decision [0257](docs/decisions/0257-the-save-dialog-is-premium-first-for-everyone-with-a-holdback-switch.md), app branch `feat/premium-save-sheet`, not released):
  which Save dialog the phone was shown, from `save_dialog_premium_percent` (code default 100) and the device id. **Absent = unknown**
  (every row before the build, and a dialog whose variant was not worked out); never read absent as `classic`. It is a parameter on
  the existing events, not a new event, and it is stamped by the shared param builders, so the create/edit view models' dismissal
  (with `outcome`) carries it too. The dismissal's `method` codes are unchanged for both variants (`close_button`, `back_or_outside`).
- **`first_invoice_gate_moved_result`**, coded, **one row per moved dialog**, when its life ends: `outcome`
  - `ad_watched`: "Watch a short ad" pressed and the ad flow ended. It does **not** say an ad was seen: a no-fill or a
    consent not yet given ends the flow too. The impression is `ad_shown` / `ad_impression_value`;
  - `premium_tapped`: "Go Premium" pressed (the paywall opens);
  - `dismissed`: closed without a choice (the cross, back, or outside);
  - `shown`: drawn, and no choice reached us before the app ended (written when the app is next on the dashboard);
  - `not_reached`: never drawn, with `reason` **only here** (§1.7): `left_app` (the app ended, closed by the user or by
    the system, between the first save and the dashboard; a trip to WhatsApp and back in the same run is not leaving),
    `premium` (premium by then), `gate_off` (`saved_invoice_inter_enable` false by then).
  So the moved dialog's denominator is in one name: owed = the sum of all five outcomes. A `left_app` or `shown` row is
  written late, on the next visit to the dashboard; one that never comes back sends nothing.
- **Who is never in it.** A phone is sealed out, for ever and with no row, the first time the create screen opens with
  the test on if any of these holds: the phone-wide `has_seen_invoice_spotlight` (written on every invoice and estimate
  save on this phone, by any account, kept across accounts), a finished invoice of the open account on this phone
  (deleted ones count), or the account's `user_state.hasCreatedFirstInvoice`. A phone that saved an **estimate** first
  is therefore out too. Drafts are not saves.
- **Remote Config `first_invoice_gate_move_percent`** (text; blank, absent or unreadable = **0**, and 0 changes nothing).
  Setting it back to 0 is the kill switch: a `move` phone that has not saved yet gets the dialog before the save again
  (its arm stays; read `position` to see which place it got). A phone that decides before the first fetch is simply not
  dealt and is asked again on its next create screen, so the default cannot leak phones into either arm.

⚠️ **Read the G1 rows per `gate_arm`, and the price beside them**: ad money per new phone in each arm, from
`ad_impression_value` joined by device (the moved dialog's ad carries the save interstitial's own `placement`, the same as
the gate before the save; split by `position` on the dialog's events, not by placement). Read `outcome=not_reached`
beside `outcome=shown|ad_watched|premium_tapped|dismissed`: a moved dialog the user never sees is the test's main cost.

### 1.42 A sheet, a screen and a dialog say more through parameters on the events they already have; no screen is announced twice. *(decided 2026-10-22)*

The screen-by-screen audit (`kaam/research/g1-screen-churn-audit-2026-10-22.md`, section 3) found the panel's churn per screen could not be read: a sheet's close was not a screen event, the screen under it was never announced again, `app_background` mixed an ad, a share sheet and a picker into one word, and 14.3 % of taps had no screen. Registry 159, app branch `feat/159-screen-events` (build 1.5.5 or later). **Analytics only: no screen, string, ad, paywall, sign-up, purchase or Remote Config key changed.** Owner's rule, 2026-10-22: **when a sheet closes, the screen underneath is NOT announced again** (every visit count and all history would stop being comparable); the sheet's own events carry what that leaves out. No new event name and no new screen name was added.

| Parameter | On | Values | Absent when |
|:--|:--|:--|:--|
| `had_input` | `create_product_screen_close` (the item form's close id) | `true` / `false`: the name field holds something, as on the business, client and line forms | outside a sheet. It was on 0 of 3,293 rows |
| `fields_filled` | the close id of the business, client, item and line forms (`business_form_close`, `client_form_close`, `create_product_screen_close`, `invoice_item_screen_close`), on the X and on a swipe or scrim | integer: text fields holding something (item and line: name, price, description, a quantity other than 1, category, unit, discount, tax; client: its 13 fields and a rating) | the form never reported (any other sheet) |
| `ms_since_last_input` | the same rows | milliseconds since any of those fields last changed | nothing changed since the form opened |
| `open_index` | the `screen_view` of every sheet (`analyticsSheetId`), `premium_scr` included | 1-based count of this sheet's opens in this app process | never |
| `last_result` | the same view | `saved` (only the four forms above say it), `closed` (X, scrim, back), `swiped`, `unknown` (the previous open ended unseen: the screen under it was left, the app ended, or a sheet that does not report a save closed itself) | first open of the process |
| `over` | `app_background` | `ad`, `ad_click`, `share_sheet`, `picker`, `camera`, `permission`, `external_app`, `billing`, `sign_in`, `speech`, `store_review`, `play_screen`, `other` | `reason` is anything but `other_activity` |
| `phase` | `app_background` | the splash phases as before, and **`done`** after the splash | the process never began a splash |
| `viewer` | the `screen_view` of `received_invoice` | `owner` (the sender, or another account of the sender on this phone) / `receiver` | the link could not be read, or the view model did not answer in 3 s |
| `entry` | the `screen_view` of `saved_inv_scr` | `just_created`, `just_edited`, `reopened`, `received`, `reminder`, `from_preview` | never |
| `method` | `saved_inv_back_click` | `close_button` (the arrow) / `back_press` (the system gesture) | before this build |
| `dialog` | `create_inv_discard_dailog_shown`, `app_exit_dialog_shown`, `share_bottom_sheet_open` | `discard_changes`, `exit`, `share_chooser` | never |
| `item_count`, `has_client` | `create_inv_discard_dailog_shown` | the same two facts, computed the same way, as on `invoice_screen_close` | the estimate and every other caller of the dialog |
| `prev_screen` | `app_exit_dialog_shown` | the shell screen before the one the back press landed on | the shell had shown only one screen |
| `open_index`, `last_result` | `share_bottom_sheet_open` | the chooser's opens in this process; `last_result` is `shared` or `unknown` | first open |
| `ms_to_pick` | `invoice_shared_success` (the ordinary share, not the reminder's) | ms from the chooser going up to the pick | never |

- **`fields_filled` is the form's fullness, not the user's typing.** The first report is the baseline; an edit starts filled. A saved draft or an edit that loads into the form after its first frame counts as one change, at the moment it loads, so `ms_since_last_input` after a restore is small without anyone typing. Read it with `had_input`.
- **`open_index` is per app process, not per `session_id`.** A sheet's composition is destroyed on close, so nothing inside it can count; the ledger lives in `core:ui`. A process that stays open across a long pause is still one count. A sheet that leaves and re-enters composition counts as an open, as it already sent another `screen_view`.
- **`phase` was absent after the splash on purpose**, which is the whole reason it sat on 21 % of rows: it was the splash share of all backgrounds. A reader that treats "`phase` present" as "left during the splash" now reads wrong: filter `phase != done`.
- **`over` has two sources and a precedence:** an ad click the SDK counted, then the activity that stopped when it is not ours (the ad's own, the billing proxy), then what we launched (classified from the intent's action and component), then an excursion we raised. `other` is an honest value: the platform did not name it.
- **`viewer` delays one `screen_view`.** `received_invoice` is announced when the view model knows who is looking (about 1 s for the owner, after the document loads for a receiver), at most 3 s after arrival, and it goes out before any later screen if the user leaves first, so the **order and the count of the journey do not change** and the row is still sent exactly once, by the shell's one announcer (`ShellScreenAnnouncer`). Its timestamp, and the `prev_screen_ms` of the screen it came from, run later than arrival by that wait. Rows before this build have no `viewer`: never read them as `receiver`.
- **Tap ids: only the screen part changes.** The shell now provides `LocalScreenId` over the tab bar, the rail, the drawer and the exit screen, and the sign-in host provides one over splash, login, sign-up, code and password screens. `tap:?:BottomNavItem.EstimateRoute` becomes `tap:dashboard:BottomNavItem.EstimateRoute`; the control's own name after the screen is unchanged (`OnlyTheScreenPartOfATapIdChangesTest`). **History splits at this build**, and one control now has one id per screen it is tapped on, which is the point (a tab tap now says which screen it left). **A denylist entry keyed `tap:?:...` stops matching**: that control sends again, under its new id, until it is switched off again. Hand-written names (no dot) are never touched.
- **`from_screen` on `app_exit_dialog_shown` is true and stays `dashboard`** (the dialog opens only at the root, and back from any screen reaches the dashboard first). The fact the audit wanted is `prev_screen`. `app_exit_confirmed.method` and `app_exit_cancelled.method` are in the code at the base; 1.5.0 (versionCode 114) is a shipped build and cannot gain it.
- **The onboarding tour's step is already on every event it covers** as `screen_mode` (`tour_business|tour_client|tour_items`, `OnboardingOverlayStamps`); a per-step `screen_view` would be a second screen event for the screen underneath, which this rule forbids.
- **Not possible as a parameter:** a share chooser that was backed out of sends nothing (the OS tells us only of a pick); the next open says `last_result=unknown`. A row for the back-out itself is a new coded event, not added here.
- **Guards:** `TheScreenMeasurementFixesAreParametersOnlyTest` (no event name added in any touched file, each new name spelled in one file only, the provider above the bar, the drawer and the exit screen, `method` always on the exit dialog's confirm and cancel), `tools/analytics/measurement-only-check.sh` (no string, ad, paywall, Remote Config or build file in the diff), `tools/analytics/shared-id-check.sh` (no shared tap id).

### 1.43 A sync failure carries what the phone knew about the record when it failed; a record it points at is an id plus a closed word. *(decided 2026-11-19)*

Decision [0241](docs/decisions/0241-the-thirteen-defects-of-build-119-are-fixed-or-traced-in-the-1-5-6-candidate.md), app branch
`release-candidate/1.5.6` (build 1.5.6 or later). Six defects of build 119 could not be named from their rows: a refusal said which
record and which field and left the rest to a guess. **No new event**: parameters on `sync_failed`, added to the stage that can see the
fact (§2.8), in `SyncFailureEvidence.STAGE_PARAMS` (and its test, which spells each stage's row out separately). The new keys:

| Key | Values | Stages |
|:--|:--|:--|
| `account_kind` | `guest` / `account` | every whole call, and every refusal row |
| `token_age_days` | whole days since the pass was issued (the token's `iat`; the token is parsed, never kept or sent) | the whole-call rows |
| `local_count`, `server_count` | the two sides of a drift, for one entity (several entities: neither, and `entity=_request`) | `reconcile_drift` |
| `age_bucket` | `lt_1h` `lt_1d` `lt_7d` `lt_30d` `gte_30d`: the record's age; on the ask and the stuck backlog, the oldest | the refusal rows, `queue_asked_server`, `queue_stuck_backlog` |
| `outbox` | `none` `pending` `failed` `terminal` `completed`, `mixed` for several records | `queue_asked_server` |
| `ref_entity`, `ref_id` | the server group and the id of the record the refusal points at | the refusal rows, `pull_apply` |
| `ref_state` | `missing_here` `deleted_here` `other_owner` `unsent` `synced` | the refusal rows, `pull_apply` |
| `ref_outbox`, `ref_age_bucket` | the referenced record's newest queue state (the same words as `outbox`, never `mixed`) and its age | the refusal rows |
| `age_gap_bucket` | `lt_1m` `lt_1h` `lt_1d` `lt_7d` `gte_7d` | `push_stale_divergence` |
| `pulled_since` | `true` / `false` | the refusal rows |
| `id_class` | `seeded` / `user` | `pull_apply` |

The refusal rows are `push_non_retryable`, `queue_repeated_failure`, `queue_quarantine`, `queue_refused_repeatedly` and
`push_stale_divergence`.

- **A record the failure points at is named by an id and judged by a closed word.** `ref_id` is a join key to the phone's row and the
  server's: **count it as distinct, never break down by it (§1.18)**. `ref_state` is read from this phone's own rows and never inferred:
  `unsent` is a live row of the open account that owes the server a CREATE or an UPDATE, `synced` one marked on the server, `other_owner`
  one whose owner here is another account or guest. A read that fails leaves the parameter absent, which is unknown, never
  `missing_here` (§1.7).
- **Read before the phone acts.** On the ask about a drift (0161) the age and queue state are read **before** a record is offered again:
  offering writes a queue row of its own and would read `pending`.
- **No value ever.** No name, amount, note, e-mail or token; the entity is the server's group name (`SyncEntityNames`), the age a bucket.
- **A pass's age is a number of days, not a hash.** `token_age_days` answers "minted before the server moved?"; a hash would answer nothing.
- **A network exception is still no failure (§1.19, 0029).** `ConnectionShutdownException` (OkHttp's HTTP/2 shutdown, no message) is in
  `NotASyncFailure.kt`'s network classes; the server card's own list must carry the same class.
- ⚠️ **The panel's Event detail reads a limited number of keys, commonest shape first (§1.22).** These keys are rare, so they are the first cut.
  Read them through Copy/Download on Live Events until the backend ingest stores them.
- Guards: `ASyncFailureNamesItsCauseShapeTest`, `ASyncFailureNamesItsCauseTest`, `ARunSaysWhosePassItSendsWithTest`,
  `SyncFailureEvidenceTest.eachStageCarriesOnlyItsColumnsOfTheContract`.

### 1.44 The state of a step at the moment of the leave rides on the leave rows; a start-up's pieces are one coded row. *(decided 2026-12-04, not yet released)*

Decision [0256](docs/decisions/0256-the-first-invoice-journey-names-why-a-user-drops.md), app branch `feat/funnel-events-157` (build 1.5.7 or later). The owner's order: every drop from install to the first invoice must be explained, including the small steps before a press and the background pieces of the splash.

- **A press the screen refuses is still a press.** An inline Next pressed on a field that is not ready is `first_forms_button` with `outcome=refused`, `field`, `reason` (`empty|no_digit|over_limit|not_a_number`), the first 3 of a step visit; the screen changes nothing for the person. The tabs said the same since 0234; this reverses 0252's "said nowhere".
- **What a step held when the person left is a parameter on the two leave rows, never a row of its own:** `ff_step`, `ff_text`, `ff_keyboard` (`up|down|never`), `ff_ms`, `ff_kb_ms`, `ff_kb_hides`, `ff_refused` on `app_background` and `invoice_screen_close`, only while an inline step is open, stamped by the gateway by event name (`FirstFormsStepState`). Words come from the flow's own rules, never from typed text.
- **Background work that holds the user is reported where the user waits.** `startup_steps` (coded, Android, once per cold open, one numeric key per `Application.onCreate` step from a fixed table, `pre_ms`, `create_ms`, `kind`) is its own event because `app_cold_start` already carries 45 keys (1.22). `sdk_ms` and `consent_ms` ride on the splash's `app_open_decision`; **absent = it had not happened yet** (1.7).
- **A new mark must not edit the module it measures.** The two marks are written in `MyApplication` and stamped by the gateway, so the ad gate stays untouched (`measurement-only-check.sh`).

### 1.45 A switch's press says where it was left; a setting's own press says what was asked. *(decided 2026-12-11, not yet released)*

Decisions [0267](docs/decisions/0267-the-receipt-can-leave-off-balance-due-and-terms.md) and
[0268](docs/decisions/0268-a-premium-account-can-share-the-pdf-instead-of-the-link.md).

- `receipt_balance_due_switch`, `receipt_terms_switch`: the switch's own tap with `on` (boolean). Read the LATEST press
  per phone; a phone with no press has the part on.
- `share_as_link`, `share_as_pdf`: the choice's own tap with `locked` (boolean). `locked=true` is a free account that got
  the paywall: it is interest, never a choice.
- `tools_share_as_click`: the Share as row in Tools was opened (the side menu's row is
  `DrawerTiles.drawer_item_share_as`). Both open the same dialog.
- Hand-written ids (no dot), so no screen is put in front of them and the panel query names them exactly.

### 1.46 A missing price says why, in a closed word; the store's integer travels with its word. *(decided 2026-12-12, not yet released)*

Decision [0270](docs/decisions/0270-a-paywall-with-no-price-says-why.md).

- `premium_scr`'s `screen_view` carries `price_reason` (`ok`, `billing_not_connected`, `store_error`,
  `product_not_returned`, `offer_missing`, `network`, `no_answer_yet`), beside 0208's `plans` and `plans_ms`. Read once, as
  the paywall opens. Absent is a build that does not say, never `ok`.
- `response_code` (Play's integer) and `response` (its word) are always together, and only where the store gave a code;
  never on iPhone. `price_ms` is absent until every plan is priced. `unpriced` is product ids, never prices.
- A no-price view with no `price_reason` is **`not_recorded`** in every count, never folded into another reason.
- `product_not_returned` is "the store answered and left the plan out". It is read by country and never labelled as "no price
  in this country" (§1.14).
- `premium_purchase_result` also carries `price_micros` and `price_currency` (a number and an ISO code, never the formatted
  price), absent where the store gave none.

### 1.10 Layers

`intent.screen` · `intent.action` · `response.outcome` · `response.gate` · `response.interruption` ·
`infra.api` · `infra.sync` · `infra.ads`.

A **bottom sheet is `intent.screen`**, not a new "sheet" layer: for the funnel it is a place the user
arrived at and can leave. A separate layer would split "where did they drop" across two values.

---

## 2. Verification — how to know it works

### 2.1 Count first. Read values second.

> **Incident.** A device run checked that `method` came out right and never asked how many events one
> dismissal produced. It passed while the client form was emitting three. The owner found it by
> reading the live feed.

`tools/maestro/sheet_dismiss_methods.yaml` and `sheet_dismiss_swipe.yaml` assert the count.

### 2.2 The gateway has TWO log channels. Reading one is worse than reading none.

`trackClick:` **and** `trackScreenEvent:`. A checker that matched only the first reported a tap as a
single clean event while its screen view sat in the same capture. `tools/analytics/double-report-check.py`
reads both; it also only knows the paths that were actually walked.

### 2.3 Compiling is not verifying.

Three defects shipped in one day that compiled and passed 274 tests. For anything that touches a
query or a projection, **write a row the way the application writes one and read it back** — see
`DebugDeviceScopeTest`. Assert the negative too: another device's scope must not return this
device's event, or "scoped" means nothing.

### 2.4 Prove a test fails without the fix.

Reverting **only the production change** — not the test with it — and watching the assertion fail is
the proof. Stashing both proves nothing; that was done once and looked like a pass.

### 2.5 `adb install` can succeed with the previous APK.

md5 the APK before trusting a device run. A Maestro `tapOn` that finds nothing only **warns**.

### 2.6 A grep that searched the wrong scope reports zero and calls it an answer. *(2026-08-23)*

Counting the codemod's stamped ids across `composeApp` and `core/ui` gave **77**, and a check for
shared components gave "0 callers" for a text field used everywhere. Both were wrong by the same
cause: this app has **dozens of `feature/*` modules**, and neither search looked at them. The real
numbers were **550 ids** and 48 callers.

Nothing errored. A zero from a search is only as true as its scope, so state the scope out loud and
test it against something you already know the answer to. `find . -name "*.kt" -not -path "*/build/*"`
is the honest root here — anything narrower has to justify itself.

### 2.7 Proximity in a file is not containment. *(2026-08-23)*

A rename pass searched **backwards** for a label, because `Text(text = "Privacy Policy", modifier =
Modifier.trackedClickable(...))` puts the label above the id. It looked right and it renamed **106
controls to their previous sibling's text**: `AllocationDialog.confirm_3` became `cancel_3`, and two
dialogs' close buttons took the dialog title.

It was reverted whole rather than patched, and the three sites it was written for were done by hand.
When a heuristic walks outside the node it is describing, it will read a neighbour eventually — and
the output is plausible, which is what makes it dangerous.

### 2.8 A parameter belongs to the event whose path can see it. *(2026-09-12)*

Before putting evidence on an event, check that the code that sends it can observe the fact. The
request "`guest_login_failed` should carry the request id and HTTP status" named an event sent only by
the **offline-first** guest creation, which calls no server: those parameters would have been absent
on every row, and a dashboard would have read that as "no status" rather than "wrong event". The text
the request described ("An unexpected error occurred") arrives on `sync_failed` with
`stage=guest_auth`, the one path that calls the server: 0 `guest_login_failed` rows on vc97 or vc101 in
30 days, 4 `guest_auth` rows on vc101. Count rows under the name first (§2.1), then read the path that
emits it. Decision [0065](docs/decisions/0065-a-failed-guest-sign-in-carries-its-calls-evidence.md).

---

## 3. Backend traps (`analytics_events`)

Full detail in `memory/mysql-binary-uuid-and-test-clock.md`. In native queries:

1. **`user_id` is `binary(16)`.** Read with `BIN_TO_UUID`, filter with `UUID_TO_BIN`. A `String`
   projection returns raw bytes — they reached the admin panel as `-8,-22,3 · 255 events`. A `UUID`
   projection does not work at all.
2. **A bound `Instant` shifts by the JVM's zone.** Compute windows in SQL:
   `created_at > UTC_TIMESTAMP(6) - INTERVAL :minutes MINUTE`. `UTC_TIMESTAMP`, not `NOW` — the app
   writes UTC and the session runs on `SYSTEM` time.
3. **Pre-login events have `user_id = NULL`.** A guest's id exists only after guest-login, so
   `install_referrer`, `app_cold_start` and the splash belong to nobody by that column. Scope by
   **session as well**, the way `LiveEventsController` does — and by session, not device, because one
   device can hold several guests.
4. **A JSON column projects as `String`, not `Map`.** `analytics_event_config.baseline_json` is read
   by the entity through `@JdbcTypeCode(SqlTypes.JSON)`, but an interface projection over a *native*
   query never goes through the entity — it casts the JDBC value to whatever the interface declares,
   and the driver hands JSON over as text. Declaring `Map<String, Any?>` made every load of the
   Discovery page answer 500 with `String cannot be cast to Map`, from the moment the first event
   was marked Tested and the column stopped being null. Same shape as trap 1: **a native query
   returns columns, not fields.** Parse it above the repository.

   > Note what hid it: 268 tests passed. Every one of them left `analytics_event_config` empty, so
   > the LEFT JOIN returned NULL and nothing was ever converted. A nullable column is only tested by
   > a test that fills it.

5. **A page that polls is a hot path. Do not hang cold data on it.**

   The Discovery query polls every four seconds. Config columns were selected alongside the event
   aggregates, which forced `ONLY_FULL_GROUP_BY` to demand all of them in the `GROUP BY` —
   `baseline_json` included. Grouping by JSON makes MySQL sort on a blob: no index applies, and the
   cost scales with rows scanned. Measured on 200k rows, 1152ms against 412ms for the same query
   without it.

   The rule is not "keep JSON out of GROUP BY". It is that **events and config change at completely
   different speeds** — events every second, config when a person types — and joining them in SQL
   means paying for the second at the rate of the first. Aggregate events; fetch the config table
   whole (a few hundred rows); join above the database. Then a column added to config later cannot
   reach the hot query at all.

   > **What this cost.** One pool of 10 connections serves the entire app — sync push and pull, auth,
   > invoices, billing, analytics ingest, the panel. A slow query plus a poll with no in-flight guard
   > filled it: 10 active, 0 idle, 48 queued, MySQL itself idle. Auth could not get a connection
   > either, so the panel signed itself out, and **devices could not sync**. An admin page made the
   > product fail for real users.

6. **A column is a claim about a parameter key. Verify the app sends that key.**

   `analytics_events.screen_name` carries two indexes and was filled from `params["screen_name"]`.
   Only `trackScreenView` sends that key; every auto-captured tap sends `params["screen"]`. So the
   column was never filled for a single tap, and every screen-filtered query answered as though taps
   happened nowhere — not an error, a confident empty answer. Ingestion now reads either.

   Note how long it survived: the column exists, the indexes exist, the code reads it, and the data
   looked plausible because `screen_view` events did fill it. Whenever ingestion extracts a field out
   of `params`, the key is a contract with the app — grep the app for it, do not read it from the
   backend alone.

7. **No prose inside a native query string.** An apostrophe or a `?` in a `--` comment breaks every
   repository in the context. See `memory/no-prose-inside-native-queries.md`.
8. **A dimension you filter on must live ON the event.** *(2026-08-23)* Version and country were
   resolved once per batch and stored on the session, so "compare this funnel across releases" or
   "split it by country" meant a join on `session_id` — a column that arrives NULL for every event
   after the first batch of a session. A joined funnel drops exactly those rows and still returns a
   confident number. Both are now copied onto `analytics_events` at ingestion
   (`app_version`, `app_version_code`, `country`), with an index each. Cost matters too: a funnel is
   several passes over the busiest table in the product, and a join per pass multiplies the
   bottleneck.

   **Platform too, from decision [0088](docs/decisions/0088-every-analytics-event-carries-its-platform.md)**
   *(2026-09-14)*.
   - `analytics_events.platform` holds `Android`, `iOS` or `Web`, and NULL means unknown. It is copied from the batch
     at ingestion, like version and country.
   - Rows older than that deploy were filled only where it could be proven:
     - a row that arrived before 2026-09-13 20:34:49 UTC, the first iOS row ever, is Android, or Web when
       `surface=web_share_link`;
     - a later row takes its session's platform.
   - The 416 session-less rows of the iOS backlog stay NULL. The version floor proves they are not Android, and
     nothing proves they are iOS.
   - Filter and label by `e.platform`, never through `analytics_sessions_v2`.
   - It has no index on purpose, because every platform-filtered query already reads the event row.

9. **Compare builds with `app_version_code`, never `app_version`.** `"1.4.10"` sorts BELOW `"1.4.9"`
   as a string, so a release comparison built on the name is correct for nine releases and then
   silently wrong. The name is for display only. The app sends both (Android `longVersionCode` above
   API 28, `versionCode` below; iOS `CFBundleVersion`), and sends **null rather than 0** when the
   package cannot be read — 0 is a real orderable value that would sort below every shipped build
   and quietly count as the oldest release instead of as unknown.

10. **Build a filter's dropdown from the same table the filter queries.** `/funnel/dimensions` reads
    `analytics_events`, not `analytics_sessions_v2`, so every value offered is one the query can
    match. A list built from the other table can offer a release that returns zero rows — and an
    empty funnel reads as *a step nobody reached*, not as *a filter with nothing behind it*. It is
    scoped to the selected window for the same reason.

11. **Events below the version floor are refused at ingestion.** *(decided 2026-08-23)* Everything at
    or below `analytics.min-app-version-code - 1` (currently 91, i.e. 1.4.0 and older) carries the
    event work that was ruled unacceptable, and mixing it into one table produces a dataset nobody
    can trust rather than a bigger one. Two decisions inside that are load-bearing:

    - **The session is still recorded.** What was refused is the event work, not the fact that a
      device exists — and one row per session is what keeps "how much of the install base has
      updated" answerable. Refuse both and old builds go invisible, and then a funnel on the new
      build cannot be told apart from a funnel on 10% of users.
    - **A refused batch answers 200.** The app retries what fails. A 4xx would put every old device
      into a permanent retry loop against an endpoint that will never accept it — the shape of the
      sync defect that pushed one record 7,173 times. Refusing is a decision, so it is reported as
      one: accepted, zero stored.

    - **`Platform.Web` is exempt** *(2026-09-09)*. The floor is not about age; it is about one body
      of event work on one client. A web page has no Android build number, so the floor would have
      refused every event from `/i/{token}` in exactly the invisible way described above — accepted,
      zero stored, funnel reads as a step nobody reached. §1.17 and decision
      [0045](docs/decisions/0045-the-share-link-page-reports-its-own-journey.md).

    `OldBuildTrafficCheck` reports it in the Health Centre, because a deliberate silence looks
    exactly like an accidental one on a dashboard, and reading a post-release funnel as
    representative too early is a wrong decision made confidently.

12. **Run `./gradlew test` before every backend push.** `SpringContextBootTest` is the gate and needs
   the `invotick-test-mysql` container. That container's clock reports a UTC five hours ahead of the
   one it accepts, so never assert a narrow time window against it.

13. **`first-invoice-journey` needs ISO-8601 datetimes. A bare `YYYY-MM-DD` is silently ignored.**
    *(measured 2026-09-09)*

    | `from` / `to` | firstTimeUsers | createdInvoice |
    |---|---:|---:|
    | `2026-09-08` → `2026-09-09` (2 days) | 156 | 32 |
    | `2026-09-02` → `2026-09-10` (8 days) | 156 | 32 |
    | `2026-08-10` → `2026-09-09` (30 days) | 156 | 32 |
    | `2026-07-01` → `2026-09-09` (70 days) | 156 | 32 |
    | `2026-09-08T00:00:00Z` → `2026-09-09T23:59:59Z` | **221** | 43 |
    | `2026-09-02T00:00:00Z` → `2026-09-09T23:59:59Z` | **1360** | 287 |

    Four ranges spanning two days to seventy return **the same population**, which is not a range at
    all. The ISO form varies correctly and agrees with SQL: `COUNT(DISTINCT app_instance_id)` for
    `app_cold_start` with `params.is_first_open='true'` over 2026-09-02→09-10 is **1,359** against the
    endpoint's 1,360.

    **What makes it dangerous is not the size of the error, it is the plausibility of the answer.**
    156/32 is **20.5 %**; the true figure over the eight days asked for is 287/1360 = **21.1 %**. The
    percentage is almost identical, so every sanity check passes — the ratio looks right, the buckets
    look right, and only the population is wrong, by a factor of nine. A funnel read this way reports
    a correct-looking rate over a cohort nobody selected.

    Always pass the full ISO instant, and **prove the range is being read** by asking for two
    different windows and checking the numbers differ. A parameter that changes nothing is not a
    parameter.

14. **Bound every time window on both sides.** *(2026-09-14)* Phones with wrong clocks stamp events in the
    future: 634 rows from 3 phones carry stamps as late as 2027-02-15.
    - So `event_timestamp >= NOW() - INTERVAL 5 MINUTE` read as "81% of new events have no platform". At that
      moment, 744 of 744 new arrivals had one.
    - The same mistake read 7 old, future-dated `sync_failure` rows as a platform lookup that failed.
    - To ask "what arrived since X", use the arrival column (`created_at`), and bound the window with `BETWEEN`.


15. **Compare builds on an equal window from each user's own first open. Never compare them by "invoices by the end
    of the range".** *(decided 2026-09-19, decision
    [0114](docs/decisions/0114-builds-are-compared-on-an-equal-window-from-each-users-first-open.md))*
    - `first-invoice-journey` counts an invoice made at any time up to the end of the range. So an older build's users
      have had days, and a new build's only hours.
    - On 2026-09-19 that made 1.4.7 read 15 % against 1.4.6's 20 %. On the same first hour they were 13.5 % and 16.1 %
      (z = -1.0).
    - Use `journey-comparison`, or in SQL:
      - read each device from its first-open `event_timestamp` for W;
      - count only devices whose W has fully passed;
      - show the rest as "not yet judged".
    - A rollout is sequential, so two builds' cohorts usually came on different days. A gap can be the calendar (the
      campaign, the country mix) as much as the build. Say so next to the number.

16. **`install_referrer` is stamped before the first open. Look for it from before, not from the first open.**
    *(measured 2026-09-19, decision [0116](docs/decisions/0116-hold-everything-fixed-and-vary-one-thing.md))*
    - The Application reads Play's referrer before the cold start is recorded. Of 961 first-open devices of 09-15..17,
      322 had the referrer under a second BEFORE `app_cold_start`, and 597 had it after.
    - So a device window that starts at the first open (`e.event_timestamp >= t0`, the shape of every 0114 read)
      reports **38 % "no install referrer"**. The true figure is 3 %.
    - Find a device's source from an hour before its first open to the end of its window. Read the referrers
      through `(event_name, event_timestamp)`: 4,600 rows a month, under 0.1 s.
    - **Meta's installs name no campaign in plain text.** Everything arriving through the Facebook or Instagram app
      says `fb4a` / `ig4a`, whichever Ads Manager campaign paid for it. A second campaign added on 2026-09-16 changed
      no plain value at all.
    - The campaign is only inside Meta's encrypted `utm_content`, which is stored whole. `MetaInstallReferrer` opens it
      with the owner's key. Never group Meta installs by `utm_campaign` and call the groups campaigns.

---

## 4. Admin panel rules

### 4.0 What Discovery shows, and what it stopped showing *(2026-08-23)*

Columns: `#` · `Tested` · **`Sending`** · `Meaningful event name` · `Events from apps` · `Firings` ·
`Layer` · `Save`.

Three went, and the reasons generalise:

- **Status** labelled every row `in list` or `debug-only` — two answers to one question, *will this
  ship from release*, which the `Sending` toggle now answers one cell away. Its `task queued` line
  tracked work to bake a key into `AnalyticsAllowlist.DEFAULT`, **a class that no longer exists**.
  The three states that were still true — `still firing`, `removing`, `planned` — moved onto the
  identity cell as badges. *A badge that appears only when it means something beats a column obliged
  to say something about every row.*
- **Description** was written and read back on the same page and **nowhere else in the product**. The
  meaningful name is the one that travels — Live Events reads it. Its column and API field are left
  in the database: dropping a column is not reversible under Flyway.
- **Replace name** — see §1.8. Kept once on the belief that 182 renamed ids had config rows waiting
  to be carried over; **the config table held six rows and none of them were those.** The belief was
  never checked. *Do not keep a mechanism for a case you have not counted.*


1. **What is worth seeing is decided in Event Discovery, not in a source file.** A hard-coded hidden
   set overrode a deliberate choice the owner had made in the UI, and the page ignored them.
   `PRESENCE_ONLY` is the single exception and holds only plumbing that has no funnel meaning.
2. **Display names come from the config**, falling back to the raw identity. Screen rows are keyed
   `screen: <route>` — looking them up by the raw event name finds nothing for every screen in the
   app while working fine for taps.
3. **A number in a header must describe the rows under it.** The × total and the copied report read
   the pre-search list while the table rendered the filtered one.
4. **Live Events has a row per firing; Discovery has a row per identity.** They reconcile through the
   × column. This confuses everyone at first and is not a bug.
5. **A count must say what window it covers.** Discovery counts a week of history and prints when the
   list was cleared; Live Events counted only what arrived while the page was open and printed
   nothing. Read side by side that was 112 against 72, which looks exactly like events going missing
   — the 40 between them had fired before anyone opened the page. Fixed 2026-08-22 by printing
   `since <time>` beside the stream count. **Two numbers on two pages will be compared whether or not
   they were meant to be; each one has to carry its own scope.**
6. **Track is decided in Event Discovery and shown everywhere.** Every Live Events row states its own
   Track status, and there is a "Tracked only" view filter that is **off by default**, so nothing is
   withheld until it is asked for.

   That filter was built on 2026-08-22, removed the same day, and put back later the same day — and
   the difference is worth keeping, because it is not about the filter. On the first attempt it hid
   rows with nothing to say it was doing so, the row numbers were computed after filtering so the
   survivors were renumbered into a contiguous block, and the header still claimed the full count.
   The result read as events going missing, twice, and cost an afternoon of looking for a fault that
   was not there. **A filter is safe to offer once the page can say what it is holding back and the
   numbering survives it.** Three things had to exist first: the Track column, a row number taken
   before the filter, and a hidden count in the header.

7. **The same event must start at the same place on both pages.** Both Live Events and Event
   Discovery put the identity first and everything about it — screen, time, kind, channel — on a
   second, quieter line under it. Discovery used to lead with the `screen`/`action` and `auto`/`coded`
   badges, so the name began at a different x depending on what kind of event it was, and the two
   lists could not be run down side by side. Two lists of the same events that cannot be compared by
   eye are two lists nobody reconciles.
5. Both pages have **Copy** and **Download**; the copy carries full params, which no screenshot can.

---

## 5. Working with a manual test round

The owner runs a round on the debug device, then hands over instructions. The tooling for that:

1. Discovery → pick the device (debug builds, seen in the last 5 minutes).
2. Run the flow on the phone.
3. **Copy** or **Download** from both pages and hand them over.
4. Reconcile: Live firings should equal the × total for the same device.

`build_type=debug` is what identifies a test device. **Not app version** — a debug build of 1.4.0
reports `1.4.0`, exactly what four thousand real users report, so a version filter returns an empty
list containing none of the devices being tested on.

---

## 6. Before you add, rename or remove an event

**Adding**
- [ ] What decision does this number change? If there is no answer, stop.
- [ ] Is an existing event this thing with a different parameter? Add the parameter instead (§1.1).
- [ ] Can the code that sends that event observe the value at all? A request id exists only where a
      request is made (§2.8).
- [ ] Auto or coded, and is that the right channel (§1.5)?
- [ ] Is the id unique across the whole app (§1.4)?
- [ ] Does it need `screen`, and does anything already stamp it?

**Renaming**
- [ ] Old rows keep the old name. Say where the history splits.
- [ ] Anything keyed on the name — panel config, allowlist, `ScreenFlowRepository` — moves with it.

**Removing**
- [ ] Coded events ignore the allowlist; deleting the call is the only way to stop one.
- [ ] Check the flags it gated. `savedSuccessfully` became dead the moment its event went.

---

## 7. Suggestions not yet decided — the owner's call

1. **A test that fails when two call sites share an id.** §1.4 was found three times by eye. It is a
   grep over `analyticsId = "..."`; making it a build check ends that class permanently. *(Highest
   value of anything on this list.)*
2. **A naming convention, enforced.** Today there are three at once: `snake_case`,
   `InvoiceScreen.client_card_tap`, and `Business_added`. One shape — suggest
   `<surface>_<thing>_<verb>` — plus a check on new names.
3. **`guest_login_failed` does not exist.** The app's own description of `guest_login_success` says
   so: if it fails the user is stuck on the splash and nothing records it. That is a silent G1 leak.
4. **Write the funnel down first.** The steps from "opened the app" to "shared a real invoice" as one
   ordered list, so a new event is judged by which step it serves.
5. **Split scrim from back**, if an honest way appears. Material3 gives both to one callback; the two
   ways to separate them either change real behaviour or guess.
6. **Volume guard.** `app_heartbeat` was 88 of 95 rows before anyone noticed. A weekly "top events by
   volume" glance in the Health Centre would surface the next one early.
7. ~~**Per-field mic ids** (`TextFiedl.voice_input_4`) and the other shared ids in §1.4.~~ **Done
   2026-08-23** — solved in the gate rather than per id; see §1.4.
8. ~~**"One press, two events" detector.**~~ **Built 2026-08-23, first full read 2026-09-05** —
   `DuplicatePressCheck` in the Health Centre. The full read returned **16 pairs, not one problem**:
   nine were a coded twin of a tap (removed in 1.4.3 — §1.11), four were **not duplicates at all**
   and the *check* was narrowed instead of the app, and the rest need a person. Two things the check
   itself got wrong and both are §1.6 in miniature: it excluded `*_permission_requested`, **a name
   the shipped app has never sent** (it sends `notification_permission_shown`), so the one case the
   exclusion was written for was reported as a duplicate for the check's whole life; and it printed
   the **top ten of sixteen** with nothing saying so, which is a header that does not describe its
   rows (§4.3). It now separates *same identity on both channels* (no judgement needed) from *two
   names* (read it first), and lists every pair.
   Original note: verified against live data on its first run (it found
   `tap:invoice_business_form:Save + business_form_saved`, one of the three found by hand).
   `session_break` and `*_permission_requested` are excluded as two-facts-by-design. Deliberately no
   SQL self-join: one indexed range scan over six hours, paired in Kotlin, because joining this
   table to itself sits behind the pool that also serves sync and auth. Originally measured as: On one device's
   stream, 11 pairs landed within 50ms on the same screen with one auto and one coded event. Six were
   `session_break` (§1.9, by design) and two were tap-then-permission-prompt (two real facts). **Three
   were genuine duplicates**, all the same shape — an auto tap on a Save button plus a coded event for
   the same save: `tap:invoice_business_form:Save` + `business_form_saved`,
   `tap:invoice_client_form:Save` + `client_form_saved`, `item_form_add_clicked` + `item_form_saved`.
   Policy is that the **coded** one goes, after review — **confirmed as the rule on 2026-09-05,
   see §1.11**, with the caveat that the coded call's parameters have to be moved onto the survivor
   or they are simply lost. Finding them by hand does not scale — this
   belongs as a badge on the Discovery row and a count in the Health Centre.
9. ~~**The 30 runtime-label sites.**~~ **Done 2026-08-23** — the call site supplies the id, as
   `DocumentActionBar` already did. Ids were derived from what the call site states *in source* (the
   `NavigateTo("settings")` route, or the `stringResource` key), never from the runtime label. 588
   ids now, none meaningless and none duplicated. Note what made it necessary even after the screen
   prefix: `DrawerItem`'s 25 call sites are the same drawer on the **same screen**, so the screen
   could not separate them. Original note: `DrawerTiles.tap_1..4` are not four buttons; they are one
   `DrawerItem` handed a different `label` each time. §1.1 says one event with the label as a
   parameter. **Do not do this by script:** the same shape includes `CustomerLedgerTopBar` whose
   label is a **client's name**, and `ProfileHeaderComponents` whose label is the **Invotick ID**.
   Sending those as parameters would put customer data into analytics. The pattern already solved
   correctly in this codebase is `DocumentActionBar`, where the **call site** supplies the id
   (`analyticsPrefix = "invoice_action_bar"`), and that is the shape to copy.

---

## 8. Where the rest lives

- `docs/decisions/` — decision log, including what was **rejected**. Read before proposing.
- `AGENTS.md` §5b — the event vocabulary as it stands today.
- `memory/` — `analytics-allowlist-empty`, `g1-real-data-metric-gap`,
  `analytics-session-attribution-bug`, `analytics-timestamp-is-arrival-time`,
  `mysql-binary-uuid-and-test-clock`, `no-prose-inside-native-queries`.
- `invotick-apis/analytics.md` — backend API contract.
