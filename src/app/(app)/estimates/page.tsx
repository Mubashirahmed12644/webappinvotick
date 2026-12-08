import { getWorkspace } from "@/lib/data";
import { summaryCurrency } from "@/lib/currency";
import { EstimatesView } from "@/components/estimates/EstimatesView";

export default async function EstimatesPage() {
  const { estimates, clients, businesses } = await getWorkspace();
  const names: Record<string, string> = Object.fromEntries(clients.map((c) => [c.id, c.name]));
  const currency = summaryCurrency(estimates.map((e) => e.currency), businesses[0]?.currencyCode);

  return <EstimatesView estimates={estimates} names={names} currency={currency} />;
}
