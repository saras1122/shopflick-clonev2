"use client";

import { useState } from "react";
import { toast } from "sonner";
import { OrderItemRow } from "@/components/order/OrderItemRow";
import { OrderTimeline } from "@/components/order/OrderTimeline";
import { STATUS_LABEL } from "@/components/order/order-labels";
import { QueryState } from "@/components/ui/QueryState";
import { isApiError } from "@/lib/api";
import { formatDateTime, formatINR } from "@/lib/format";
import { useAdminOrder, useChangeOrderStatus } from "@/lib/queries";
import type { AdminOrderDetailDto, OrderStatus } from "@/lib/types";

/** R2/R3 (F9-AC3…5): an order's items, shipping and history, and a select of the moves the server allows. */
export function OrderStatusPanel({ id }: { id: number }) {
  const order = useAdminOrder(id);
  return (
    <QueryState query={order} label="the order">
      {(data) => <OrderDetail key={`${data.id}:${data.version}`} order={data} />}
    </QueryState>
  );
}

function OrderDetail({ order }: { order: AdminOrderDetailDto }) {
  const change = useChangeOrderStatus();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const save = () => {
    if (!status) return;
    change.mutate(
      { id: order.id, status, version: order.version },
      {
        onSuccess: (updated) => toast.success(`${updated.number} is now ${STATUS_LABEL[updated.status]}`),
        onError: (error) => toast.error(isApiError(error) ? error.detail : "Could not change the status. Please try again."),
      },
    );
  };

  return (
    <div className="space-y-6 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Placed</dt>
        <dd>{formatDateTime(order.createdAt)}</dd>
        <dt className="text-muted">Customer</dt>
        <dd className="break-all">
          {order.customer.name ?? "Deleted account"}
          {order.customer.email ? ` · ${order.customer.email}` : ""}
        </dd>
        <dt className="text-muted">Status</dt>
        <dd className="font-semibold">{STATUS_LABEL[order.status]}</dd>
        <dt className="text-muted">Total</dt>
        <dd>
          {formatINR(order.total)} <span className="text-muted">(fee {formatINR(order.fee)})</span>
        </dd>
      </dl>

      {order.allowedStatuses.length > 0 ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="order-status" className="font-semibold">
              Change status
            </label>
            <select
              id="order-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as OrderStatus | "")}
              className="rounded-md border border-gray-300 bg-white px-3 py-2"
            >
              <option value="">Choose a status</option>
              {order.allowedStatuses.map((next) => (
                <option key={next} value={next}>
                  {STATUS_LABEL[next]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={!status || change.isPending}
            className="rounded-full bg-ink px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {change.isPending ? "Saving…" : "Save"}
          </button>
        </form>
      ) : (
        <p className="text-muted">{STATUS_LABEL[order.status]} is final; the status can no longer change.</p>
      )}

      <section aria-labelledby="order-items">
        <h3 id="order-items" className="mb-2 font-semibold">
          Items ({order.itemCount})
        </h3>
        <ul className="divide-y divide-gray-100">
          {order.items.map((item) => (
            <OrderItemRow key={item.productId} item={item} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="order-shipping">
        <h3 id="order-shipping" className="mb-2 font-semibold">
          Shipping
        </h3>
        <address className="not-italic">
          {order.shipping.fullName}
          <br />
          {order.shipping.address}
          <br />
          {order.shipping.city} {order.shipping.pincode}
          <br />
          {order.shipping.mobile} · <span className="break-all">{order.shipping.email}</span>
        </address>
      </section>

      <section aria-labelledby="order-history">
        <h3 id="order-history" className="mb-2 font-semibold">
          History
        </h3>
        <OrderTimeline history={order.history} />
      </section>
    </div>
  );
}
