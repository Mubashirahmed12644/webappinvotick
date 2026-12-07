/**
 * An invoice's Remarks (its `notes`): near the top, in the place the document asks for, never cut, and nowhere on a
 * document that has none. Estimates and the free tool keep the "Notes" block under the totals.
 *
 * Run: node scripts/checks/run-remarks-check.mjs
 */
import { renderToStaticMarkup } from "react-dom/server";
import { InvoiceDocument } from "@/components/invoice/InvoiceDocument";
import { toRenderData } from "@/lib/free-invoice/adapter";
import type { InvoiceRenderData } from "@/lib/data";

let failed = 0;
const check = (name: string, ok: boolean) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
};

const text = "Delivery at Gate No. 2.\n" + "x".repeat(300) + " END";
const doc: InvoiceRenderData = {
  id: "r", invoiceNumber: "INV-1", invoiceDate: "2026-12-07", status: "SENT", currency: "Rs",
  subtotal: 10, discountAmount: 0, taxAmount: 0, shippingCost: 0, total: 10, notes: text,
  color: "#0D4DC0", toggles: { sender: true, receiver: true, items: true, total: true, notes: true },
  business: { name: "Blue Cedar" }, client: { id: "c", name: "Hillview", emailAddress: "a@b.example" },
  backgroundOpacity: 1, items: [{ sn: 1, name: "Fan", quantity: 1, unitPrice: 10, discountValue: 0, taxRate: 0, amount: 10 }],
};
const render = (d: InvoiceRenderData) => renderToStaticMarkup(<InvoiceDocument data={d} />);
const at = (html: string) => ({ remarks: html.indexOf("data-remarks"), table: html.indexOf("<table"), email: html.indexOf("a@b.example"), details: html.indexOf("Invoice Details") });

for (const position of [undefined, "full_width", "something-newer"]) {
  const p = at(render({ ...doc, remarksPosition: position }));
  check(`${position ?? "no position"}: after Invoice Details and before the items`, p.remarks > p.details && p.remarks < p.table);
}
const below = at(render({ ...doc, remarksPosition: "below_bill_to" }));
check("below_bill_to: inside Bill To, before Invoice Details", below.remarks > below.email && below.remarks < below.details);
const noColumn = at(render({ ...doc, remarksPosition: "below_bill_to", toggles: { ...doc.toggles, receiver: false } }));
check("below_bill_to with Bill To switched off: still drawn, above the items", noColumn.remarks > 0 && noColumn.remarks < noColumn.table);

const html = render(doc);
check("labelled Remarks, once, and no Notes block", html.split("Remarks: ").length === 2 && !html.includes(">Notes</p>"));
check("a text longer than the input limit is whole", html.includes("x".repeat(300) + " END"));
check("a template that hides notes does not hide an invoice's remarks", render({ ...doc, toggles: { ...doc.toggles, notes: false } }).includes("data-remarks"));
for (const empty of [null, "", "   "]) check(`nothing for ${JSON.stringify(empty)}`, !render({ ...doc, notes: empty }).includes("data-remarks"));

const estimate = render({ ...doc, documentType: "ESTIMATE" });
check("an estimate keeps its Notes under the totals", !estimate.includes("data-remarks") && estimate.includes(">Notes</p>"));
const free = render(toRenderData({ id: "f", notes: "Thanks", terms: "Net 14", items: [], currency: "USD", invoiceNumber: "1", issueDate: "2026-12-07", discountValue: "", discountType: "PERCENTAGE", taxRate: "", shippingCost: "" } as never));
check("the free tool keeps notes and terms under the totals", !free.includes("data-remarks") && free.includes(">Notes</p>"));

console.log(failed ? `\n${failed} failed` : "\nall passed");
if (failed) process.exit(1);
