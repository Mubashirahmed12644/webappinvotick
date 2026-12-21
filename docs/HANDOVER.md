# HANDOVER — read this first (written 2026-09-15 ~12:00 UTC)

The owner (Mubashir Ahmed) ran out of weekly tokens on his Claude account. A team member continues with **their
own Claude account on this same Mac**. This file is the bridge: it says what is live, what is half-done, what is
waiting on the owner, and exactly how to pick each thread up. Everything here was true when written — **verify
against git / production before acting on any single line** (the project's first rule, see
`memory/a-check-that-cannot-fail.md`).

---

## Servers (2026-10-06) — read before touching production

Production moved on **2026-10-05/06** from the old Hostinger VPS to a new one. Decision:
[0210](decisions/0210-production-moved-to-the-new-kvm-4.md). Memory: `new-server-live.md`.

| | **N — the new server (live)** | **O — the old server (stopped)** |
|---|---|---|
| Address | `72.61.95.120` — Hostinger KVM 4, Ubuntu | `82.112.253.168` — Hostinger KVM 2 |
| Status | Everything below runs here | **Expires 2026-10-22, auto-renew OFF.** Invotick backend STOPPED, DB user locked, crons OFF. nginx only forwards the stale DNS names to N. |

**What runs on N**

| Piece | How |
|---|---|
| Invotick backend | docker container `invotick-server` (port 8085 inside), against **native MySQL 8.0.46**, DB `invotick_prod` |
| Edge | **Caddy**: `stage`, `gw`, `go`, `grafana`, `excahnge` (sic), `jariya`, `next-api` |
| Exchange rates | systemd `exchange-rates.service`, `127.0.0.1:8083` |
| Jariya (another product) | systemd `jariya-api.service` + Postgres 16 |
| Jariya App Store pages (2026-12-19) | **Load-bearing for the live App Store listing (privacy + support URLs).** `https://api.jariya.net/legal/privacy` and `/legal/support`: files in `/srv/edge/jariya-static/legal/`, two `handle` blocks in `/srv/edge/available/jariya.caddy` (backup `jariya.caddy.before-legal-pages-2026-12-19`). If the Jariya site block is ever rebuilt, these must survive. |
| Monitoring | prometheus, grafana, loki, promtail in docker |
| Crons (ON) | nightly backup 02:00 UTC (mysql + uploads + secrets), 02:30 UTC postgres, watchdog, sentinel |
| Backups go to | rclone remote `gdrive_ahmed:Invotick-Backups`; secrets are `age`-encrypted. **The age private key is in the owner's password manager. It is never in a file, a doc or a chat.** |

**CI.** GitLab `invotick/invotick-apis`, branch `stage` = production. A push to `stage` runs `test → docker → deploy`; the deploy
goes to **N** through the forced command `deploy-invotick` (`DEPLOY_TARGET=new`). Tests run on the owner's Mac runner (see
memory `ci-shared-minutes-ran-out-2026-09-28.md`). `stage` head **`4361e503`** is live (2026-10-06). Never retry an old
pipeline once a newer commit has deployed (`invotick-apis/CLAUDE.md`).

**The cutover (all UTC, all verified)**

| What | When |
|---|---|
| Freeze of O -> data on N | 2026-10-05 09:58:20 -> 10:20:45 (**22 min 25 s**); diff **empty**: 78 tables, 20 checksums |
| First user write on N | 10:20:47 |
| DNS `stage`, `gw`, `go`, `grafana` -> N | 2026-10-05 10:57 |
| DNS `excahnge` -> N | 2026-10-06 ~12:3x |
| Jariya moved, DNS `api.jariya.net` -> N | 2026-10-06 14:00 (503 for 3 min 38 s) |
| Health Centre fix + index `idx_ae_delivery_cover` (built by hand, 63 s) | 2026-10-06 13:10 |

Scripts: `~/Documents/Invotick/kaam/ops-scripts/new-vps/` (`02-cutover.sh` etc.; logs in `cutover-state/`). Plans:
`~/Documents/Invotick/kaam/research/new-vps-2026-10-02/`. DNS zone backups (taken before every change):
`~/Documents/Invotick/kaam/releases/dns-backups/`.

**Rollback facts**

- **`rollback-a` is no longer valid** since the first user write on N (2026-10-05 10:20:47 UTC): N holds data O never saw.
- The Hostinger snapshot of O, **id 388838, expired 2026-10-06 09:53 UTC**. There is no snapshot of O any more.
- What is left is the nightly backup on Google Drive (a rebuild, not a switch). Jariya's rollback script on O is valid only
  until the first stored progress row on N, which has passed.

**Traps**

- **Every push to `stage` deploys to N now.** There is no staging box.
- Never run `docker logs -f` (or any follower) on N and leave it: orphaned readers throttled the old box on 2026-09-05.
- ufw on N allows **6 new ssh connections per 30 s**; a loop of ssh calls locks you out. Use one connection per batch.
- The Hostinger DNS token for `invotick.com` / `jariya.net` **expires about 2026-11-04**; ask the owner for a new one before
  any later DNS work. Zones are edited through Hostinger's DNS-zone API (`GET/PUT .../api/dns/v1/zones/<domain>`, validate
  first). The token is a file on this Mac, never in a doc.

**Open follow-ups** (from `memory/pending-work-queue.md`, "CUTOVER DONE")

1. **Google Play notification (RTDN):** recheck when a real purchase notification first arrives on N.
2. **`Duplicate entry users.PRIMARY` ERROR noise:** 27 in 36 h, all from `POST /v1/auth/login-as-guest`, harmless (no 5xx, the
   row exists once). Proposal, not built: insert-if-absent for those inserts, log 1062 at WARN, and look at the client's
   double-send on first login.
3. **Two nights of monitoring** on N (backups arrive on Drive, watchdog, sentinel, Health Centre).
4. **Before ~2026-10-21: clean O** (it expires 10-22 and is not renewed). Anything still wanted from it first.
5. **Container-memory Health Centre card** (`62b2d4f`): the owner allowed it to ship with the CI merge.
6. **Owner:** grant `claude-analytics` "View financial data" (App Optimisation project) for the 4G-only app finance report.
7. **Owner:** keep the age key safe; ask for a new DNS token after ~2026-11-04 if more DNS work is planned.

Done and no longer open: exchange DNS, Jariya DNS, merging the three migration branches and switching CI to N, the Health
Centre slow check.

---

## 0. How to start (for the new person)

1. Same macOS user (`ahmedmubashir`). Claude desktop → **Code** → open the folder `~/Documents/Invotick/Webinvotick`.
   (Memory is stored on this Mac at `~/.claude/projects/-Users-ahmedmubashir-Documents-Invotick-Webinvotick/memory/`, not in
   the Claude account, so it loads automatically for any account — **as long as the session is opened in this
   folder**.)
2. First message to Claude: **"Read docs/HANDOVER.md, AGENTS.md and memory/pending-work-queue.md, then continue."**
3. Loaded automatically every session: `AGENTS.md` (project constitution, via `CLAUDE.md`) and `memory/MEMORY.md`
   (index of ~150 memory files). Read the ones a task touches.
4. The owner speaks **Roman Urdu, plain words, not technical** (he is an MBA, not a developer). Every report carries
   the **AAP KE LIYE** block (AGENTS.md §0). Decisions are asked **one question at a time**, recommendation first.

## 1. Where the knowledge lives

| What | Where |
|---|---|
| Constitution: repos, goals (G1 > G3 > G2), invariants, rules | `AGENTS.md` (this repo) |
| Event/analytics rules | `AGENTS-EVENTS.md` |
| Every decision, with rejected options | `docs/decisions/` (index `README.md`; latest 0113) |
| Sync policy / billing policy (domain owners) | `.claude/agents/sync.md`, `.claude/agents/billing.md`, `.claude/agents/user-journey.md` |
| Memory (incidents, dated state, standing rules) | `~/.claude/projects/-Users-ahmedmubashir-Documents-Invotick-Webinvotick/memory/` — index `MEMORY.md` |
| **The full backlog, newest first** | `memory/pending-work-queue.md` (top sections = 2026-09-14/15) |
| Deploy/build scripts of this week | **`~/Documents/Invotick/kaam/ops-scripts/`** (copied from the old session): `batchNN-deploy.sh` (pattern: fast-forward push to `stage`, `watch_pipeline` by FULL sha — defined in `batch12-deploy.sh` —, prove from inside the box), `android-146-10x-release.sh`, `ios-146-20-build-and-upload.sh` (build 20, ready, not run). Paths inside still say the old scratchpad `S=` — change `S` to this folder before running. They read the GitLab token from the memory file; no secrets inside. |

Repos (all under `~/Documents`): `Webinvotick` (web + docs), `invoice-kmp-app` (Android/iOS app), `invotick-apis`
(backend; branch `stage` IS production), `invotick-admin-panel`, `invotick-exchange`. Everything else lives in
**`~/Documents/Invotick/kaam/`** (see its README): `releases/`, `ops-scripts/`, and `worktrees/` — the only place a
worktree may be created. On 2026-09-18 the 34 old worktrees next to the repos were removed after every branch was
pushed; the branches below are all on GitLab, so re-create a worktree from the remote branch when you need one.

## 2. Standing rules that bite (full list: MEMORY.md "Standing rules")

- **Release builds (Android bundle, iOS archive/upload) only on the owner's word.** Play uploads are his.
- **DB migrations: ask the owner every time; ship the migration ALONE first**, then the code.
- **Backend deploy = merge to `stage`**; CI runs test → docker → deploy. **Never retry an old pipeline.**
- Production DB (`invotick_prod`, via `ssh -i ~/.ssh/invotick_kvm4 root@72.61.95.120` — moved from the old server
  `82.112.253.168` on 2026-10-05, which is now frozen/stale) is **read-only**, counts
  only, bounded windows. Never `docker logs -f`; never `source` a Spring `.env`; never print secrets.
- **Never `git add -A`** (agents leave work in checkouts). Commit files by name.
- Web repo remotes: push **`gitlab` + `ghdev`**; `origin` is dead. Web `main` on ghdev deploys to production (Vercel).
- **Never silence an alert before diagnosing it with data** (`memory/never-silence-before-diagnosing.md`).
- **Lean token mode**: 1–2 agents at a time, cheaper model for simple checks.
- **One Gradle build at a time on this Mac.** Agents use the lock
  `L=/private/tmp/claude-501/invotick-gradle.lock; until mkdir "$L" 2>/dev/null; do …; sleep 20; done` (mkdir + pid).
- Version name moves only after a release is live on Play (1.4.6 → next is **1.4.7** once 105 is live).

## 3. What is LIVE right now

| Piece | State |
|---|---|
| Android on Play | 1.4.5 (101) live; **1.4.6 (105)** bundle built — the owner was creating the production release (screenshot 2026-09-15). File: `~/Documents/Invotick/kaam/releases/invotick-1.4.6-105-release.aab` (sha256 `002a7a9d…e2ae`), code `invoice-kmp-app` `VC_102_VN_146` @ `d607e05e`. 102/103/104 files are superseded — never upload them. |
| iOS | TestFlight build 19 (1.4.6). **Not on the App Store yet** — first submission blocked by the audit (§5). Next build = **20**. |
| Backend (`stage`) | **`c289647` (batch24, live 12:21 UTC 09-15)**: the account-deletion migration on top of batch23 `df6f6a1` (correct sync refusals log WARN). |
| Grafana alerts | batch22 `6b623a2`: `or vector(0)`, `last_over_time` bridges, new "Log Pipeline Silent" rule; 18/18 Normal. |
| Web (www.invotick.com) | `main` = `03a676f`: **/privacy-policy and /terms live** (Flixotech LLC, support@invotick.com, Wyoming law), `/privacy` → 308. |

## 4. IN FLIGHT — pick these up

### 4.0 URGENT — 1.4.6 (105) crash, fixed in code, bundle 106 NOT built yet
Crashlytics issue `ca8fc4bd1ae075e822e109d87f3f3c28`: NullPointerException in
`InvoiceListViewModel.calculateSummary` (the Invoices list). Cause: `1318ceae` (09-14, money screens 0081/0082)
declared `buildSummaryRates` below `init`; `init` starts the list collector at once, so it read the property
while still null. Retraced with 105's own mapping (inside the AAB: `BUNDLE-METADATA/.../proguard.map`,
pg_map_id `a4c6522f…`). **Fix pushed on `VC_102_VN_146` @ `b7a02325`** (property moved above `init`) with the guard test
`data/src/androidUnitTest/.../ViewModelsDeclarePropertiesBeforeInitTest.kt` (red at `d607e05e`, green after;
28 older cases grandfathered — a chip exists to audit them). **The owner said "Abhi nahi" to building 106 (2026-09-16)** —
do not build it until he asks. When he does: versionCode 105 → **106** (name stays 1.4.6), clean release bundle
(script pattern: `~/Documents/Invotick/kaam/ops-scripts/android-146-105-release.sh`), and suggest pausing 105's rollout in
Play Console until 106 is up. Any later bundle from `VC_102_VN_146` carries the fix automatically.

### 4.1 batch24 — account-deletion migration, ALONE — ✅ DONE
Owner's go 2026-09-15. Pipeline `2850548471` success (test 1196 s, docker 474 s, deploy 93 s); app `c2896472`
healthy from 12:21:06 UTC. Proof read at 12:22 UTC: Flyway `20260915.01 users closed at` success in 8,685 ms;
`users.closed_at datetime(6) NULL`; `idx_users_closed_at` and `idx_identity_claims_user_id` present; 0 closed
accounts; 0 ERROR lines in 5 min. **Next: backend #1 `feat/account-deletion` (code).** To re-check any time, read-only:
```
ssh -i ~/.ssh/invotick_kvm4 -o BatchMode=yes root@72.61.95.120 "mysql -uroot -N -B invotick_prod -e \"SELECT version, success FROM flyway_schema_history WHERE version LIKE '20260915%'; SELECT index_name FROM information_schema.statistics WHERE table_schema='invotick_prod' AND index_name IN ('idx_users_closed_at','idx_identity_claims_user_id'); SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='invotick_prod' AND table_name='users' AND column_name='closed_at';\""
```
Expect: `20260915.01 1`, both indexes, `1`. Also the pipeline status in GitLab (project `invotick/invotick-apis`).

### 4.2 Backend branches waiting (all pushed to GitLab, none on `stage`), in deploy order

| # | Branch | Head | What | Gate |
|---|---|---|---|---|
| 1 | `feat/account-deletion` | `3174e64` | POST /v2/account/delete, 30-day restore (409 ACCOUNT_CLOSED), eraser OFF (`account.erase.enabled=false`); 1066/1066 | after batch24 is proven |
| 2 | `feat/sign-in-with-apple-migration` | `19e9884` | `V20260915_02` user_identities.provider_refresh_token (INSTANT) | **owner's go, alone** |
| 3 | `feat/sign-in-with-apple` | `c4c334f` | Apple sign-in, token revoke on deletion (needs keys, §6); 1086/1086 | after #2 |
| 4 | `feat/apple-purchases` | `2beb01e` | StoreKit verification (JWS vs Apple Root CA G3), `/v1/billing/apple/notifications`; no migration; 1,092/1,092 | conflicts with `feat/renewal-key` on PublicRoutes.kt + security.public-paths → keep both |
| 5 | `fix/r-links-send-iphones-to-the-app-store` | `b1fb9557` | `/r/` links send iPhones to App Store id 6757918977; 1050/1050 | **only after the app is live on the App Store** |
| 6 | `chore/remove-apptrick-name` | `82d60a7` | docs/settings cleanup | any batch |

Batch several code branches into one deploy (the owner dislikes many restarts), never with a migration.
Older backend branches (renewal key, date-shapes, support view…) are tracked in `pending-work-queue.md`.

### 4.3 App branches waiting (invoice-kmp-app, all from `VC_102_VN_146` @ `d607e05e`, pushed, not merged)

| Branch | Head | What |
|---|---|---|
| `fix/146-app-store-review` | `05a8ee78` | iOS: ledger PDF hidden, Android-only wording, StoreWording, PrivacyInfo 9 types, **iPhone-only** (TARGETED_DEVICE_FAMILY 1), `LegalLinks` → invotick.com/privacy-policy + /terms |
| `feat/146-ios-admob` | `ec5a0c67` | iOS ads = Android (app open, interstitial, banner), GMA 13.9.0 SPM, **Google TEST ids** in `iosApp/Configuration/Config.xcconfig` (4 lines), ATT not on first open, NSPrivacyTracking true |
| `feat/146-ios-storekit` | `3a880869` | iOS premium via StoreKit 2 (Swift bridge), restore, paywall never dead-ends |
| `feat/146-delete-account` | `9b6eddfb` | Menu → Account → Delete Account (registered users only) |
| `feat/146-sign-in-with-apple` | `cd017d46` | stacked on delete-account; "Continue with Apple" on iPhone |
| `chore/remove-apptrick-name` | `447f0bf6` | test/comment rename only |

Expected merge conflicts: `iosApp/iosApp/PrivacyInfo.xcprivacy` (app-store-review vs admob), `PremiumPaywallSheet.kt`
(app-store-review vs storekit), `project.pbxproj` (several). **Open decision for the owner:** these carry Android
changes too (account deletion, legal links). Since 1.4.6 (105) is going live, the next Android is **1.4.7**; iOS
build 20 stays 1.4.6 — decide the branch (e.g. a new `VC_106_VN_147`) before merging. iOS build 20 script exists
in the old scratchpad only; its steps: one Gradle run (tests with `--rerun`), Simulator launch check, build number
19 → 20 in `project.pbxproj` (2 lines), `xcodebuild archive` with the Admin API key `STX8X43K43`
(`~/.appstoreconnect/private_keys/`), prove new strings in the binary, `-exportArchive` with `iosApp/UploadOptions.plist`.

### 4.4 Web branch waiting
`feat/web-share-events-carry-link` @ `a148082` (gitlab + ghdev): share-page events carry `iv_doc` (link token,
server-side) + iPhone "Get it on the App Store" button + Smart App Banner (0110). **Deploy only after the app is
live on the App Store** (App Store page 404s until then), together with backend #5.

### 4.5 Suggested (not started)
- Chip "Send IP lookups to ip-api over HTTPS" — backend sends user IPs to ip-api.com over plain http.
- Website `/delete-account` page (Play Data safety needs a deletion URL) — owner question pending.

## 5. iOS first App Store submission — status
Audit (2026-09-15) found 5 FAIL: dead-end paywall, no account deletion, Google login without Apple login, "Google
Play" wording/links, ledger PDF errors; RISK: iPad, privacy manifest, stale policy. **All are built on the branches
above.** Remaining before submitting: merge + build 20, owner's console work (§6), real AdMob ids (test ads must
not reach review), App Store privacy labels (tracking = YES because of ads/IDFA), review notes, demo account,
sandbox purchase test. Draft review notes (English): "Invoice Maker by Invotick lets small businesses create,
preview and share invoices and estimates. No sign-in is required: on first launch the app creates a guest
workspace… Account deletion: Menu → Account → Delete account…" (update: the app now HAS ads and in-app purchases).

## 6. The owner's own actions (he knows; remind, don't do)
1. **Play**: publish 1.4.6 (105). The "no debug symbols" warning is harmless for 105.
2. **Install Android NDK** (Android Studio → Settings → Android SDK → SDK Tools → "NDK (Side by side)"). Then pin
   `ndkVersion` in `composeApp/build.gradle.kts` (release already has `ndk { debugSymbolLevel = "SYMBOL_TABLE" }`)
   and check the next AAB has `BUNDLE-METADATA/com.android.tools.build.debugsymbols`.
3. **AdMob**: iOS app (bundle `invotick.invoicemaker`, App Store id 6757918977) + units App Open, Interstitial,
   Banner → 4 ids into `iosApp/Configuration/Config.xcconfig`.
4. **App Store Connect**: Paid Apps agreement/tax/bank (24–48 h); subscription group **Invotick Premium** with
   `yearly_subscription` (1 year, level 1), `monthly_subscription` (1 month, level 2); non-consumable
   `life_time_purchase`; Play's prices, no trials; sandbox tester; optional In-App Purchase key; after backend #4
   is live: App Store Server Notifications V2 URL `https://stage.invotick.com/v1/billing/apple/notifications`.
   (Ids confirmed in `domain/.../billing/BillingProductIds.kt`, shared by Android and iOS.)
5. **Apple Developer**: enable Sign in with Apple on App ID `invotick.invoicemaker`; create a Sign in with Apple key
   → Team ID, Key ID, .p8 into the VPS `.env.prod` as `APPLE_SIGNIN_TEAM_ID`, `APPLE_SIGNIN_KEY_ID`,
   `APPLE_SIGNIN_PRIVATE_KEY` (the owner pastes secrets; never through Claude).
6. **Vercel** (optional): team name "apptrick-s-projects" → rename (Apptrick is not involved; see §8).
7. Companies: **App Store account = Flixotech LLC (Wyoming, USA); Google Play account = Touchpedia LLC.**

## 7. Owner questions still open (ask ONE at a time, recommendation first)
- StoreKit: sandbox purchases grant premium (yes — reviewers test that way)? Create the IAP key now (yes)?
- Account deletion: turn the 30-day erase on after reading the purge list (yes, after the first real closure);
  erase analytics rows (yes); mention 400-day monthly backups in the policy (yes); recompute
  identity_public_profile (yes, follow-up); website /delete-account page (yes); Apple sign-in may re-admit a removed
  phone like Google (yes, built); store the Apple refresh token encrypted (optional follow-up).
- Ads (iOS): ATT prompt timing (not on first open — built); banner fixed 320×50 vs adaptive; **Google requires a
  consent message (UMP) for EEA/UK on both platforms — not built on Android either**; no Meta mediation on iOS.
- Android upload-key certificate says CN=Apptrick — changing it means an upload-key reset in Play Console (owner).

## 8. Things decided today (2026-09-14/15) — do not re-ask
- NoData alerts: diagnosed (124 clean minutes, 66 deploy gaps, 7 real) and fixed, not silenced.
- Template-missing sync refusals: all 4 invoices reached the server; product-deleted-before-push fixed in 1.4.6
  (0108); clientless drafts never go to the server — no nullable client on the server (0109).
- Share-loop events: `entry` on shared_invoice_opened (1.4.6), `iv_doc` on web events (0110).
- Account deletion: closed at once, erased after 30 days (0111). iPhone premium via StoreKit (0112). Sign in with
  Apple (0113). iPhone-only first release. iOS ads like Android, test ids until the owner sends real ones.
- Privacy policy answers: support@invotick.com; Flixotech LLC operates, Touchpedia LLC publishes on Play; contacts
  wording kept; server EU (France); UXCam = analytics only (recording was off); 30-day promises kept; Wyoming law.
- **"Apptrick" is not involved in Invotick — remove the name everywhere** (done in code on branches; outside code:
  Vercel team name, Android cert CN, Slack workspace).

## 9. Dated checks
- Invoice date repair (0093, runId `84e1a19e…`): 24 h check was due 09:20 UTC 09-15; 7 d check 2026-09-21.
- 24 h after 1.4.6 is live: re-count SyncV2 alert lines (account `3badd5c9`: 3 products never on the server) and
  the 563374d0 products/lines.
- Tonight 00:00 UTC: nightly disk-IO spike (36–48%); 09-13 hit 75% and exhausted the DB pool — watch.
- `memory/reminder-clean-orphan-lines-after-146.md` once 1.4.6 spreads.

## 10. Traps learned this week
- **zsh**: `"$B:refs/..."` is read as a `:r` modifier — write `"${B}:refs/..."`. Unquoted `$VAR` is not split.
- A background agent can stop "waiting for a watcher" that never fires — check `pgrep`/the Gradle lock and nudge it.
- Gradle may restore tests **FROM-CACHE**; to prove tests, run with `--rerun` and count the XML results.
- Public `/actuator/prometheus` answers 403 — read metrics from inside the box at 127.0.0.1:8085.
- Grafana loads alert provisioning only at start — `docker restart grafana` after a rules deploy.
- iOS build verdict is Xcode's, not Gradle's; use a concrete Simulator id, not a generic destination.

## 11. Credentials on this Mac (locations only — never print values)
GitLab API token: `memory/gitlab-api-token.md` · admin API token: `memory/admin-api-token.md` (old agent token is
dead; the owner mints a new one) · VPS read-only key `~/.ssh/invotick_ro` · App Store Connect Admin API key
`~/.appstoreconnect/private_keys/AuthKey_STX8X43K43.p8` (issuer in the old iOS scripts / memory
`ios-release-signing-and-upload.md`) · Android signing via `invoice-kmp-app/local.properties` (INVOTICK_* keys).
Git credentials are in the macOS keychain. **Anyone using this Mac user has these — the owner should know.**
