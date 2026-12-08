// The one place the web decides which currency an amount is in, and which sign stands in front of it.
//
// The owner's rule: a currency is read, never assumed. A document is in its own stored currency, else its client's, else
// it carries no sign at all. The business's currency only starts a new client off and labels a summary figure.
//
// This file goes into the app's offline renderer too, which runs in whatever WebView the phone has.
import { CURRENCY_SIGNS } from "./currency-table.generated.ts";

type Value = string | null | undefined;

/** A stored currency code, trimmed and upper-cased; null when there is none. */
export function currencyCode(value: Value): string | null {
  const v = value?.trim();
  return v ? v.toUpperCase() : null;
}

/**
 * The sign in front of an amount. `value` is a code ("PKR"), or the sign the app already put in a snapshot ("Rs"),
 * which is kept as it is. A code the app's table does not list stands for itself. Unknown is "": no sign.
 */
export function currencySign(value: Value): string {
  const v = value?.trim();
  if (!v) return "";
  // An app before 1.5.0 sent the rupee as one character, and shared snapshots are frozen.
  if (v === "₨") return "Rs";
  const code = v.toUpperCase();
  return Object.prototype.hasOwnProperty.call(CURRENCY_SIGNS, code) ? CURRENCY_SIGNS[code] : v;
}

/** An invoice's or an estimate's currency: its own, else its client's, else "" (not known). Never the business's. */
export function documentCurrency(own: Value, clientCurrency: Value): string {
  return currencyCode(own) ?? currencyCode(clientCurrency) ?? "";
}

/** The one currency every known value agrees on; null when there is none or they differ. */
function oneCurrency(values: Value[]): string | null {
  const known = new Set(values.map(currencyCode).filter((c): c is string => c !== null));
  return known.size === 1 ? [...known][0] : null;
}

/**
 * One client's money that records no currency of its own — a payment, or the total of that client's invoices: the one
 * currency the client's invoices are written in, else the client's, else "". The app's paymentCurrencyOf.
 */
export function clientCurrencyOf(invoiceCurrencies: Value[], clientCurrency: Value): string {
  return oneCurrency(invoiceCurrencies) ?? currencyCode(clientCurrency) ?? "";
}

/**
 * The sign of a summary figure. When everything added up is in one currency, that one, because the figure is in it;
 * otherwise the business's; otherwise none. Nothing is converted here.
 */
export function summaryCurrency(rowCurrencies: Value[], businessCurrency: Value): string {
  return oneCurrency(rowCurrencies) ?? currencyCode(businessCurrency) ?? "";
}
