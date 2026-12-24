import "server-only";
import type { WorkspaceData } from "./data";
import type { InvoiceSummary } from "./types";
import { countsAsMoney, statusNow, type MoneyRow } from "./invoice-status";
import { clientCurrencyOf } from "./currency";
import { currencyBuckets } from "./party-currency";
import { invoiceActivityLabel, invoiceBadge, type CurrencyRow } from "./dashboard-figures";

// Mirrors the mobile app's dashboard model (feature/dashboard DashboardUiState).
export type DashboardActivityType = "INVOICE_CREATED" | "PAYMENT_RECEIVED" | "EXPENSE_ADDED";

/** The word under an activity's amount. */
export type DashboardActivityLabel = "Income" | "Expense" | "Draft" | "Cancelled";

export interface DashboardActivity {
  id: string;
  type: DashboardActivityType;
  title: string;
  subtitle: string;
  amount: number;
  /** This row's own currency, not the dashboard's. "" when not known. */
  currency: string;
  date: string;
  status: string | null;
  /** A draft or a cancelled invoice keeps its line but reads "Draft" or "Cancelled", never "Income". */
  label: DashboardActivityLabel;
  /** For an invoice: its row as the rule reads it, so the page can work the badge out again on the viewer's date. */
  invoice?: MoneyRow;
}

export interface DashboardTopCustomer {
  id: string;
  name: string;
  totalRevenue: number;
  invoiceCount: number;
  /** The sign of that customer's total (clientCurrencyOf). */
  currency: string;
}

export interface MonthlyPoint {
  month: string; // YYYY-MM
  label: string; // short month name
  revenue: number;
  expense: number;
}

/** What is added up, in one currency. */
export interface CurrencyFigures {
  totalExpenses: number;
  topCustomers: DashboardTopCustomer[];
  monthly: MonthlyPoint[];
}

export interface DashboardModel {
  /** The currencies the money is in, the default first (decision 0264). One entry: no chooser. */
  currencies: string[];
  byCurrency: Record<string, CurrencyFigures>;
  businessName: string | null;
  /** The date (YYYY-MM-DD) the figures below were worked out on: the server's. */
  today: string;
  activities: DashboardActivity[];
  /** Every invoice as the rule reads it, so the page can work the figures out on the viewer's own date. */
  invoices: CurrencyRow[];
}

const n = (v: string | number | null | undefined): number => {
  const x = typeof v === "string" ? parseFloat(v) : v ?? 0;
  return Number.isFinite(x) ? (x as number) : 0;
};

// Only what the rule reads, so the model stays small on its way to the browser.
const moneyRow = (i: InvoiceSummary): MoneyRow => ({
  status: i.status,
  totalAmount: i.totalAmount,
  paidAmount: i.paidAmount ?? 0,
  dueDate: i.dueDate ?? null,
});

// Pure, server-side derivation of the mobile dashboard metrics from the sync
// workspace. No fabrication — every number comes from synced invoices,
// payments, expenses and clients.
//
// Amounts of different currencies are never added: every sum is made once for each currency.
//
// Money follows the invoice list's rule (invoice-status.ts, decision 0084):
// - A DRAFT or a CANCELLED invoice counts in no figure: not Revenue, Outstanding or Overdue, not the
//   Invoices card, not a top customer's total, and not a month of the trend. It keeps its line in
//   Recent Activity, labelled "Draft" or "Cancelled", never "Income".
// - A status comes from the invoice's payments and its due date on `today`, never from the row. So a
//   draft is never overdue, and an invoice marked OVERDUE by hand but paid in full counts as paid.
// - `today` is the server's date. The page works the figures that depend on it out again on the
//   viewer's own date (DashboardView), as the invoice list does.
export function buildDashboard(ws: WorkspaceData, today: string): DashboardModel {
  const invoices = ws.invoices;
  const real = invoices.filter(countsAsMoney);
  const { currencies, bucketOf } = currencyBuckets(
    real.map((i) => i.currency),
    ws.expenses.map((e) => e.currency),
    ws.businesses[0]?.currencyCode,
  );
  const rows = invoices.map((i) => ({ ...moneyRow(i), currency: bucketOf(i.currency) }));

  // Recent activity: invoices + payments + expenses, newest first.
  const merchantById = new Map(ws.merchants.map((m) => [m.id, m.name]));
  const acts: DashboardActivity[] = [];
  for (const inv of invoices) {
    acts.push({
      id: `inv-${inv.id}`,
      type: "INVOICE_CREATED",
      title: `Invoice ${inv.invoiceNumber}`,
      subtitle: inv.clientName || "—",
      amount: n(inv.totalAmount),
      currency: inv.currency,
      date: inv.invoiceDate,
      status: invoiceBadge(statusNow(inv, today)),
      label: invoiceActivityLabel(inv),
      invoice: moneyRow(inv),
    });
  }
  for (const p of ws.payments) {
    acts.push({
      id: `pay-${p.id}`,
      type: "PAYMENT_RECEIVED",
      title: "Payment Received",
      subtitle: p.paymentNumber || "Payment",
      amount: n(p.amount),
      currency: p.currency,
      date: p.paymentDate,
      status: null,
      label: "Income",
    });
  }
  for (const e of ws.expenses) {
    acts.push({
      id: `exp-${e.id}`,
      type: "EXPENSE_ADDED",
      title: e.category || "Expense",
      subtitle: (e.merchantId ? merchantById.get(e.merchantId) : null) || e.description || "Expense",
      amount: n(e.total),
      currency: e.currency,
      date: e.date,
      status: null,
      label: "Expense",
    });
  }
  const activities = acts
    .filter((a) => a.date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);

  // Monthly revenue/expense series (last 6 months) for the trend + comparison charts. One anchor month for
  // every currency, so a change of currency changes the figures and not the months.
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mkey = (d: string) => (d || "").slice(0, 7);
  const allKeys = [...real.map((i) => mkey(i.invoiceDate)), ...ws.expenses.map((e) => mkey(e.date))].filter(Boolean).sort();
  const anchor = allKeys.length ? allKeys[allKeys.length - 1] : new Date().toISOString().slice(0, 7);
  const [ay, am] = anchor.split("-").map(Number);
  const months = Array.from({ length: 6 }, (_, back) => {
    let y = ay;
    let mo = am - (5 - back);
    while (mo <= 0) {
      mo += 12;
      y -= 1;
    }
    return { key: `${y}-${String(mo).padStart(2, "0")}`, label: MONTHS[mo - 1] };
  });

  const figuresIn = (currency: string): CurrencyFigures => {
    const own = real.filter((i) => bucketOf(i.currency) === currency);
    const spent = ws.expenses.filter((e) => bucketOf(e.currency) === currency);

    // Top customers: group real invoices by client, sum revenue.
    const byClient = new Map<string, { name: string; total: number; count: number }>();
    for (const inv of own) {
      if (!inv.clientId) continue;
      const cur = byClient.get(inv.clientId) ?? { name: inv.clientName || "—", total: 0, count: 0 };
      cur.total += n(inv.totalAmount);
      cur.count += 1;
      cur.name = inv.clientName || cur.name;
      byClient.set(inv.clientId, cur);
    }
    const topCustomers = [...byClient.entries()]
      .map(([id, v]) => ({
        id, name: v.name, totalRevenue: v.total, invoiceCount: v.count,
        currency: clientCurrencyOf(own.filter((i) => i.clientId === id).map((i) => i.currency), ws.clients.find((c) => c.id === id)?.currencyCode),
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5);

    const sumIn = (list: { date: string; amount: string | number }[], month: string) =>
      list.filter((x) => mkey(x.date) === month).reduce((s, x) => s + n(x.amount), 0);
    const earned = own.map((i) => ({ date: i.invoiceDate, amount: i.totalAmount }));
    const cost = spent.map((e) => ({ date: e.date, amount: e.total }));

    return {
      totalExpenses: spent.reduce((s, e) => s + n(e.total), 0),
      topCustomers,
      monthly: months.map((m) => ({ month: m.key, label: m.label, revenue: sumIn(earned, m.key), expense: sumIn(cost, m.key) })),
    };
  };

  return {
    currencies,
    byCurrency: Object.fromEntries(currencies.map((c) => [c, figuresIn(c)])),
    businessName: ws.businesses[0]?.name ?? null,
    today,
    activities,
    invoices: rows,
  };
}
