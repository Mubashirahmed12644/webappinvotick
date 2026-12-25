import { getWorkspace } from "@/lib/data";
import { ClientsView, type ClientStat } from "@/components/clients/ClientsView";
import { totalsByCurrency } from "@/lib/party-currency";

export default async function ClientsPage() {
  const { clients, invoices } = await getWorkspace();

  // Per-client business summary (invoice count + totals) from synced invoices, one total for each currency.
  const stats: Record<string, ClientStat> = {};
  for (const c of clients) {
    const own = invoices.filter((i) => i.clientId === c.id);
    if (!own.length) continue;
    stats[c.id] = { count: own.length, totals: totalsByCurrency(own.map((i) => ({ amount: i.totalAmount, currency: i.currency })), c.currencyCode) };
  }

  return <ClientsView clients={clients} stats={stats} />;
}
