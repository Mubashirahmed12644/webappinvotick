# Urdu glossary — Invotick (interface and invoice)

**Status:** first version, 2026-12-03, written before any Urdu string. The app interface (`values-ur`) uses it; the
invoice-label work (`InvoiceLabelTranslations.kt`, web `invoice-labels-ur.ts`) should use the SAME words so the screen
and the paper never disagree. The owner (native speaker) reviews it; when he changes a word here, both sides change.

**Readers:** Pakistani small businesses: shops, wholesalers, contractors, freelancers. **Register:** the Urdu people
write on a *kacha bill*, in a *khata*, and see on their phones (WhatsApp/Android Urdu), not literary or Sanskritized
Hindi-Urdu, and not word-for-word Google. **Rule of thumb:** where an English loanword is what people really say
(انوائس، ٹیکس، ڈسکاؤنٹ، ایڈوانس، ڈرافٹ), use it, spelled the Pakistani way; where a real Urdu word is common in trade
(وصول، بقایا، ادائیگی، رقم، کھاتہ، گاہک، رسید، مہر، دستخط), use it.

**Fixed rules**
- **Digits are Latin (0–9)** everywhere: amounts, invoice numbers, dates, phone numbers, percentages, as Pakistani
  printed invoices use. No Urdu/Arabic-Indic digits (۰۱۲۳).
- **Money, currency codes, invoice numbers and dates stay as the app formats them** (`Rs 1,250.00`, `INV-0042`).
- **"Invotick" is never translated** and stays in Latin letters.
- **Short UI text** (owner rule: signs, short words). Buttons are one or two words: `محفوظ کریں`, `شیئر`, `حذف کریں`.
- **Polite imperative with آپ** (`کریں`), never `کرو` / `کر`.
- **Placeholders** (`%1$s`, `%d`) kept exactly; every placeholder inside a bidi isolate (U+2068 … U+2069), a sentence
  that starts with one gets a right-to-left mark (U+200F) first — the same machinery as Arabic and Persian.
- **Punctuation:** Urdu full stop `۔`, Urdu comma `،`, Urdu question mark `؟`. A colon stays `:`.
- **Plurals:** Urdu counts like English (CLDR: one = 1, other). `1 انوائس` / `5 انوائسز`.
- **Dates in screens:** `5 جنوری 2026`; numeric `05/01/2026` (day first, as Pakistan writes it).

## Core terms

| English | Urdu | Why |
|---|---|---|
| Invoice / Invoices | **انوائس / انوائسز** | What businesses say for a formal invoice. **بل** is kept for bills and expenses (utility bill, purchase bill) so the two never blur. |
| Estimate / Quotation | **کوٹیشن** | Pakistani traders and contractors ask for a "کوٹیشن", not a تخمینہ (literary) or "estimate". |
| Qty / Quantity | **تعداد** | A count of pieces. **مقدار** means an amount of weight/volume, and "QTY" left in Latin means nothing to a reader. The owner's own example. |
| Rate | **ریٹ** | The bazaar word for a unit rate ("ریٹ کیا ہے؟"). |
| Price / Unit price | **قیمت / فی یونٹ قیمت** | Real Urdu, universally read. |
| Amount | **رقم** | Real Urdu, used on every cheque and receipt. |
| Subtotal | **سب ٹوٹل** | What is printed on Pakistani bills; ذیلی میزان is literary. |
| Total | **کل رقم** (label) · **کل** (before a noun: کل انوائسز) | کل رقم is what Urdu receipts print; short کل where space is tight. |
| Tax | **ٹیکس** | Loanword everyone uses. |
| GST / Sales tax / VAT | **جی ایس ٹی / سیلز ٹیکس / ویٹ** | Pakistan says GST / sales tax; spelled as said. |
| Discount | **ڈسکاؤنٹ** | What shops say and print; رعایت is understood but less used on bills. |
| Shipping | **ترسیل** | Delivery charge; "ڈیلیوری" also understood, ترسیل is short and correct. |
| Balance (ledger running balance) | **بقایا** | The khata word: what is still owed. |
| Balance due | **بقایا رقم** | Same word, as a money label. |
| Amount paid | **ادا شدہ رقم** | |
| Paid / Unpaid / Partially paid | **ادا شدہ / غیر ادا شدہ / جزوی ادا** | Clear status words; جزوی ادا is short enough for a chip. |
| Overdue | **زائد المیعاد** | The word Pakistani banks and bills use for "past the due date". Native check: some may prefer "تاخیر" or "لیٹ". |
| Due date | **آخری تاریخ** | "Last date" is what Pakistani bills print (آخری تاریخ ادائیگی). |
| Issue date / Date | **تاریخ اجرا / تاریخ** | |
| Draft | **ڈرافٹ** | What people say; مسودہ is literary. |
| Sent | **بھیجی گئی** | Agrees with انوائس (feminine). |
| Client / Customer | **گاہک** (pl. گاہک، گاہکوں) | The everyday trade word for both; one word for both, so the app never looks like it has two kinds. |
| Business | **کاروبار** | |
| Ledger / Ledgers | **کھاتہ / کھاتے** | Every shopkeeper keeps a کھاتہ; "لیجر" only accountants say. |
| Billed / Received / Balance (ledger columns) | **بل / وصول / بقایا** | The three khata columns as a shopkeeper reads them. |
| Debit / Credit | **بنام / جمع** | The traditional khata pair (bahi-khata). Native check. |
| Advance (payment) | **ایڈوانس** | What people say ("ایڈوانس دیا"). |
| Payment / Payments | **ادائیگی / ادائیگیاں** | |
| Receive payment | **رقم وصول کریں** | |
| Received (money) | **وصول شدہ** | |
| Receipt | **رسید** | |
| Payment method | **ادائیگی کا طریقہ** | |
| Cash / Bank transfer / Cheque / Card | **نقد / بینک ٹرانسفر / چیک / کارڈ** | |
| Item / Items | **آئٹم / آئٹمز** | Printed on Pakistani invoices; چیز is too vague for a product line. |
| Unit | **یونٹ** | |
| Description | **تفصیل** | |
| Notes | **نوٹس** | Loanword in use; ملاحظات is Arabic-literary. |
| Terms (and conditions) | **شرائط** (شرائط و ضوابط) | |
| Signature / Sign | **دستخط / دستخط کریں** | |
| Stamp | **مہر** | |
| Letter | **خط** | |
| Expense / Expenses | **خرچہ / اخراجات** | |
| Category | **قسم** | |
| Currency | **کرنسی** | |
| Template | **ٹیمپلیٹ** | |
| Statement (of a ledger) | **کھاتے کی تفصیل** | |
| Dashboard | **ڈیش بورڈ** | |
| Tools | **ٹولز** | |
| Premium | **پریمیم** | Brand-like; kept as said. |
| Free | **مفت** | |
| Subscription | **سبسکرپشن** | |
| Guest | **مہمان** | |
| Account | **اکاؤنٹ** | |
| Sign in / Sign out / Sign up | **لاگ اِن / لاگ آؤٹ / سائن اَپ** | What every Pakistani app says. |
| Password / Email / Phone | **پاس ورڈ / ای میل / فون** | |
| Profile | **پروفائل** | |
| Settings | **ترتیبات** | Android's own Urdu word. |
| Language | **زبان** | |
| Sync | **سنک** | Owner's own word. |

## Actions (buttons)

| English | Urdu | Why |
|---|---|---|
| Save | **محفوظ کریں** | Android/WhatsApp Urdu. |
| Cancel | **منسوخ کریں** | Standard; short. |
| Delete | **حذف کریں** | Android/WhatsApp Urdu. |
| Edit | **ترمیم کریں** | |
| Add | **شامل کریں** | |
| Done | **ہو گیا** | |
| OK | **ٹھیک ہے** | |
| Undo | **واپس لیں** | Plain words; کالعدم is legal-formal. |
| Search | **تلاش کریں** · field hint **تلاش** | |
| Filter | **فلٹر** | |
| Sort | **ترتیب** | |
| Share | **شیئر کریں** | What people say; بانٹیں is wrong register. |
| Print | **پرنٹ کریں** | |
| Download | **ڈاؤن لوڈ** | |
| Preview | **پیش منظر** | Android's Urdu word. |
| Send | **بھیجیں** | |
| Continue / Next / Back | **جاری رکھیں / آگے / واپس** | |
| Retry / Try again | **دوبارہ کوشش کریں** | |
| Close | **بند کریں** | |
| Select / Choose | **منتخب کریں** | |
| Copy | **کاپی کریں** | |
| Upgrade | **اپ گریڈ کریں** | |

## Sentences

- "Couldn't save this invoice. Please try again." → **یہ انوائس محفوظ نہیں ہو سکی۔ دوبارہ کوشش کریں۔** (gender agrees:
  انوائس / رسید / رقم / مہر feminine; کھاتہ / گاہک / آئٹم / ٹیکس / کاروبار masculine.)
- "%d days ago" → **%d دن پہلے**; "Today" **آج**, "Yesterday" **کل** (context makes it past).

## Questions for the owner (native check, first)
1. **کوٹیشن** for Estimate (not تخمینہ / اسٹیمیٹ)?
2. **گاہک** for both Client and Customer (not کلائنٹ)?
3. **زائد المیعاد** for Overdue — or **لیٹ** / **تاخیر**?
4. **ڈسکاؤنٹ** (not رعایت) and **سب ٹوٹل / کل رقم**?
5. **بنام / جمع** for Debit / Credit in the khata, and **بل / وصول / بقایا** for the three ledger columns?
6. **حذف کریں** vs **ڈیلیٹ کریں**; **محفوظ کریں** vs **سیو کریں**.

## Owner decisions

- 2026-12-04: **Client and Customer are both گاہک.** One word, so the app never looks as if it has two kinds of people. (Owner: "gahak hi rakho"). No code change: this is what the interface and the invoice labels already use.
