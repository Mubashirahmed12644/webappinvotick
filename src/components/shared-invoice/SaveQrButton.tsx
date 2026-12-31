"use client";

import { trackWebEvent } from "@/lib/analytics/client";
import { drawPaymentQr, paymentQrArt, type PaymentQrStyle } from "@/lib/payment-qr";

/**
 * "Save QR": the sender's "Scan to pay" code as a PNG, so a receiver reading the invoice on the phone they pay with
 * can pick it from the gallery in their bank's app. Drawn here from the same geometry as the document's.
 *
 * The event says the press, not that a file landed (AGENTS-EVENTS.md §1.14), and carries nothing: the code's text is
 * payment data and never leaves the page in an event.
 */
export function SaveQrButton({ qr, label, fileName }: { qr: { data: string; style: PaymentQrStyle }; label: string; fileName: string }) {
  function save() {
    trackWebEvent("shared_invoice_qr_save_click");
    const art = paymentQrArt(qr, label);
    const canvas = document.createElement("canvas");
    if (!art || !drawPaymentQr(canvas, art)) return;
    const link = document.createElement("a");
    link.download = fileName;
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <button
      type="button"
      data-testid="shared_invoice_qr_save"
      onClick={save}
      className="w-full rounded-full border border-neutral-300 px-4 py-2.5 text-center text-sm font-medium text-neutral-800"
    >
      Save QR
    </button>
  );
}
