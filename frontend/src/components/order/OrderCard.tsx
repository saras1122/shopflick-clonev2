import { ChevronRight, Package } from "lucide-react";
import Link from "next/link";
import { CARD, RISE, riseDelay } from "@/components/ui/surface";
import { formatDateTime, formatINR } from "@/lib/format";
import type { OrderSummaryDto } from "@/lib/types";
import { BuyAgainButton } from "./BuyAgainButton";
import { OrderItemRow } from "./OrderItemRow";
import { OrderProgress } from "./OrderProgress";

/**
 * An order in the history (F6-AC3, F6-AC4): when, which number, the first two lines, how many more
 * items, totals, and progress or "Cancelled". The footer holds View details and Buy again (F15-AC7).
 */
export function OrderCard({ order, index = 0 }: { order: OrderSummaryDto; index?: number }) {
  const shown = order.previewItems.reduce((sum, item) => sum + item.quantity, 0);
  const more = order.itemCount - shown;
  return (
    <article
      aria-labelledby={`order-${order.id}`}
      className={`${CARD} p-5 transition-all hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${RISE}`}
      style={riseDelay(index)}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 id={`order-${order.id}`} className="flex items-center gap-2 font-semibold text-ink">
          <Package aria-hidden="true" size={18} className="text-amber-700" />
          Order {order.number}
        </h2>
        <p className="text-sm text-slate-600">
          <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
        </p>
      </header>
      <ul className="divide-y divide-slate-100">
        {order.previewItems.map((item) => (
          <OrderItemRow key={`${item.productId}-${item.name}`} item={item} />
        ))}
      </ul>
      {more > 0 && <p className="text-sm font-medium text-slate-600">+{more} more {more === 1 ? "item" : "items"}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <OrderProgress status={order.status} />
        <dl className="flex gap-4 text-sm">
          <div>
            <dt className="inline text-slate-600">Total items </dt>
            <dd className="inline font-semibold">{order.itemCount}</dd>
          </div>
          <div>
            <dt className="inline text-slate-600">Order total </dt>
            <dd className="inline font-bold">{formatINR(order.total)}</dd>
          </div>
        </dl>
      </div>
      <footer className="mt-4 flex flex-wrap items-center gap-3">
        <Link
          href={`/history/orders/${order.id}`}
          className="group inline-flex min-h-11 items-center gap-1 rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-brand hover:text-brand-ink hover:no-underline"
        >
          View details{" "}
          <span className="sr-only">of order {order.number}</span>
          <ChevronRight aria-hidden="true" size={16} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
        <BuyAgainButton orderId={order.id} orderNumber={order.number} className="w-full sm:w-auto" />
      </footer>
    </article>
  );
}
