import type { InvoiceLabels } from "./invoice-labels";

/**
 * The invoice's labels in Urdu, written by hand (decision 0245). Never a machine translation, and never English
 * spelt in Urdu letters where Urdu has a word a shopkeeper already prints ("QTY" is تعداد, not "کیو ٹی وائی").
 *
 * The register is a Pakistani bill book and a small business's printed invoice, not a dictionary and not Hindi
 * written in Urdu script. The document is drawn right to left (`documentDir`), with every figure, date, phone number
 * and invoice number isolated so it keeps its own left-to-right order — the Arabic and Persian machinery.
 *
 *  - **انوائس** / **کوٹیشن** (invoice / estimate): the words a Pakistani business uses for both papers. "بل" is what a
 *    shop counter says, but it is also every utility bill; "تخمینہ" is an engineer's cost estimate, not the quotation
 *    a client receives.
 *  - **منجانب** / **بنام** for the two parties: "from" and "in the name of", the pair printed on Pakistani bills,
 *    receipts and cheque-style forms. Shorter and more natural than "فروخت کنندہ" / "خریدار".
 *  - **تعداد** for Qty: the column heading of a Pakistani bill book (نمبر شمار · تفصیل · تعداد · ریٹ · رقم). "مقدار"
 *    reads as a measured amount (kilos, litres) and sounds formal; "عدد" is a counting word ("10 عدد"), not a heading.
 *  - **ریٹ** for a line's price: what traders say and print. "نرخ" is correct but bookish; "قیمت" is also the line's
 *    total price, the ambiguity a rate column must not have.
 *  - **ڈسکاؤنٹ** for discount and **سب ٹوٹل** for the subtotal: what Pakistani shops say and print, and the words the
 *    app's own Urdu interface uses (`docs/localization/urdu-glossary.md`), so the screen and the paper agree. **ٹیکس**
 *    for tax (the seller's own tax name, GST / sales tax, is printed on each line), **کل رقم** for the total,
 *    **ادا شدہ رقم** / **بقایا رقم** for paid / balance — the words of a Pakistani receipt.
 *  - **آخری تاریخ ادائیگی** for the due date: the line every Pakistani utility bill prints, so nobody misreads it.
 *  - **نوٹ**, not the glossary's "نوٹس": as a heading on a document sent to a client, "نوٹس" reads as a notice (a legal
 *    or warning notice). The interface may keep "نوٹس" for its list of notes; the paper says "نوٹ".
 *  - Western digits and the app's own `Rs1,234.50`: that is how Pakistani invoices print figures. Dates are numeric,
 *    day first, `29/09/2026`, as Pakistan writes them.
 *  - The brand name **Invotick** is never translated or cut.
 *
 * Keys are exactly `InvoiceLabels` minus the French-only `totalWithTax`.
 */
export const UR_LABELS: Required<Omit<InvoiceLabels, "totalWithTax">> = {
  invoice: "انوائس",
  from: "منجانب",
  billTo: "بنام",
  invoiceDetails: "انوائس کی تفصیل",
  invoiceNo: "انوائس نمبر",
  issueDate: "تاریخ اجرا",
  dueDate: "آخری تاریخ ادائیگی",
  poNo: "پرچیز آرڈر نمبر",
  phone: "فون",
  email: "ای میل",
  colSn: "نمبر",
  colDescription: "تفصیل",
  colQty: "تعداد",
  colPrice: "ریٹ",
  colDisc: "ڈسکاؤنٹ",
  colTax: "ٹیکس",
  colAmount: "رقم",
  subTotal: "سب ٹوٹل",
  discount: "ڈسکاؤنٹ",
  tax: "ٹیکس",
  shipping: "ترسیل",
  total: "کل رقم",
  amountPaid: "وصول شدہ",
  balanceDue: "بقایا رقم",
  previousBalance: "سابقہ بقایا رقم",
  advanceCredit: "ایڈوانس (کریڈٹ)",
  advanceUsed: "بطور ایڈوانس وصول",
  notes: "نوٹ",
  terms: "شرائط و ضوابط",
  paymentInstructions: "ادائیگی کی تفصیل",
  scanToPay: "ادائیگی کے لیے اسکین کریں",
  paymentMethod: "ادائیگی کا طریقہ",
  thankYou: "شکریہ!",
  thankYouNote: "آپ کے ساتھ کام کر کے خوشی ہوئی۔",
  paidInFull: "مکمل ادا شدہ",
  authorizedSignature: "دستخط",
  footerGenerated: "یہ انوائس Invotick سے بنائی گئی",
  footerTagline: "سیکنڈوں میں عمدہ انوائس بنائیں",
  footerScan: "Invotick ڈاؤن لوڈ کرنے کے لیے اسکین کریں",
  footerContact: "رابطہ کریں",
  remarks: "ریمارکس",
};

/** Only what an estimate says differently — merged over [UR_LABELS]. */
export const UR_ESTIMATE_LABELS: Partial<InvoiceLabels> = {
  invoice: "کوٹیشن",
  invoiceDetails: "کوٹیشن کی تفصیل",
  invoiceNo: "کوٹیشن نمبر",
  dueDate: "کارآمد تا",
  footerGenerated: "یہ کوٹیشن Invotick سے بنائی گئی",
};
