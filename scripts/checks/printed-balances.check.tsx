/**
 * The printed totals box with a previous balance and an advance (owner, 2026-12-22).
 *
 * Run: node scripts/checks/run-printed-balances-check.mjs
 *
 * The six cases of the approved mockup, on invoice Rs290,000.00 of the client Apptrick, drawn through each of the ways a document
 * is drawn (the bare document, the paged A4 frame of the offline bundle and /embed/render, and the share page's viewer), and
 * through every new design (TemplateDocument, which carries its own totals):
 *
 *   1  no previous, received 290,000  -> the seven rows as ever, PAID
 *   2  no previous, received 100,000  -> paid 100,000, balance due 190,000
 *   3  no previous, received 295,000  -> paid 295,000, ADVANCE (CREDIT) 5,000, no BALANCE DUE row
 *   4  previous 5,000, received 295,000 -> PREVIOUS BALANCE 5,000 between TOTAL and AMOUNT PAID, paid 295,000, balance due 0
 *   5  previous 5,000, received 100,000 -> balance due 195,000
 *   6  previous 5,000, received 500,000 -> PREVIOUS BALANCE 5,000, paid 500,000, ADVANCE (CREDIT) 205,000
 *
 * Plus: a snapshot with neither field is the same markup as one that says 0 (so an old shared link is as it was; the English
 * golden pins the rest), an estimate never grows either row, and every language has both labels.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { A4PagedFrame } from "@/components/invoice/A4PagedFrame";
import { InvoiceDocument } from "@/components/invoice/InvoiceDocument";
import { SharedInvoiceViewer } from "@/components/shared-invoice/SharedInvoiceViewer";
import type { InvoiceRenderData } from "@/lib/data";
import { DOCUMENT_LANGUAGES, writtenLabelsFor } from "@/lib/document-language";
import { LABEL_TRANSLATIONS } from "@/lib/invoice-labels-i18n";
import { RENDERABLE } from "@/lib/invoice-templates/catalogue";
import { FIXTURES } from "./french-invoice.fixtures";

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail?: string) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n      ${detail}` : ""}`);
  }
}

function text(html: string): string {
  return html.replace(/<!-- -->/g, "").replace(/<[^>]*>/g, "\n").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\n+/g, "\n");
}

type Case = { name: string; previous: number; received: number; paid: number; balance: number; advance: number; stamp: boolean };
const CASES: Case[] = [
  { name: "1 no previous, received 290,000", previous: 0, received: 290000, paid: 290000, balance: 0, advance: 0, stamp: true },
  { name: "2 no previous, received 100,000", previous: 0, received: 100000, paid: 100000, balance: 190000, advance: 0, stamp: false },
  { name: "3 no previous, received 295,000", previous: 0, received: 295000, paid: 295000, balance: 0, advance: 5000, stamp: true },
  { name: "4 previous 5,000, received 295,000", previous: 5000, received: 295000, paid: 295000, balance: 0, advance: 0, stamp: true },
  { name: "5 previous 5,000, received 100,000", previous: 5000, received: 100000, paid: 100000, balance: 195000, advance: 0, stamp: false },
  { name: "6 previous 5,000, received 500,000", previous: 5000, received: 500000, paid: 500000, balance: 0, advance: 205000, stamp: true },
];

/** The snapshot the app writes: only the fields that differ from the plain document are present. */
function snapshot(c: Case, extra: Partial<InvoiceRenderData> = {}): InvoiceRenderData {
  return {
    ...FIXTURES.noTax,
    currency: "Rs",
    subtotal: 290000,
    discountAmount: 0,
    taxAmount: 0,
    shippingCost: 0,
    total: 290000,
    items: [{ sn: 1, name: "Google Ads", quantity: 58, unitPrice: 5000, discountValue: 0, discountType: "FLAT", taxRate: 0, amount: 290000 }],
    amountPaid: c.paid,
    balanceDue: c.balance,
    paymentStatus: c.stamp ? "PAID" : c.paid > 0 ? "PARTIALLY_PAID" : "UNPAID",
    ...(c.previous > 0 ? { previousBalance: c.previous } : {}),
    ...(c.advance > 0 ? { advanceCredit: c.advance } : {}),
    language: null,
    templateKey: null,
    ...extra,
  } as InvoiceRenderData;
}

const money = (n: number) => "Rs" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const views: Record<string, (d: InvoiceRenderData) => string> = {
  document: (d) => renderToStaticMarkup(<InvoiceDocument data={d} qrDataUrl="/qr.jpg" />),
  paged: (d) => renderToStaticMarkup(<A4PagedFrame data={d} qrDataUrl="/qr.jpg" />),
  share: (d) => renderToStaticMarkup(<SharedInvoiceViewer data={d} qrDataUrl="/qr.jpg" />),
};

/** The labels of the totals box, in the order they are printed (every label that is one of the ten the box can carry). */
function totalsOrder(t: string): string[] {
  const words = ["TOTAL", "PREVIOUS BALANCE", "AMOUNT PAID", "BALANCE DUE", "ADVANCE (CREDIT)"];
  const from = t.indexOf("SHIPPING");
  const lines = t.slice(from).split("\n");
  const found = lines.filter((l) => words.includes(l));
  // The paged frame draws the totals twice (one copy to measure, one to show): the same rows, twice over.
  const half = found.length / 2;
  return Number.isInteger(half) && JSON.stringify(found.slice(0, half)) === JSON.stringify(found.slice(half)) ? found.slice(0, half) : found;
}

function expectBox(prefix: string, t: string, c: Case) {
  const order = totalsOrder(t);
  const want = ["TOTAL", ...(c.previous > 0 ? ["PREVIOUS BALANCE"] : []), "AMOUNT PAID", c.advance > 0 ? "ADVANCE (CREDIT)" : "BALANCE DUE"];
  check(`${prefix}: rows ${want.join(" / ")}`, JSON.stringify(order) === JSON.stringify(want), JSON.stringify(order));
  const after = (label: string) => {
    const at = t.indexOf(`\n${label}\n`, t.indexOf("SHIPPING"));
    return at < 0 ? "" : t.slice(at + label.length + 2).split("\n")[0];
  };
  check(`${prefix}: TOTAL ${money(290000)}`, after("TOTAL") === money(290000), after("TOTAL"));
  check(`${prefix}: AMOUNT PAID ${money(c.paid)}`, after("AMOUNT PAID") === money(c.paid), after("AMOUNT PAID"));
  if (c.previous > 0) check(`${prefix}: PREVIOUS BALANCE ${money(c.previous)}`, after("PREVIOUS BALANCE") === money(c.previous), after("PREVIOUS BALANCE"));
  if (c.advance > 0) {
    check(`${prefix}: ADVANCE (CREDIT) ${money(c.advance)}`, after("ADVANCE (CREDIT)") === money(c.advance), after("ADVANCE (CREDIT)"));
    check(`${prefix}: no BALANCE DUE row`, !t.includes("BALANCE DUE"));
  } else {
    check(`${prefix}: BALANCE DUE ${money(c.balance)}`, after("BALANCE DUE") === money(c.balance), after("BALANCE DUE"));
  }
}

for (const c of CASES) {
  for (const [view, render] of Object.entries(views)) {
    expectBox(`${c.name} / ${view}`, text(render(snapshot(c))), c);
  }
}

// The previous balance sits between TOTAL and AMOUNT PAID in the markup too (the legacy document).
{
  const html = views.document(snapshot(CASES[3]));
  const at = (w: string) => html.indexOf(w);
  check("legacy: PREVIOUS BALANCE is after TOTAL and before AMOUNT PAID", at(">TOTAL<") < at(">PREVIOUS BALANCE<") && at(">PREVIOUS BALANCE<") < at(">AMOUNT PAID<"));
  check("legacy: the previous row is the pale yellow one of the mockup", html.includes("#fff3c4"));
  const adv = views.document(snapshot(CASES[2]));
  check("legacy: the advance row is the green one of the mockup", adv.includes("#e3f7e8") && adv.includes("#0a6b2b"));
}

// A snapshot with neither field draws what it always drew: absent, null and 0 are the same markup.
for (const c of [CASES[0], CASES[1]]) {
  for (const [view, render] of Object.entries(views)) {
    const plain = render(snapshot(c));
    const nulls = render(snapshot(c, { previousBalance: null, advanceCredit: null }));
    const zeros = render(snapshot(c, { previousBalance: 0, advanceCredit: 0 }));
    check(`${c.name} / ${view}: absent, null and 0 draw the same`, plain === nulls && plain === zeros);
    check(`${c.name} / ${view}: no PREVIOUS BALANCE, no ADVANCE`, !plain.includes("PREVIOUS BALANCE") && !plain.includes("ADVANCE (CREDIT)"));
  }
}

// An older snapshot that was overpaid by the plain rule (negative balance, no advance field) still prints BALANCE DUE in brackets.
{
  const old = snapshot(CASES[2], {});
  const t = text(views.document({ ...old, advanceCredit: undefined, amountPaid: 295000, balanceDue: -5000 }));
  check("an older overpaid snapshot keeps BALANCE DUE in brackets", /BALANCE DUE\nRs\(5,000\.00\)/.test(t) && !t.includes("ADVANCE (CREDIT)"), t.slice(t.indexOf("BALANCE DUE") - 10, t.indexOf("BALANCE DUE") + 40));
}

// An estimate never grows either row, whatever the snapshot says.
{
  const est = text(views.document({ ...(FIXTURES.estimate as InvoiceRenderData), previousBalance: 5000, advanceCredit: 5000 }));
  check("an estimate shows neither PREVIOUS BALANCE nor ADVANCE (CREDIT)", !est.includes("PREVIOUS BALANCE") && !est.includes("ADVANCE (CREDIT)"));
}

// The new designs carry their own totals: every one of them shows the same rows in the same order.
for (const entry of RENDERABLE.filter((e) => !e.id.startsWith("legacy-"))) {
  for (const c of CASES) {
    const html = renderToStaticMarkup(<InvoiceDocument data={snapshot(c, { templateKey: entry.id })} qrDataUrl="/qr.jpg" />);
    const t = text(html);
    const rows = [...html.matchAll(/data-total-row="([a-z]+)"/g)].map((m) => m[1]);
    const want = ["subtotal", "total", ...(c.previous > 0 ? ["previous"] : []), "paid", c.advance > 0 ? "advance" : "balance"];
    // A design that draws no discount / tax / shipping row when they are zero: compare only the rows from TOTAL on.
    const from = rows.indexOf("total");
    const got = from >= 0 ? rows.slice(from) : rows;
    check(`design ${entry.id} / ${c.name}: rows from total are ${want.slice(1).join(",")}`, JSON.stringify(got) === JSON.stringify(want.slice(1)), JSON.stringify(rows));
    check(`design ${entry.id} / ${c.name}: ${c.advance > 0 ? "ADVANCE (CREDIT)" : "BALANCE DUE"} is named`, t.includes(c.advance > 0 ? "ADVANCE (CREDIT)" : "BALANCE DUE") || t.includes(c.advance > 0 ? "advance (credit)" : "balance due"));
    if (c.previous > 0) check(`design ${entry.id} / ${c.name}: PREVIOUS BALANCE ${money(c.previous)} is printed`, t.toLowerCase().includes("previous balance") && t.includes(money(c.previous)));
    if (c.advance > 0) check(`design ${entry.id} / ${c.name}: no BALANCE DUE row`, !got.includes("balance"));
  }
}

// Every language carries both labels, hand-written (never the English words in a language that has a set of its own).
const ENGLISH = { previousBalance: "PREVIOUS BALANCE", advanceCredit: "ADVANCE (CREDIT)" };
for (const lang of DOCUMENT_LANGUAGES) {
  if (lang === "en") continue;
  const labels = writtenLabelsFor(lang, "INVOICE");
  for (const k of ["previousBalance", "advanceCredit"] as const) {
    check(`${lang}: ${k} is written`, !!labels[k] && labels[k].trim().length > 1 && labels[k] !== ENGLISH[k], labels[k]);
  }
  const t = text(renderToStaticMarkup(<InvoiceDocument data={snapshot(CASES[5], { language: lang })} qrDataUrl="/qr.jpg" />));
  check(`${lang}: the document prints ${labels.previousBalance}`, t.includes(labels.previousBalance));
  check(`${lang}: the document prints ${labels.advanceCredit}`, t.includes(labels.advanceCredit));
}
for (const [lang, row] of Object.entries(LABEL_TRANSLATIONS)) {
  for (const k of ["previousBalance", "advanceCredit"] as const) {
    check(`table ${lang}: ${k} is there and is not the English`, !!row[k] && row[k] !== ENGLISH[k], row[k]);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
