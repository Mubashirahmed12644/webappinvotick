import { getWorkspace } from "@/lib/data";
import { ClientsView, type ClientStat } from "@/components/clients/ClientsView";
import { clientCurrencyOf } from "@/lib/currency";

const num = (v: string | number | null | undefined) => {
  const x = typeof v === "string" ? parseFloat(v) : v ?? 0;
  return Number.isFinite(x) ? (x as number) : 0;
};

export default async function ClientsPage() {
  const { clients, invoices } = await getWorkspace();

  // Per-client business summary (invoice count + total) from synced invoices.
  const stats: Record<string, ClientStat> = {};
  for (const inv of invoices) {
    if (!inv.clientId) continue;
    const s = stats[inv.clientId] ?? { count: 0, total: 0, currency: "" };
    s.count += 1;
    s.total += num(inv.totalAmount);
    stats[inv.clientId] = s;
  }
  for (const c of clients) {
    const s = stats[c.id];
    if (s) s.currency = clientCurrencyOf(invoices.filter((i) => i.clientId === c.id).map((i) => i.currency), c.currencyCode);
  }

  return <ClientsView clients={clients} stats={stats} />;
}
