import Link from "next/link";
import { formatDateTime, formatINR } from "@/lib/format";
import type { OrderSummaryDto } from "@/lib/types";
import { OrderItemRow } from "./OrderItemRow";
import { OrderProgress } from "./OrderProgress";

/**
 * An order in the history (F6-AC3, F6-AC4): when, which number, the first two lines, how many more
 * items, totals, and progress or "Cancelled".
 */
export function OrderCard({ order }: { order: OrderSummaryDto }) {
  const shown = order.previewItems.reduce((sum, item) => sum + item.quantity, 0);
  const more = order.itemCount - shown;
  return (
    <article aria-labelledby={`order-${order.id}`} className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-100 pb-2">
        <h2 id={`order-${order.id}`} className="font-semibold">
          Order {order.number}
        </h2>
        <p className="text-sm text-muted">
          <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
        </p>
      </header>
      <ul className="divide-y divide-gray-100">
        {order.previewItems.map((item) => (
          <OrderItemRow key={`${item.productId}-${item.name}`} item={item} />
        ))}
      </ul>
      {more > 0 && <p className="text-sm font-medium text-muted">+{more} more {more === 1 ? "item" : "items"}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
        <OrderProgress status={order.status} />
        <dl className="flex gap-4 text-sm">
          <div>
            <dt className="inline text-muted">Total items </dt>
            <dd className="inline font-semibold">{order.itemCount}</dd>
          </div>
          <div>
            <dt className="inline text-muted">Order total </dt>
            <dd className="inline font-bold">{formatINR(order.total)}</dd>
          </div>
        </dl>
      </div>
      <Link href={`/history/orders/${order.id}`} className="mt-3 inline-block font-semibold text-ink underline">
        View details{" "}
        <span className="sr-only">of order {order.number}</span>
      </Link>
    </article>
  );
}
