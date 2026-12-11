import test from "node:test";
import assert from "node:assert/strict";
import { documentTexts, paymentBody } from "./document-texts.ts";

const terms = [{ id: "t1", description: "Net 14.\nNo returns." }, { id: "blank", description: "  " }];
const pays = [{ id: "p1", method: "BANK_TRANSFER", fieldsJson: '{"bank_name":"Demo Bank","iban":"","swift":" ","branch_code":"42"}' }];

test("an invoice prints the terms and payment instructions it names", () => {
  assert.deepEqual(documentTexts({ termsId: "t1", paymentInstructionId: "p1" }, terms, pays), {
    terms: "Net 14.\nNo returns.",
    paymentInstructions: "Bank Name: Demo Bank\nBranch code: 42",
  });
});

test("nothing named, or a row that is not there, prints nothing", () => {
  const none = { terms: null, paymentInstructions: null };
  assert.deepEqual(documentTexts({}, terms, pays), none);
  assert.deepEqual(documentTexts({ termsId: "gone", paymentInstructionId: "gone" }, terms, pays), none);
  assert.deepEqual(documentTexts({ termsId: "blank" }, terms, null), none);
});

test("the app's two examples are known without being pulled, and a pulled row wins", () => {
  const ids = { termsId: "00000000-0000-0000-0005-000000000001", paymentInstructionId: "00000000-0000-0000-0006-000000000001" };
  const out = documentTexts(ids, null, null);
  assert.match(out.terms!, /^Payment is due within 30 days/);
  assert.match(out.paymentInstructions!, /^Bank Name: Example Bank\n/);
  assert.equal(documentTexts(ids, [{ id: ids.termsId, description: "Mine" }], null).terms, "Mine");
});

test("a method with no fields says its own name", () => {
  assert.equal(paymentBody({ id: "c", method: "CASH", fieldsJson: "{}" }), "Payment method: Cash");
  assert.equal(paymentBody({ id: "w", method: "MOBILE_WALLET", fieldsJson: "not json" }), "Payment method: Mobile Wallet");
  assert.equal(paymentBody({ id: "x", method: null, fieldsJson: "{}" }), null);
});
