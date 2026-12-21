# 0249 — Letters, phase 1: letters on the user's own letterhead, stored on the phone, drawn by the one HTML engine

- **Date:** 2026-12-04
- **Status:** plan + phase 1 build in progress (app `feat/letters`, web `feat/letters`; nothing pushed, nothing released)
- **Owner's word:** "start" (2026-12-04) on the defaults below.
- **Spec:** `mockups/letterhead-letter-maker-2026-12-03.html` (final flow, 5b/5c tables, text inventory, "What is stored").
- **Layout rules:** memory `letter-feature-layout.md` + the August prototype (`080c2f0:docs/prototypes/letter-maker/`).

## Meri samajh ye hai

1. A letter is a fourth document beside invoice / estimate / receipt: typed in a form, drawn on the **invoice's own
   template header** as letterhead, signed and stamped from the **same per-business library** as invoices.
2. Phase 1 stores letters **on the phone only**. A synced entity is Tier 1 (backend Flyway + DTO + handler + a
   production deploy the owner gates), so sync is a separate, later phase behind a marked seam.
3. Nothing rendered is stored: no PDF, no picture, no HTML. The sheet is drawn on demand by the offline bundle (and the
   same component on the web).
4. The whole feature sits behind Remote Config `letters_enabled` (default **false** in production; a debug build shows it).

## Defaults the owner accepted (2026-12-04)

| Question | Default taken |
|---|---|
| Free or Premium | **Free** to make, save, print and share. No new paywall. |
| "Made with Invotick" | **Option A**: small line in the page bar for free users; Premium replaces it (same rule as invoices, decision 0151). |
| Urdu / Arabic letters | **Included**: the sheet flips right to left (`dir` per letter). |
| Ads | Letter Created keeps **exactly** Invoice Created's banner and ad rules. Nothing weakened, nothing added. |

Rejected (from the mockup, kept here so they are not proposed again): a separate letterhead design (the client must
recognise the invoice he already has); blank page only (no first letter = no use); letters inside the client page only
(bank / experience / "to whom" letters have no client → fake clients); a Sign button while writing, a layout 1/2/3
toggle, a page-strip under the form, a letterhead step at creation (all removed on 3 Dec).

## Phases

| Phase | What | Gate |
|---|---|---|
| **1 (this branch)** | List, + Letter (7 types), Write form with autosave, Room table v9 + migration, guest→account move, purge guard, Letter Created (preview, print/download/share through the existing PDF path, sign/stamp from the library, drag), web `LetterDocument` + offline bundle rebuilt, 18 languages, flag `letters_enabled`, events. | Local only. Owner's yes to merge; release on his word. |
| 1b | Second door: unpaid invoice ⋮ → Payment reminder (pre-filled); client page ⋮ → Letter. Translate a letter (on-device, below). Signature/stamp **photo/upload + background removal**, ★ default, rename, delete with Undo (5c "new work"). | Same flag. |
| 2 | **Sync** (backend + app sync handler). | Tier 1, owner's yes for the backend deploy. |
| 3 | Panel section (Release Impact) live; visiting card (mockup §9). | — |

## Modules and files (app)

- `domain/…/domain/letter/` — `Letter`, `LetterType` (pay, quote, whom, exp, bank, auth, blank), `LetterBody`
  (structured blocks: paragraph / heading / bullet list / numbered list; inline bold; `[blank]` markers), `LetterTemplates`
  (the six ready texts, English source + per-language text where written), `LetterBlanks` (count of unfilled `[ ]`),
  `LetterRef` (next ref per business: `<SHORT>/<YYYY>/<NNN>`), `LettersSwitch` (flag + debug force, the
  `LedgerDesignSwitch` shape), `LetterRepository` (interface).
- `data/…/local/entity/LetterEntity.kt`, `dao/LetterDao.kt`, `repository/LetterRepositoryImpl.kt`; `AppDatabase` v8→v9.
- `feature/document/letter/` (new KMP module `:feature:document:letter`): list, type sheet, write screen + VM (autosave),
  Letter Created screen + VM, navigation `LetterRoutes`, its own `composeResources` (18 languages).
- `core/ui/…/webview/` — `LetterHtmlWebView` (same pooled renderer page, `window.__setLetter`), letter PDF through the
  existing HTML→PDF path.
- `composeApp` — Tools row (only when the switch is on), nav graph entry, route→screen names, DI, debug intent
  `letters_force` (like `ledger_design_force`), screen-map shots.
- Files the parallel agent is changing on `feat/ledger-payment-urdu` (invoice list, Tools label, statement): touched
  only where unavoidable (one row in `ToolsColors.kt`), resolved at merge.

## Data model (Room, `letters`, version 8 → 9, `@AutoMigration`, `8.json` kept, `9.json` committed)

Structured columns are data; the look is one presentation JSON with **refs only** (invariant 7).

| Column | Type | Note |
|---|---|---|
| `id` | TEXT PK | UUID string, minted on the phone |
| `userId` | TEXT, FK users CASCADE, indexed | owner; re-owned by `migrateAllUserData` |
| `businessId` | TEXT, FK business CASCADE, indexed | the letterhead's business |
| `clientId` | TEXT NULL, FK clients SET NULL | when written to a client (second door, "Client" chip) |
| `type` | TEXT | `pay|quote|whom|exp|bank|auth|blank` |
| `refNo` | TEXT | auto `<SHORT>/<YYYY>/<NNN>`, editable |
| `letterDate` | TEXT | ISO `yyyy-MM-dd` (a calendar day, never an instant: decision on dates shifting a day) |
| `recipient` | TEXT | inside address, lines separated by `\n` |
| `subject` | TEXT | |
| `bodyJson` | TEXT | `LetterBody` JSON: `{"v":1,"blocks":[{"t":"p","runs":[{"x":"…","b":true}]},{"t":"ul","items":[[runs]]},…]}`; a blank is a run `{"x":"invoice no.","k":"blank"}` |
| `language` | TEXT NULL | the language the letter is written in (`en`, `ur`, `ar`, …) |
| `dir` | TEXT | `ltr|rtl` |
| `closing` | TEXT | "Yours faithfully," etc. (stored as written, so a translation never changes the original) |
| `signName`, `signDesignation` | TEXT NULL | |
| `isDraft` | INTEGER | 1 until Save; autosave writes drafts |
| `presentationJson` | TEXT NULL | `{"v":1,"templateId":ref,"headerStyle":"inv|band|cls|ctr","color":"#…","showLogo":true,"signatureId":ref,"stampId":ref,"showSignature":true,"showStamp":true,"signatureOffset":{"x":f,"y":f},"signatureScale":f,"stampOffset":…,"stampScale":f}` — offsets are fractions of the sheet, as the invoice's are |
| sync + audit | | `syncState` (default PENDING_CREATE, never queued in phase 1), `version`, `lastSyncedAt`, `lastModifiedAt`, `syncRetryCount`, `dateCreated`, `dateUpdated`, `dateDeleted`, `isDeleted` (soft delete) |

≈ 2–6 KB a letter. Nothing else is stored.

**Guest → account and purge (Tier 1 rules):**
- `UserMigrationDao.migrateAllUserData` gets `migrateLetters` (the `AGuestInTheLegacyFileMovesOutWholeTest` guard list
  gains `letters`).
- `AccountPurgeDao.unsyncedUserWork` counts live letters (`syncState != 'SYNCED' AND isDeleted = 0`). In phase 1 a
  letter is never SYNCED, so **an account with letters is never purged at logout** — the letters exist nowhere else.
  Safe direction: no loss; the cost is that the purge does not run for those few accounts until phase 2.
- `prepareForSyncAfterMigration` / `enqueue…Creates` are **not** extended in phase 1 (nothing to send them to).
- Delete = soft delete (`isDeleted = 1`). A business hard-deleted cascades its letters, like its clients.

## The "sync later" seam

`LetterRepositoryImpl` writes Room only and calls `LetterSyncSeam.onLocalWrite(letterId)`, a no-op in phase 1, marked
`// SYNC LATER (0249)`. Phase 2 replaces it with the outbox enqueue. Exactly what phase 2 needs:

- **Backend (Tier 1, owner-gated deploy):** Flyway `V2026MMDD_NN__letters.sql` (additive, `IF NOT EXISTS`), JPA `Letter`
  entity (UUID string PK, soft delete, audit, `InsertNew` create, flag cleared in `@PostPersist/@PostUpdate` — sync.md
  rule 3), `letters` group in `SyncV2PushService` + pull, `SyncOwnershipGuard` with guest migration, `updateFromSync`
  asks whose record it is first (`EveryUpdateAsksWhoseRecordItIsFirstTest` reads every group), `@RequireRole(USER, GUEST,
  ADMIN)` on any new handler, `presentationJson` refs validated against the owner's signatures/stamps, pull paged.
- **App:** `LetterSyncHandler` + DTO + mapper, `SyncQueue` entityType `letter`, push order after business/client/
  signature/stamp, pull handler, orphan scan + reconcile + `ServerAsk`/`ServerDelete`/`NeverSent` coverage,
  `prepareForSyncAfterMigration` reset + enqueue for letters, `AccountPurgeDao` keeps counting (now meaningful),
  sync-failure evidence `entity=letters`. Sync agent review before merge.

## Rendering — the same HTML engine (invariant 1)

- **Web (`feat/letters`):** `src/components/letter/LetterDocument.tsx` + `LetterPagedFrame` (measured pagination per
  the August prototype: fill each page, carry a heading, `Continued on page n →`, `PAGE n OF N`, rule through leftover
  > 120 px, ref + date on every page, inside address on page 1 only, 11 pt on a 22 px baseline, 640 px measure,
  justified + hyphenation limits, `lang` on the column, `meta charset`), header = the invoice's own 165 px masthead
  (template header image / colour + logo + business name instead of "INVOICE"), footer = the invoice's contact strip +
  page bar with "Made with Invotick" (free) / business's own footer (Premium, 0151), sign-off block with draggable
  signature + stamp (the invoice's `DraggableOverlay` behaviour, confined to the sign-off). `src/lib/letter-data.ts`
  (`LetterRenderData`, field-for-field the app's `LetterSnapshot`, invariant 2).
- **Bundle:** `renderer/main.tsx` gains `window.__setLetter(json, opts)`; rebuild
  `npx vite build --config renderer/vite.config.ts` and copy into `composeApp/src/androidMain/assets/invoice-renderer.html`
  **in the same change**. A web route for letters (`/l/{token}`) is **not** in phase 1: no letter is shared as a link
  until sync exists, so the web change is the component + bundle only and deploys with the app.
- Urdu/Arabic: the sheet flips (`dir="rtl"`); the bundle needs an Urdu-capable font (Noto Nastaliq Urdu subset,
  ~0.5–1 MB) so a PDF looks the same on every phone — measured before it is added; until then the system font.

## Translate (phase 1b)

Translation is on the phone (`TranslateApiImpl`, decision 0175 rules). A letter goes through the same rules:
- labels from the table (new letter labels `Ref`, `Date`, `Subject`, `Continued on page n →`, `PAGE n OF N`, closings)
  — added to the web's label tables and regenerated into `INVOICE_LABEL_TRANSLATIONS`;
- live translation only of the user's own sentences in fixed order: subject, each block's text, closing;
- **never** recipient, names, designation, ref, dates, amounts, `[blanks]`;
- Urdu (`ur`) is added to the translate list (it is not one of today's 26).

## Events (per AGENTS-EVENTS.md: one action one event, results coded, presses auto-captured, absent = unknown)

| Name | Kind | Params | When |
|---|---|---|---|
| `tools_letters_click` | auto tap | — | the Tools row (the demand number from day one) |
| `screen_view` `letters_list`, `letter_write`, `letter_created` | screen | none (named by the shell from the route classes) | each screen |
| `letter_type_<k>` | auto tap | — | each tile of the type sheet (one id per tile, PROJECT_RULES G.3) |
| `letter_saved` | coded | `type`, `is_new`, `blanks_left`, `pages`, `dir`, `has_client`, `entry` | the Save press wrote the letter (result, not the press) |
| `letter_shared` | coded | `mode` = `share|print|pdf`, `target` (as `invoice_shared_success`), `pages`, `blanks_left`, `has_signature`, `has_stamp`, `type` | a **confirmed** share/print/download |
| `letter_deleted` | coded | `type`, `was_draft` | the row is soft-deleted |

No text, names, refs or ids of people in any parameter. The Letter Created banner and Send path keep the invoice's own ad
events (placement `letter_screen` on the banner tag, so the ad totals can be filtered by `type`/`placement`).

### As built in phase 1 (2026-12-04)

- **Ad gate, exactly the invoice's:** the invoice's `AdOrPremiumDialog` with a new `GatedDocument.LETTER` (`document=letter`
  on its four events). Remote Config `saved_invoice_inter_enabled` on → at the Write screen's Save; off → at Send Letter
  (where the saved invoice has it). Premium never sees it. Interstitial through the same `InterstitialAdGate`
  (`screen=LetterCreated`). Banner: `InvotickBannerAd(tag = "letter_screen")` under Send, as `save_screen` on the invoice.
- **Taps (auto-captured ids):** `tools_letters_click`, `letters_new_click`, `letter_type_<wire>` (7), `letters_row_open|menu|edit|duplicate|delete`,
  `letter_write_save|preview|back|date|date_ok|closing_menu|closing_pick`, `letter_fmt_bold|bullets|numbers|direction|hide`,
  `letter_created_print|edit|send|templates|download|signature|stamp|more|duplicate|delete|blanks|back`,
  `letter_signature_pick|none`, `letter_stamp_pick|none`, `letter_template_pick`; sheets `letter_type_sheet`,
  `letter_preview_sheet`, `letter_signature_sheet`, `letter_stamp_sheet`, `letter_templates_sheet`.
- **Coded:** `letter_saved` (`type`, `is_new`, `blanks_left`, `dir`, `has_client`, `entry`), `letter_shared` (`mode` =
  `share|pdf|print`, `target` on share, `type`, `pages`, `blanks_left`, `has_signature`, `has_stamp`), `letter_deleted`
  (`type`, `was_draft`). `print` is sent when the print dialog closes (Android does not say whether paper came out).
- **Letterhead:** the invoice masthead in the chosen template's colour (Templates sheet = the business's template rows);
  the template's header PHOTO and the three lighter looks (Band, Classic, Centred) are phase 1b.
- **Signature / stamp:** picked from the business's library (sheet), placed by drag on the page; making a new one
  (draw / photo / upload / background removal), ★ default, rename and delete-with-Undo are phase 1b.
- **Ready letters:** English and Urdu texts (Urdu when the interface is Urdu, right to left); other interface languages
  start from the English text (question 3 below).
- **iPhone:** the screens compile and run; the page and the PDF are Android only in phase 1 (the iOS `LetterPage` shows
  a placeholder and Send is disabled there). The Tools row needs `letters_enabled`, which is off.

### Phase 1b, as built overnight (2026-12-04, defaults applied by the coordinator)

Owner's questions answered with the defaults: (1) local only, sync is phase 2 on the owner's word; PDF / print / share
sheet only, no share link; (2) the invoice's ad step stays at Save or Send exactly as built; (3) ready letters in English
and Urdu, other interface languages start from the English text; (4) phase 1b built.

- **Second door:** saved invoice More → **Payment reminder** (only while the invoice is not Paid and `letters_enabled` is
  on) opens Write with the client's address, the invoice number, its date, due date and total filled in
  (`LetterPrefill`); the bank lines stay `[blanks]`. The client page's top bar has a letter icon (✉) that opens the New
  letter sheet for that client (`LettersListRoute(clientId)`), whose address is then filled in. `letter_saved.entry` =
  `invoice_menu` / `client_menu`. Taps: `more_payment_reminder_click`, `client_letter_click`.
- **Translate:** the globe on Letter Created. The invoice's translate list plus Urdu. Labels (`Ref:`, `Date:`,
  `Subject:`, page line, continued line) from a fixed table (`LetterLabels`, 19 languages, English kept elsewhere); the
  writer's subject, closing and body text go through the phone's own translation call (`translateLetter`, decision 0175
  rules). Never sent: the inside address, names, designation, reference, dates, amounts inside `[blanks]`. Print,
  download and Send use the page as shown (translated when chosen). A drag of a mark re-uses the translation, it does
  not ask again.
- **New signature / stamp from the library sheet:** ＋ New → Draw (the invoice's own pad) or Make (the invoice's stamp
  maker), or Photo / Upload through `rememberImageSource` (in-app camera or picker, then crop), then **✂ Background**
  (on by default): `PaperRemover` reads the paper colour from the picture's edge and makes it transparent on the phone,
  keeping the ink's own colour; nothing is sent for it. The mark is then saved exactly as a drawn one (same library row,
  `saveImageForEntity`, which keeps PNG wherever a pixel is transparent — no black block). Long press on a mark: Rename,
  or Delete with Undo (the delete is only written once the Undo has passed). ★ default is not built: the next letter
  takes the last letter's marks instead.
- **Letterhead looks:** Invoice (the 165 px band), Band, Classic, Centred, chosen in the Templates sheet beside the
  template's colour; Classic and Centred carry the address under the name and drop the footer's contact strip.

## Panel measurement spec (rule 10 — spec only here; built with phase 3)

- **Number:** letters made with own data = devices with ≥ 1 `letter_shared` in 7 days.
- **Denominator:** devices with `tools_letters_click` (demand) and, separately, devices with the flag on and ≥ 1
  `screen_view` of any app screen (reach).
- **Declared expectation:** ≥ 3 % of devices that open Tools tap Letters; ≥ 30 % of those save one; ≥ 50 % of savers
  share/print one. (Guesses to be replaced by the first week's numbers.)
- **Guardrails:** `invoice_shared_success` per active device does not fall in the flag-on group (letters must not pull
  people off invoices, G1); ad revenue per device on Letter Created ≥ Invoice Created's (`ad_impression_value` by
  placement); `error_shown` with `subject=letter` < 1 % of saves; crash-free sessions unchanged.
- **Synthetic test (rule 10):** a data set with a known answer (e.g. 40 Tools clicks, 12 saves, 7 shares on 5 devices)
  through track → stored rows → panel endpoint → page on a throwaway backend, before the section ships.
- **Switch named on the panel:** `letters_enabled`.

## Risks

1. **Room version collision.** v9 is claimed here; any other branch that bumps to 9 must rebase onto this (checked
   2026-12-04: every branch is at 8).
2. **Purge silenced for letter writers** (above) — intended until sync.
3. **Bundle size** grows with the letter component (tens of KB) and, later, an Urdu font (≈ 1 MB).
4. **Translate quality** for a legal-sounding letter; mitigated by never translating names/refs/blanks.
5. **Pagination in a WebView** depends on fonts being loaded before measuring (`document.fonts.ready`).
6. **Free-form text in analytics** — prevented by param allow-list (no text in any param).

## Questions the owner must still decide

1. Sync letters to the account (phase 2: a backend deploy) — and should letters ever get a share **link** (`/l/{token}`)
   like invoices, or only PDF/print?
2. Does "Send Letter" for free users pass through the same ad-or-Premium step as invoice Send (the default copies
   Invoice Created exactly), or straight to share?
3. The six ready texts: are English + Urdu enough at first, with other languages falling back to English text inside a
   translated interface?
4. Photo / upload of a signature or stamp with background removal (5c "new"): phase 1b as planned?
