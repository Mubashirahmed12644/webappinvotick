import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCountryCurrencies, renderCountryTable, TABLE_PATH } from "../../scripts/gen-country-currency.mjs";
import { cashPurchaseSupplierId, countryCurrency, currencyBuckets, startingCurrency, supplierCurrency, totalsByCurrency } from "./party-currency.ts";
import { dashboardMetricsIn, type CurrencyRow } from "./dashboard-figures.ts";

test("the generated country table is exactly what the app's two lists say", () => {
  assert.equal(readFileSync(TABLE_PATH, "utf8"), renderCountryTable(parseCountryCurrencies()));
});

test("a typed country is read as the app reads it, and unknown text is no guess", () => {
  for (const typed of ["Pakistan", " pakistan ", "PK", "pak", "P.K."]) assert.equal(countryCurrency(typed), "PKR");
  assert.equal(countryCurrency("U.S.A."), "USD");
  assert.equal(countryCurrency("The United Kingdom"), "GBP");
  for (const typed of ["", null, "NA", "Narnia", "constructor"]) assert.equal(countryCurrency(typed), null);
});

test("a party with none starts in its country's currency, else the default", () => {
  assert.equal(startingCurrency("Germany", "PKR"), "EUR");
  assert.equal(startingCurrency("Narnia", "pkr"), "PKR");
  assert.equal(startingCurrency("", null), "");
});

test("a supplier is fixed to the kept currency, else the newest expense's, else none", () => {
  const rows = [
    { currency: "EUR", createdAt: "2026-02-01T00:00:00Z" },
    { currency: "USD", createdAt: "2026-03-01T00:00:00Z" },
    { currency: "", createdAt: "2026-04-01T00:00:00Z" },
  ];
  assert.equal(supplierCurrency("gbp", rows), "GBP");
  assert.equal(supplierCurrency(" ", rows), "USD");
  assert.equal(supplierCurrency(null, []), null);
});

test("the Cash purchase id is the app's", () => {
  assert.equal(cashPurchaseSupplierId("9f1c2a34-5b6d-4e8f-a012-3456789abcde"), "f6725c5b-2f04-2de4-8d71-552510b7caef");
  assert.equal(cashPurchaseSupplierId(null), null);
});

test("different currencies are never added into one total", () => {
  const rows = [{ amount: "100", currency: "PKR" }, { amount: "5", currency: "USD" }, { amount: "20", currency: "PKR" }, { amount: "7", currency: "" }];
  assert.deepEqual(totalsByCurrency(rows, "PKR"), [{ currency: "PKR", total: 120 }, { currency: "USD", total: 5 }, { currency: "", total: 7 }]);
});

test("one known currency stays one total, as before", () => {
  assert.deepEqual(totalsByCurrency([{ amount: 1, currency: "USD" }, { amount: 2, currency: "" }], "PKR"), [{ currency: "USD", total: 3 }]);
  assert.deepEqual(totalsByCurrency([], "PKR"), [{ currency: "PKR", total: 0 }]);
});

test("the default is the currency on the most documents, a tie goes to the business's, expenses do not vote", () => {
  assert.deepEqual(currencyBuckets(["USD", "USD", "PKR"], ["EUR", "EUR", "EUR"], "PKR").currencies, ["USD", "PKR", "EUR"]);
  assert.deepEqual(currencyBuckets(["USD", "PKR"], [], "PKR").currencies, ["PKR", "USD"]);
});

test("the dashboard counts every invoice and adds the money of one currency alone", () => {
  const row = (totalAmount: string, currency: string): CurrencyRow => ({ status: "SENT", totalAmount, paidAmount: 0, dueDate: "2026-01-01", currency });
  const m = dashboardMetricsIn([row("100", "PKR"), row("5", "USD")], "2026-02-01", "USD", 2);
  assert.equal(m.totalRevenue, 5);
  assert.equal(m.outstanding, 5);
  assert.equal(m.overdueAmount, 5);
  assert.equal(m.netIncome, 3);
  assert.equal(m.totalInvoices, 2);
  assert.equal(m.overdueInvoices, 2);
});
