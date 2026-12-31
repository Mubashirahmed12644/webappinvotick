/**
 * "Scan to pay": the business's own payment code on the document.
 *
 * Run: node scripts/checks/run-payment-qr-check.mjs
 * (bundles this file with the repo's own rolldown, then renders with react-dom/server — no DOM needed).
 *
 * Checked here: every document variant draws exactly one code and then no Invotick footer code; a document without
 * one (or with one that cannot be drawn) is untouched; the field survives the share page's own data path; every
 * printed language has the label. What a server render cannot see — the printed size, that nothing covers the code,
 * that it reads back — needs a real browser.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { create as createQr } from "qrcode";
import { InvoiceDocument } from "@/components/invoice/InvoiceDocument";
import { SharedInvoiceViewer } from "@/components/shared-invoice/SharedInvoiceViewer";
import type { InvoiceRenderData } from "@/lib/data";
import { documentLabelsFor } from "@/lib/document-language";
import { LABEL_TRANSLATIONS } from "@/lib/invoice-labels-i18n";
import { RENDERABLE } from "@/lib/invoice-templates/catalogue";
import { paymentQrArt, paymentQrModulePx, paymentQrOf, PAYMENT_QR_STYLES } from "@/lib/payment-qr";
import type { PublicSharedInvoice } from "@/lib/shared-invoice";
import { withOwnersFooterRule } from "@/lib/invotick-footer";

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail?: string) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n      ${detail}` : ""}`);
  }
}

const TEXT = "TEST-ONLY|not-an-account|0000-1111-2222";
const plain = {
  id: "qr-check",
  documentType: "INVOICE",
  invoiceNumber: "INV-1",
  invoiceDate: "01/01/2027",
  status: "SENT",
  currency: "PKR",
  subtotal: 100,
  discountAmount: 0,
  taxAmount: 0,
  shippingCost: 0,
  total: 100,
  amountPaid: 0,
  balanceDue: 100,
  color: "#0D4DC0",
  toggles: { items: true, total: true, payment: true, terms: true },
  business: { name: "Sample" },
  client: { id: "c", name: "Client" },
  backgroundOpacity: 1,
  paymentInstructions: "Bank: test",
  items: [{ sn: 1, name: "Work", quantity: 1, unitPrice: 100, discountValue: 0, discountType: "PERCENTAGE", taxRate: 0, amount: 100 }],
} as unknown as InvoiceRenderData;
const withQr = (style: string, over: Partial<InvoiceRenderData> = {}) => ({ ...plain, ...over, paymentQr: { data: TEXT, style } });

const render = (data: InvoiceRenderData) => renderToStaticMarkup(<InvoiceDocument data={data} qrDataUrl="/qr_code.jpg" />);
const codes = (html: string) => html.match(/data-payment-qr="/g)?.length ?? 0;
const promo = (html: string) => html.includes('alt="QR"') || html.includes("Scan to download");

const variants: [string, Partial<InvoiceRenderData>][] = [
  ["today's renderer", {}],
  ["estimate", { documentType: "ESTIMATE" }],
  ["no text beside it", { paymentInstructions: null }],
  ["payment and terms switched off", { toggles: { items: true, total: true, payment: false, terms: false } as InvoiceRenderData["toggles"] }],
  ["totals switched off", { toggles: { items: true, total: false } as InvoiceRenderData["toggles"] }],
  ...RENDERABLE.map((e): [string, Partial<InvoiceRenderData>] => [`template ${e.id}`, { templateKey: e.id } as Partial<InvoiceRenderData>]),
];
for (const [name, over] of variants) {
  const html = render(withQr("classic", over));
  check(`${name}: one payment code`, codes(html) === 1, `found ${codes(html)}`);
  check(`${name}: no Invotick footer code beside it`, !promo(html));
  check(`${name}: without a code nothing is drawn`, codes(render({ ...plain, ...over })) === 0);
}

// Old and unusable values leave the document exactly as it was.
const before = render(plain);
check("without a code the footer keeps Invotick's", promo(before));
check("null is today's document", render({ ...plain, paymentQr: null }) === before);
check("an empty text is today's document", render({ ...plain, paymentQr: { data: "", style: "classic" } }) === before);
check("a text too long to encode is today's document", render({ ...plain, paymentQr: { data: "x".repeat(5000), style: "classic" } }) === before);
check("an unknown style is drawn classic", render(withQr("neon")) === render(withQr("classic")));

for (const style of PAYMENT_QR_STYLES) {
  const html = render(withQr(style));
  const under = html.includes("data-payment-qr-label");
  check(`${style}: the label is said once`, html.split(">Scan to pay<").length === 2 && under === (style !== "framed"));
}

// The code is error correction Q with a 4-module quiet zone, and never under 3 cm (115 px of a 794 px A4).
const modules = createQr(TEXT, { errorCorrectionLevel: "Q" }).modules.size;
const art = paymentQrArt({ data: TEXT, style: "classic" }, "Scan to pay")!;
check("quiet zone of four modules", art.width === modules + 8 && art.height === modules + 8, `${art.width} for ${modules}`);
for (const n of [21, 41, 77, 101, 149, 177]) check(`${n} modules print at 115 px or more`, n * paymentQrModulePx(n) >= 115);

// The share page: the snapshot's field reaches the document. `withOwnersFooterRule` is the whole of the page's
// renderDataOf (lib/shared-invoice.ts, server-only, so not importable here).
const shared = { snapshot: withQr("dots"), showInvotickFooter: undefined } as unknown as PublicSharedInvoice;
const renderDataOf = (s: PublicSharedInvoice) => withOwnersFooterRule(s.snapshot, s.showInvotickFooter);
check("the field survives the share page's data path", paymentQrOf(renderDataOf(shared))?.data === TEXT);
const viewer = renderToStaticMarkup(<SharedInvoiceViewer data={renderDataOf(shared)} qrDataUrl="/qr_code.jpg" />);
check("the share page draws it", codes(viewer) >= 1 && !promo(viewer));

// The sixteen written languages draw in the document's own language; the machine table serves a receiver's
// translation (lib/translate-document.ts). Both must have the word.
for (const lang of ["fr", "pt", "es", "ar", "de", "fa", "hi", "id", "my", "nl", "pl", "sv", "th", "tr", "zh", "ur"]) {
  const word = documentLabelsFor({ language: lang }).scanToPay;
  check(`${lang}: written label`, !!word && word !== "Scan to pay", word);
}
for (const [lang, table] of Object.entries(LABEL_TRANSLATIONS)) {
  check(`${lang}: translation table label`, !!table.scanToPay && table.scanToPay !== "Scan to pay", table.scanToPay);
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
