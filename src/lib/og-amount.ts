// The amount on the share card (og-card.tsx): the page's sign table, two decimals as the card has always written, and
// one limit of the card's own. Its font (Geist, the one `next/og` ships) cannot draw some signs, which would come out as boxes. Those are
// written as the currency's code instead, and where a sign belongs to two currencies ("﷼") no code can be told, so the
// amount stands alone. og-amount.test.ts checks every currency of the table against the font itself.
import { CURRENCY_SIGNS } from "./currency-table.generated.ts";
import { currencySign } from "./currency.ts";
import { formatMoney } from "./format.ts";

// Armenian and Arabic letters, the Bengali and Khmer money signs, and the newer symbols of the currency block.
const NOT_IN_THE_FONT = /[԰-ۿ৳៛₡₣₦₩₫₭₮₲₵₸₺₼₾﷼]/;

/** `currency` is what the share carries: the app's sign, or a code. */
export function ogAmount(amount: number, currency: string | null | undefined): string {
  const sign = currencySign(currency);
  const figure = formatMoney(amount, null);
  if (!NOT_IN_THE_FONT.test(sign)) return sign + figure;
  const given = (currency ?? "").trim().toUpperCase();
  const codes = Object.keys(CURRENCY_SIGNS).filter((c) => (c === given ? true : CURRENCY_SIGNS[c] === sign));
  const code = Object.prototype.hasOwnProperty.call(CURRENCY_SIGNS, given) ? given : codes.length === 1 ? codes[0] : "";
  return code ? `${code} ${figure}` : figure;
}
