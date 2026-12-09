"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { NotFoundView } from "@/components/ui/NotFoundView";
import { QueryState } from "@/components/ui/QueryState";
import { isApiError } from "@/lib/api";
import { formatDate, formatDateTime, formatINR } from "@/lib/format";
import { useCancelOrder, useOrder } from "@/lib/queries";
import type { OrderDetailDto } from "@/lib/types";
import { OrderItemRow } from "./OrderItemRow";
import { OrderProgress } from "./OrderProgress";
import { OrderTimeline } from "./OrderTimeline";

/** `/history/orders/[id]` (F5-AC10, F6-AC6, F6-AC7): one order, the confirmation banner, and Cancel. */
export function OrderDetailView() {
  const { id } = useParams<{ id: string }>();
  const placed = useSearchParams().get("placed") === "1";
  const order = useOrder(id);

  if (order.isError && isApiError(order.error) && (order.error.status === 404 || order.error.status === 400)) {
    return <NotFoundView title="Order not found" message="This order does not exist, or it is not yours." />;
  }

  return (
    <div className="mx-auto max-w-4xl px-3 py-6 md:px-6">
      <QueryState query={order} label="your order" loading={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-gray-200" />}>
        {(data) => <OrderDetail order={data} placed={placed} />}
      </QueryState>
    </div>
  );
}

function OrderDetail({ order, placed }: { order: OrderDetailDto; placed: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelOrder(String(order.id));
  const { shipping } = order;

  function confirmCancel() {
    cancel.mutate(undefined, {
      onSuccess: () => {
        setConfirming(false);
        toast.success(`Order ${order.number} cancelled`);
      },
      onError: (error) => {
        setConfirming(false);
        toast.error(isApiError(error) ? error.detail : "Could not cancel the order.");
      },
    });
  }

  return (
    <>
      {placed && (
        <div role="status" className="mb-5 flex items-center gap-3 rounded-[var(--radius-card)] border border-green-300 bg-green-50 p-4 text-green-900">
          <CircleCheck aria-hidden="true" size={28} />
          <p>
            <span className="block text-lg font-bold">Order placed</span>
            Thank you! Your order number is <strong>{order.number}</strong>.
          </p>
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-bold md:text-3xl">Order {order.number}</h1>
        <p className="text-muted">
          Placed <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
        </p>
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <OrderProgress status={order.status} />
        {order.cancellable && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-full border-2 border-danger px-4 py-1.5 font-semibold text-danger hover:bg-red-50"
          >
            Cancel order
          </button>
        )}
      </div>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_18rem]">
        <section aria-labelledby="items" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
          <h2 id="items" className="mb-2 font-display text-xl font-bold">
            Items
          </h2>
          <ul className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <OrderItemRow key={`${item.productId}-${item.name}`} item={item} />
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3">
            <div className="flex justify-between">
              <dt>Total items</dt>
              <dd className="font-semibold">{order.itemCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatINR(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{order.feeLabel}</dt>
              <dd>{formatINR(order.fee)}</dd>
            </div>
            <div className="flex justify-between text-lg">
              <dt className="font-semibold">Total</dt>
              <dd className="font-bold">{formatINR(order.total)}</dd>
            </div>
          </dl>
        </section>
        <div className="space-y-6">
          <section aria-labelledby="delivery" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
            <h2 id="delivery" className="mb-2 font-display text-xl font-bold">
              Delivery
            </h2>
            {order.status !== "CANCELLED" && (
              <p className="mb-2">
                Estimated delivery <strong>{formatDate(order.estimatedDelivery)}</strong>
              </p>
            )}
            <address className="not-italic">
              <span className="block font-semibold">{shipping.fullName}</span>
              <span className="block">{shipping.address}</span>
              <span className="block">
                {shipping.city} {shipping.pincode}
              </span>
              <span className="block">{shipping.mobile}</span>
              <span className="block break-all">{shipping.email}</span>
            </address>
          </section>
          <section aria-labelledby="timeline" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
            <h2 id="timeline" className="mb-3 font-display text-xl font-bold">
              Status
            </h2>
            <OrderTimeline history={order.history} />
          </section>
        </div>
      </div>
      <p className="mt-6">
        <Link href="/history" className="font-semibold text-ink underline">
          Back to my orders
        </Link>
      </p>
      <ConfirmDialog
        open={confirming}
        title="Cancel this order?"
        message={`Order ${order.number} will be cancelled and its items put back on sale. This cannot be undone.`}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        pending={cancel.isPending}
        onConfirm={confirmCancel}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
