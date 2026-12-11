/**
 * The Terms & Conditions and Payment Instructions a saved invoice prints, from the sync pull's own rows —
 * the same text the app puts on it. Until 2026-12-11 the signed-in web view sent null for both, so an
 * invoice carrying them showed neither there, while its share link and the app did.
 *
 * Which blocks the template shows is not decided here: that is `templateLook`'s toggles.
 */
export interface PulledTerms {
  id: string;
  description?: string | null;
}

export interface PulledPaymentInstruction {
  id: string;
  method?: string | null;
  fieldsJson?: string | null;
}

export interface DocumentTexts {
  terms: string | null;
  paymentInstructions: string | null;
}

// The app's two examples ship inside it and are not sent to the server (TermsSeeder.kt,
// PaymentInstructionSeeder.kt), so the web keeps the same words under the same ids. A pulled row wins.
const EXAMPLE_TERMS: PulledTerms = {
  id: "00000000-0000-0000-0005-000000000001",
  description:
    "Payment is due within 30 days from the invoice date.\n\nPlease include the invoice number with your payment. These terms are an example and can be customized for your business.",
};
const EXAMPLE_BANK: PulledPaymentInstruction = {
  id: "00000000-0000-0000-0006-000000000001",
  method: "Bank Transfer (Example)",
  fieldsJson: JSON.stringify({
    bank_name: "Example Bank",
    account_name: "Your Business Name",
    account_number: "XXXXXXXXXX",
    reference_note: "Use invoice number as payment reference",
  }),
};

/** A stored field key → its label on a document (the app's PAYMENT_FIELD_LABELS, PaymentFieldWords.kt). */
const FIELD_LABELS: Record<string, string> = {
  bank_name: "Bank Name",
  account_no: "Account Number",
  account_number: "Account Number",
  account_holder: "Account Holder Name",
  account_name: "Account Holder Name",
  iban: "IBAN",
  swift: "SWIFT Code",
  routing_number: "Routing/SWIFT Code",
  reference: "Reference",
  reference_note: "Reference",
  card_type: "Card Type",
  card_number: "Card Number",
  card_holder: "Card Holder Name",
  expiry_date: "Expiry Date",
  last4: "Last 4 Digits",
  paypal_email: "PayPal Email",
  stripe_email: "Stripe Email",
  stripe_account: "Stripe Account ID",
  payment_intent_id: "Payment Intent ID",
  customer_id: "Customer ID",
  charge_id: "Charge ID",
  cheque_no: "Cheque Number",
  check_number: "Check Number",
  payee_name: "Payee Name",
  date: "Date",
  wallet_name: "Wallet Name",
  wallet_provider: "Wallet Provider",
  wallet_number: "Wallet Number",
  phone_number: "Phone Number",
  wallet_address: "Wallet Address",
  crypto_currency: "Cryptocurrency",
  crypto_type: "Cryptocurrency Type",
  network: "Network",
  transaction_id: "Transaction ID",
  transaction_ref: "Transaction Reference",
  transaction_hash: "Transaction Hash",
  description: "Description",
  notes: "Notes",
};

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The app's `PaymentInstruction.documentBody` in English, which is the language this view is written in:
 * one "Label: value" line per filled field, or the method's own name when it has none (Cash).
 */
export function paymentBody(p: PulledPaymentInstruction): string | null {
  let fields: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(p.fieldsJson || "{}");
    if (parsed && typeof parsed === "object") fields = parsed as Record<string, unknown>;
  } catch {
    // Fields that cannot be read are no fields: the method's name still goes on the invoice.
  }
  const lines = Object.entries(fields)
    .filter((e): e is [string, string] => typeof e[1] === "string" && e[1].trim() !== "")
    .map(([key, value]) => `${FIELD_LABELS[key] ?? upperFirst(key.replace(/_/g, " ").trim())}: ${value}`)
    .join("\n")
    .trimEnd();
  if (lines) return lines;
  const name = (p.method ?? "").trim().replace(/_/g, " ").toLowerCase().split(" ").filter(Boolean).map(upperFirst).join(" ");
  return name ? `Payment method: ${name}` : null;
}

/**
 * The texts of the invoice that names `termsId` and `paymentInstructionId`. A row deleted since is still
 * the invoice's own — the pull sends it while a document names it — so it is read like any other.
 */
export function documentTexts(
  ids: { termsId?: string | null; paymentInstructionId?: string | null },
  terms: readonly PulledTerms[] | null | undefined,
  paymentInstructions: readonly PulledPaymentInstruction[] | null | undefined,
): DocumentTexts {
  const find = <T extends { id: string }>(rows: readonly T[] | null | undefined, id: string | null | undefined, example: T) =>
    id ? (rows ?? []).find((r) => r.id === id) ?? (id === example.id ? example : null) : null;
  const term = find(terms, ids.termsId, EXAMPLE_TERMS);
  const payment = find(paymentInstructions, ids.paymentInstructionId, EXAMPLE_BANK);
  return {
    terms: term?.description?.trim() ? term.description : null,
    paymentInstructions: payment ? paymentBody(payment) : null,
  };
}
