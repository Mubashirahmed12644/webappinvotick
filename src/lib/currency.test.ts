// The owner's rule (currency.ts): a currency is read, never assumed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CURRENCY_SIGNS } from "./currency-table.generated.ts";
import { clientCurrencyOf, currencySign, documentCurrency, summaryCurrency } from "./currency.ts";
import { formatBalanceDue, formatMoney, type FigureLanguage } from "./format.ts";

const NBSP = String.fromCharCode(0xa0);
const LANGUAGES: FigureLanguage[] = ["en", "fr", "pt", "es", "ar", "de", "fa", "hi", "id", "my", "nl", "pl", "sv", "th", "tr", "ur", "zh"];

test("a document is in its own currency, else the client's, else nothing", () => {
  assert.equal(documentCurrency("pkr", "USD"), "PKR");
  assert.equal(documentCurrency("", "EUR"), "EUR");
  assert.equal(documentCurrency("  ", null), "");
  assert.equal(documentCurrency(undefined, undefined), "");
});

test("an unknown currency is no sign, in every language — never a dollar", () => {
  for (const cur of ["", " ", null, undefined]) {
    for (const lang of LANGUAGES) {
      const shown = formatMoney(1234.5, cur, lang);
      assert.match(shown, /^1.?234.50$/u, `${lang} ${JSON.stringify(cur)} → ${shown}`);
      assert.match(formatBalanceDue(-1234.5, cur, lang), /^\(1.?234.50\)$/u, `${lang} overpaid`);
    }
  }
  assert.equal(formatMoney(1234.5, ""), "1,234.50");
});

test("a code takes the app's sign with no space, and the code's own decimals", () => {
  assert.equal(formatMoney(1234.5, "USD"), "$1,234.50");
  assert.equal(formatMoney(1234.5, "CAD"), "C$1,234.50");
  assert.equal(formatMoney(1234.5, "AUD"), "A$1,234.50");
  assert.equal(formatMoney(1234.5, "CHF"), "Fr1,234.50");
  assert.equal(formatMoney(1234.5, "JPY"), "¥1,235");
  assert.equal(formatMoney(1234.5, "KWD"), "د.ك1,234.500");
  // The app passes its sign, not the code, and writes two decimals.
  assert.equal(formatMoney(1234.5, "د.ك"), "د.ك1,234.50");
  assert.equal(formatMoney(1234.5, "¥"), "¥1,234.50");
  assert.equal(formatMoney(1234.5, "CHF", "fr"), `1${String.fromCharCode(0x202f)}234,50${NBSP}Fr`);
});

test("a sign the app already put in a snapshot is kept as it is, three letters or not", () => {
  for (const sign of Object.values(CURRENCY_SIGNS)) {
    assert.equal(currencySign(sign), sign, sign);
    assert.equal(formatMoney(5, sign), `${sign}5.00`, sign);
  }
});

test("a code the table does not list stands for itself", () => {
  assert.equal(formatMoney(5, "XXX"), "XXX5.00");
});

test("one client's money: the invoices' one currency, else the client's, else nothing", () => {
  assert.equal(clientCurrencyOf(["PKR", "PKR", ""], "USD"), "PKR");
  assert.equal(clientCurrencyOf(["PKR", "EUR"], "USD"), "USD");
  assert.equal(clientCurrencyOf([], null), "");
});

test("a summary: the one currency added up, else the business's, else nothing", () => {
  assert.equal(summaryCurrency(["PKR", "PKR"], "USD"), "PKR");
  assert.equal(summaryCurrency([], "eur"), "EUR");
  assert.equal(summaryCurrency(["PKR", "EUR"], "USD"), "USD");
  assert.equal(summaryCurrency(["PKR", "EUR"], null), "");
});
