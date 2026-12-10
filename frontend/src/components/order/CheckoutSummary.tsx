import { formatDate, formatINR } from "@/lib/format";
import type { CheckoutPreviewDto } from "@/lib/types";
import { BookingHeading } from "./BookingHeading";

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
    <section aria-labelledby="payment-info">
      <BookingHeading id="payment-info" lead="Payment" tail="info" />
      <dl className="space-y-5 rounded-lg bg-white p-6 text-lg shadow-lg">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4">
            <dt className="font-medium text-red-600">{term}</dt>
            <dd className={`text-slate-600 ${term === "Total" ? "font-bold" : "font-semibold"}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
