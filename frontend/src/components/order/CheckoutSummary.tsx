import { formatDate, formatINR } from "@/lib/format";
import type { CheckoutPreviewDto } from "@/lib/types";

/** Payment info (F5-AC1, F5-AC2): every amount and the date come from the server's preview. */
export function CheckoutSummary({ preview }: { preview: CheckoutPreviewDto }) {
  const rows: [string, string][] = [
    ["Total Items", String(preview.itemCount)],
    ["Total Amount", formatINR(preview.subtotal)],
    [preview.feeLabel, formatINR(preview.fee)],
    ["Total", formatINR(preview.total)],
    ["Delivered by", formatDate(preview.estimatedDelivery)],
  ];
  return (
    <section aria-labelledby="payment-info" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
      <h2 id="payment-info" className="mb-3 font-display text-xl font-bold">
        Payment info
      </h2>
      <dl className="space-y-2">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4">
            <dt className="font-medium text-danger">{term}</dt>
            <dd className={term === "Total" ? "font-bold" : "font-semibold"}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
