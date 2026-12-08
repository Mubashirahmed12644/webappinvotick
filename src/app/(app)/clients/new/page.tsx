import { ClientForm } from "@/components/client/ClientForm";
import { getWorkspace } from "@/lib/data";

export default async function NewClientPage() {
  const { primaryBusinessId, businesses } = await getWorkspace();
  const defaultCurrency = businesses.find((b) => b.id === primaryBusinessId)?.currencyCode;
  return <ClientForm primaryBusinessId={primaryBusinessId} defaultCurrency={defaultCurrency} />;
}
