// A client's or a supplier's currency, and how money in several currencies is kept apart: the app's rules
// (decisions 0264 and 0278). No currency is written here; every one is read from a row, the business, or the
// app's own country table. currency.ts is the file the offline bundle takes; this one stays on the web.
import { currencyCode } from "./currency.ts";
import { foldCountry } from "./country-fold.ts";
import { COUNTRY_CURRENCIES } from "./country-currency.generated.ts";

type Value = string | null | undefined;

/** The currency of the country typed in an address; null when the text names none the app knows. */
export function countryCurrency(country: Value): string | null {
  const key = foldCountry(country ?? "");
  return Object.prototype.hasOwnProperty.call(COUNTRY_CURRENCIES, key) ? COUNTRY_CURRENCIES[key] : null;
}

/** What a client or supplier with no currency starts in: their address country's, else the default, else "". */
export function startingCurrency(country: Value, fallback: Value): string {
  return countryCurrency(country) ?? currencyCode(fallback) ?? "";
}

/**
 * The currency a supplier is fixed to, null while they have none (the app's SupplierCurrency.fixed): the one kept
 * on them, else the one their newest expense is in.
 */
export function supplierCurrency(kept: Value, expenses: readonly { currency: string; createdAt?: Value }[]): string | null {
  const newest = expenses
    .filter((e) => currencyCode(e.currency))
    .reduce<{ currency: string; createdAt?: Value } | null>((a, e) => (a === null || (e.createdAt ?? "") > (a.createdAt ?? "") ? e : a), null);
  return currencyCode(kept) ?? currencyCode(newest?.currency);
}

/** The id of a business's one "Cash purchase" supplier (the app's CashPurchase.supplierId). Null for no UUID. */
export function cashPurchaseSupplierId(businessId: Value): string | null {
  const hex = (businessId ?? "").replaceAll("-", "").toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) return null;
  const mask = "invotick-cash-v1";
  const out = Array.from(mask, (c, i) => (parseInt(hex.slice(i * 2, i * 2 + 2), 16) ^ c.charCodeAt(0)).toString(16).padStart(2, "0")).join("");
  return [out.slice(0, 8), out.slice(8, 12), out.slice(12, 16), out.slice(16, 20), out.slice(20)].join("-");
}

/**
 * The currencies a screen's money is in, and which of them a row belongs to. With one known currency (or none)
 * everything is one bucket, as before. With several, each keeps its own, a row that records none keeps to "",
 * and the order is decision 0264's: the currency on the most documents (`votes`), a tie to the business's.
 * `others` can make a currency present but do not vote.
 */
export function currencyBuckets(votes: readonly string[], others: readonly string[], businessCurrency: Value) {
  const count = new Map<string, number>();
  let unknown = false;
  const see = (value: string, vote: number) => {
    const code = currencyCode(value);
    if (!code) unknown = true;
    else count.set(code, (count.get(code) ?? 0) + vote);
  };
  votes.forEach((v) => see(v, 1));
  others.forEach((v) => see(v, 0));
  const business = currencyCode(businessCurrency);

  if (count.size <= 1) {
    const only = [...count.keys()][0] ?? business ?? "";
    return { currencies: [only], bucketOf: (value: Value) => (void value, only) };
  }
  const currencies = [...count.keys()].sort(
    (a, b) => count.get(b)! - count.get(a)! || Number(b === business) - Number(a === business) || a.localeCompare(b),
  );
  if (unknown) currencies.push("");
  return { currencies, bucketOf: (value: Value) => currencyCode(value) ?? "" };
}

/** One total for each currency in the rows, never a sum across them. */
export function totalsByCurrency(rows: readonly { amount: number | string; currency: string }[], businessCurrency: Value) {
  const { currencies, bucketOf } = currencyBuckets(rows.map((r) => r.currency), [], businessCurrency);
  return currencies.map((currency) => ({
    currency,
    total: rows.filter((r) => bucketOf(r.currency) === currency).reduce((s, r) => s + (Number(r.amount) || 0), 0),
  }));
}
