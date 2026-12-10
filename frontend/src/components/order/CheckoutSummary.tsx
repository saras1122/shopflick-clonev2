import { Truck } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import type { CheckoutPreviewDto } from "@/lib/types";

/** Payment info (F5-AC1, F5-AC2): every amount and the date come from the server's preview. */
export function CheckoutSummary({ preview }: { preview: CheckoutPreviewDto }) {
  const rows: [string, string][] = [
    ["Total Items", String(preview.itemCount)],
    ["Total Amount", formatINR(preview.subtotal)],
    [preview.feeLabel, formatINR(preview.fee)],
  ];
  return (
    <section aria-labelledby="payment-info">
      <h2 id="payment-info" className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-600">
        Payment info
      </h2>
      <dl className="space-y-2 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4">
            <dt className="text-slate-600">{term}</dt>
            <dd className="font-medium text-ink">{value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t border-slate-200 pt-3 text-base">
          <dt className="font-semibold text-ink">Total</dt>
          <dd className="text-xl font-bold text-ink">{formatINR(preview.total)}</dd>
        </div>
        <div className="mt-3 flex items-center justify-between gap-4 rounded-lg bg-green-50 px-3 py-2 text-green-800">
          <dt className="flex items-center gap-2">
            <Truck aria-hidden="true" size={16} />
            Delivered by
          </dt>
          <dd className="font-semibold">{formatDate(preview.estimatedDelivery)}</dd>
        </div>
      </dl>
    </section>
  );
}
