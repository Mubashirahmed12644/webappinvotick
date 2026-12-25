import { getWorkspace } from "@/lib/data";
import { EstimatesView } from "@/components/estimates/EstimatesView";

export default async function EstimatesPage() {
  const { estimates, clients, businesses } = await getWorkspace();
  const names: Record<string, string> = Object.fromEntries(clients.map((c) => [c.id, c.name]));
  return <EstimatesView estimates={estimates} names={names} businessCurrency={businesses[0]?.currencyCode} />;
}
