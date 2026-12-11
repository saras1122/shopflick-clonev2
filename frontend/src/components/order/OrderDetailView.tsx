"use client";

import { CircleCheck, History, Package, Truck } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { NotFoundView } from "@/components/ui/NotFoundView";
import { QueryState } from "@/components/ui/QueryState";
import { CARD, CardHeading, RISE, riseDelay } from "@/components/ui/surface";
import { isApiError } from "@/lib/api";
import { formatDate, formatDateTime, formatINR } from "@/lib/format";
import { useCancelOrder, useOrder } from "@/lib/queries";
import type { OrderDetailDto } from "@/lib/types";
import { BuyAgainButton } from "./BuyAgainButton";
import { OrderItemRow } from "./OrderItemRow";
import { OrderProgress } from "./OrderProgress";
import { OrderTimeline } from "./OrderTimeline";

/** `/history/orders/[id]` (F5-AC10, F6-AC6, F6-AC7, F15-AC7): one order, the confirmation banner, Cancel and Buy again. */
export function OrderDetailView() {
  const { id } = useParams<{ id: string }>();
  const placed = useSearchParams().get("placed") === "1";
  const order = useOrder(id);

  if (order.isError && isApiError(order.error) && (order.error.status === 404 || order.error.status === 400)) {
    return <NotFoundView title="Order not found" message="This order does not exist, or it is not yours." />;
  }

  return (
    <div className="bg-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        <QueryState query={order} label="your order" loading={<div className="h-96 animate-pulse rounded-xl bg-tile" />}>
          {(data) => <OrderDetail order={data} placed={placed} />}
        </QueryState>
      </div>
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
        <div
          role="status"
          className={`mb-6 flex items-center gap-4 rounded-xl border border-green-300 bg-green-50 p-5 text-green-900 shadow-sm ${RISE}`}
        >
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100">
            <CircleCheck size={28} className="motion-safe:animate-bounce [animation-iteration-count:2]" />
          </span>
          <p>
            <span className="block text-lg font-bold">Order placed</span>
            Thank you! Your order number is <strong>{order.number}</strong>.
          </p>
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className={`font-v1 text-4xl text-heading ${RISE}`}>Order {order.number}</h1>
        <p className="text-slate-600">
          Placed <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
        </p>
      </div>
      <div className={`mb-6 flex flex-wrap items-center justify-between gap-3 ${CARD} py-4 ${RISE}`} style={riseDelay(1)}>
        <OrderProgress status={order.status} />
        <div className="flex flex-wrap items-center gap-3">
          <BuyAgainButton orderId={order.id} orderNumber={order.number} />
          {order.cancellable && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="min-h-11 rounded-lg border border-danger px-4 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger hover:text-white"
            >
              Cancel order
            </button>
          )}
        </div>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="items" className={`${CARD} ${RISE}`} style={riseDelay(2)}>
          <CardHeading id="items" icon={Package}>
            Items
          </CardHeading>
          <ul className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <OrderItemRow key={`${item.productId}-${item.name}`} item={item} />
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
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
            <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 text-base">
              <dt className="font-semibold">Total</dt>
              <dd className="text-xl font-bold">{formatINR(order.total)}</dd>
            </div>
          </dl>
        </section>
        <div className="space-y-6">
          <section aria-labelledby="delivery" className={`${CARD} ${RISE}`} style={riseDelay(3)}>
            <CardHeading id="delivery" icon={Truck}>
              Delivery
            </CardHeading>
            {order.status !== "CANCELLED" && (
              <p className="mb-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
                Estimated delivery <strong>{formatDate(order.estimatedDelivery)}</strong>
              </p>
            )}
            <address className="text-sm not-italic text-slate-700">
              <span className="block font-semibold text-ink">{shipping.fullName}</span>
              <span className="block">{shipping.address}</span>
              <span className="block">
                {shipping.city} {shipping.pincode}
              </span>
              <span className="block">{shipping.mobile}</span>
              <span className="block break-all">{shipping.email}</span>
            </address>
          </section>
          <section aria-labelledby="timeline" className={`${CARD} ${RISE}`} style={riseDelay(4)}>
            <CardHeading id="timeline" icon={History}>
              Status
            </CardHeading>
            <OrderTimeline history={order.history} />
          </section>
        </div>
      </div>
      <p className="mt-8">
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
