# 0245 — The invoice can be read (and written) in Urdu

**Date:** 2026-12-03. **Owner's word:** "meaningful translation, not Google Translate pass-through: QTY must not stay QTY or be
transliterated as QTY; in Urdu it is quantity/adad etc." He reviews the Urdu himself.
**Built on:** web `feat/urdu-invoice-labels` @ `4d6af68` (from `gitlab/main` `cdc446e`, worktree `kaam/worktrees/Webinvotick-urdu-labels`);
app `feat/urdu-invoice-labels` @ `126254082` (from `feat/payment-form-v2` `7601df017`, worktree `kaam/worktrees/invoice-kmp-app-urdu-labels`).
**State:** built and tested on the Mac, **not pushed, not deployed, not released.** No Remote Config, no server touched.

## What was decided

Urdu (`ur`) joins the hand-written languages of decisions 0185/0187, the same way Persian did:

- **Web (source of truth):** `src/lib/invoice-labels-ur.ts` (invoice + estimate), registered in `document-language.ts` (`WRITTEN`,
  `dir: "rtl"`, page line `صفحہ 1 از 2`), `format.ts` (the English figure `Rs1,234.50`; dates `29/09/2026`), `translate.ts` (the share
  page's picker: `اردو`, rtl) and both label scripts (`CURATED`). The generated table `invoice-labels-i18n.ts` gains the `ur` row.
- **App:** the generated `InvoiceLabelTranslations.kt` (same row, blob-stamped), `InvoiceDocumentLanguage.URDU` (written language, rtl,
  stamp words), Urdu in both translation pickers (sender's sheet `GetLanguagesUseCase` with a Pakistan flag; the received invoice's
  `DocumentLanguage`), `INVOICE_LANGUAGES`, and the offline bundle rebuilt (Android assets + iOS resources). Web `main` builds
  byte-identical to the bundle it replaces, so Urdu is the only change in it.
- Names, addresses, figures, dates, currency and invoice numbers are never translated (0175). Only the business's own sentences go to
  the live translator; `ur` is a valid target (one live call checked: 3 of 3 sentences came back in Urdu).

## The words, and why

| Label | Urdu | Why |
|---|---|---|
| Qty | **تعداد** | The column of a Pakistani bill book. مقدار = a measured amount (kg, litres), formal; عدد = a counting word, not a heading. |
| Invoice / Estimate | **انوائس / کوٹیشن** | What businesses say. بل is also every utility bill; تخمینہ is literary. |
| From / Bill to | **منجانب / بنام** | The pair printed on Pakistani bills and forms. بنام is also the khata's debit, the same sense. |
| Rate (price column) | **ریٹ** | The bazaar word. قیمت can also mean the line's total; نرخ is bookish. |
| Amount | **رقم** | Every cheque and receipt. |
| Discount | **ڈسکاؤنٹ** | What shops print; the interface glossary's word (رعایت understood, less used). |
| Subtotal / Total | **سب ٹوٹل / کل رقم** | Printed on Pakistani bills; ذیلی کل / ذیلی میزان are literary. Glossary words. |
| Tax | **ٹیکس** | Generic: the seller's own tax name (GST, sales tax) is on each line. |
| Amount paid / Balance due | **ادا شدہ رقم / بقایا رقم** | Receipt words; بقایا is the khata word. |
| Due date | **آخری تاریخ ادائیگی** (estimate: **کارآمد تا**) | The line every Pakistani utility bill prints. |
| Notes | **نوٹ** | Differs from the glossary's نوٹس on purpose: on a client's paper, نوٹس reads as a (legal) notice. |
| Terms / Payment instructions / Signature | **شرائط و ضوابط / ادائیگی کی تفصیل / دستخط** | Standard; "instructions" on invoices are the bank details. |
| S# | **نمبر** | Short enough for the narrow first column (نمبر شمار is the long form). |
| Stamp (app) | **ادا شدہ / جزوی ادا / غیر ادا شدہ** | The glossary's status words, so the stamp and the screen agree. |
| Footer | "یہ انوائس Invotick سے بنائی گئی" | **Invotick** whole, in Latin letters (0175's brand rule). |

## Rejected

- **Machine labels for Urdu** (the table's old way for most languages): the owner's QTY example is exactly what a translator gets wrong.
- **Urdu digits (۰۱۲۳)**: Pakistani printed invoices use 0–9; a figure must read the same everywhere.
- **Bundling a Nastaliq font** (the classic Urdu look): see the open question.

## Font (owner's decision, open)

No font is bundled. Urdu falls back to the system's Arabic-script font: **Naskh** style (Noto Naskh Arabic on Android, the system Arabic
font on iPhone and Mac). The renders are readable, with no clipped letters, and table rows keep their height.
**Nastaliq** (the newspaper/signboard Urdu look) would need either `lang="ur"` on the page (Android and iPhone may then pick their
Nastaliq font, which differs between phones) or bundling Noto Nastaliq Urdu (about 0.5–1 MB added to a 1.48 MB bundle). Nastaliq is much
taller, so rows and the totals box would grow. Not done: a question for the owner.

## Notes

- **A new document follows the interface language** (0185): when the Urdu interface ships, an Urdu-interface phone's new invoices are
  written in Urdu. That is the existing rule for every written language. The owner may prefer that Pakistani sellers stay English by default.
- **Pre-existing, not changed here:** the app's own translated preview (`TranslateApi`) does not set the document's `language`, so its
  dates keep the original's format, while the share link's translation (`translateDocument`) writes them the Urdu way (`03/12/2026`). True
  for every hand-written language, not only Urdu.
- Shared links already sent keep their frozen snapshot (invariant 4); they gain the Urdu option in the picker once the web is deployed.
- Shots: `mockups/shots-urdu-invoice/` (A4 desktop, phone, estimate, a 3-page invoice).
