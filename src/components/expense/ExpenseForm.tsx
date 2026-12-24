"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { cn } from "@/lib/cn";
import { apiSend, newId } from "@/lib/client-api";
import { startingCurrency } from "@/lib/party-currency";
import type { Merchant } from "@/lib/data";

export function ExpenseForm({ merchants }: { merchants: Merchant[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [merchantId, setMerchantId] = useState(merchants[0]?.id ?? "");

  // The currency this expense has to be in: the supplier's, else their country's, else the business's. The server
  // writes the business's on an expense the web saves and takes none from us, so any other one is added in the app.
  const supplier = merchants.find((m) => m.id === merchantId);
  const saved = supplier?.businessCurrency ?? "";
  const currency = !supplier
    ? ""
    : supplier.currency ?? (supplier.cashPurchase ? saved : startingCurrency(supplier.country, saved));
  const refusal = !supplier || currency === saved
    ? null
    : `This supplier's money is in ${currency}, and the web cannot save an expense in it. Add this expense in the Invotick app.`;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!merchantId) return setError("Please choose a merchant (add one under Merchants first).");
    if (refusal) return setError(refusal);
    const f = new FormData(e.currentTarget);
    const total = Number(f.get("total") || 0);
    const id = newId();
    const payload = {
      id, merchantId,
      date: String(f.get("date") || new Date().toISOString().slice(0, 10)),
      image: null,
      category: String(f.get("category") || "") || null,
      subTotal: total, total,
      tax: null,
      description: String(f.get("description") || "") || null,
    };
    setSaving(true);
    const res = await apiSend("/v1/expenses", "POST", payload);
    setSaving(false);
    if (!res.success) return setError(res.message || "Could not save the expense.");
    router.push("/expenses");
    router.refresh();
  }

  const selectCls = "h-11 rounded-[var(--radius-sm)] border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]";

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[var(--color-on-surface)]">New expense</h1>
        <Button type="submit" loading={saving} disabled={Boolean(refusal)}>Create</Button>
      </div>
      {error && <div className="rounded-[var(--radius-sm)] bg-[var(--color-error-container)] px-4 py-2.5 text-sm font-medium text-[var(--color-on-error-container)]">{error}</div>}
      {refusal && <p role="status" className="text-sm font-medium text-[var(--color-on-surface-variant)]">{refusal}</p>}
      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-[var(--color-on-surface)]">Merchant</label>
          <select value={merchantId} onChange={(e) => setMerchantId(e.target.value)} className={cn(selectCls)}>
            <option value="">Select…</option>
            {merchants.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <TextField name="date" type="date" label="Date" defaultValue={new Date().toISOString().slice(0, 10)} />
        <TextField name="total" label={currency ? `Amount (${currency})` : "Amount"} inputMode="decimal" required />
        <TextField name="category" label="Category" placeholder="e.g. Travel" />
        <TextField name="description" label="Description" className="sm:col-span-2" />
      </Card>
    </form>
  );
}
