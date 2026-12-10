"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { STATUS_LABEL } from "@/components/order/order-labels";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Pagination } from "@/components/ui/Pagination";
import { QueryState } from "@/components/ui/QueryState";
import { formatDate, formatINR } from "@/lib/format";
import { useAdminOrders } from "@/lib/queries";
import type { AdminOrderSort, AdminOrderSummaryDto, OrderStatus } from "@/lib/types";
import { OrderStatusPanel } from "./OrderStatusPanel";

const SEARCH_DELAY_MS = 300;
const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[];

const BADGE: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  SHIPPED: "bg-blue-100 text-blue-900",
  IN_TRANSIT: "bg-indigo-100 text-indigo-900",
  DELIVERED: "bg-green-100 text-green-900",
  CANCELLED: "bg-gray-200 text-gray-800",
};

function readStatus(value: string | null): OrderStatus | "" {
  return value && (STATUSES as string[]).includes(value) ? (value as OrderStatus) : "";
}

/** `edit-productStatus` (F9-AC1…5, F9-AC7): every order, filter, date sort and search in the URL, 20 per page, details in a drawer. */
export function AdminOrders() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const status = readStatus(params.get("status"));
  const sort: AdminOrderSort = params.get("sort") === "oldest" ? "oldest" : "newest";
  const page = Math.max(0, Number.parseInt(params.get("page") ?? "1", 10) - 1 || 0);
  const orders = useAdminOrders({ q, statuses: status ? [status] : [], sort, page });
  const [text, setText] = useState(q);
  const [opened, setOpened] = useState<{ id: number; number: string } | null>(null);

  const go = (next: { q?: string; status?: OrderStatus | ""; sort?: AdminOrderSort; page?: number }) => {
    const search = new URLSearchParams();
    const nextQ = next.q ?? q;
    const nextStatus = next.status ?? status;
    const nextSort = next.sort ?? sort;
    const nextPage = next.page ?? 0;
    if (nextQ) search.set("q", nextQ);
    if (nextStatus) search.set("status", nextStatus);
    if (nextSort === "oldest") search.set("sort", "oldest");
    if (nextPage > 0) search.set("page", String(nextPage + 1));
    const query = search.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => go({ q: text.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only reads the current URL
  }, [text, q]);

  // A status change can empty the last page of a filtered list: step back to the new last page.
  const data = orders.data;
  useEffect(() => {
    if (data && !orders.isPlaceholderData && data.items.length === 0 && page > 0) {
      go({ page: Math.max(0, data.totalPages - 1) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only reads the current URL
  }, [data, orders.isPlaceholderData, page]);

  const columns: Column<AdminOrderSummaryDto>[] = [
    {
      header: "Order",
      cell: (order) => (
        <button
          type="button"
          onClick={() => setOpened({ id: order.id, number: order.number })}
          aria-label={`Open order ${order.number}`}
          className="font-semibold text-blue-800 underline-offset-2 hover:underline"
        >
          {order.number}
        </button>
      ),
    },
    { header: "Date", cell: (order) => formatDate(order.createdAt) },
    {
      header: "Customer",
      cell: (order) => (
        <>
          <span className="block font-medium">{order.customer.name ?? "Deleted account"}</span>
          <span className="block break-all text-muted">{order.customer.email}</span>
        </>
      ),
    },
    { header: "City", cell: (order) => order.city },
    { header: "Pincode", cell: (order) => order.pincode },
    { header: "Items", cell: (order) => order.itemCount, className: "text-right" },
    { header: "Total", cell: (order) => formatINR(order.total), className: "text-right" },
    {
      header: "Status",
      cell: (order) => (
        <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE[order.status]}`}>
          {STATUS_LABEL[order.status]}
        </span>
      ),
    },
  ];

  return (
    <section aria-labelledby="all-orders">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h1 id="all-orders" className="font-v1 text-3xl text-heading">
          Orders
        </h1>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(event) => go({ status: readStatus(event.target.value) })}
            className="rounded-full border border-slate-300 bg-white px-3 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200 py-2"
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </select>
          <label htmlFor="date-sort" className="sr-only">
            Sort by date
          </label>
          <select
            id="date-sort"
            value={sort}
            onChange={(event) => go({ sort: event.target.value === "oldest" ? "oldest" : "newest" })}
            className="rounded-full border border-slate-300 bg-white px-3 py-2 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              go({ q: text.trim() });
            }}
            className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200 sm:w-80"
          >
            <Search aria-hidden="true" size={18} className="text-muted" />
            <label htmlFor="order-search" className="sr-only">
              Search orders by number or customer email
            </label>
            <input
              id="order-search"
              type="search"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Order number or email"
              maxLength={100}
              className="w-full bg-transparent py-2 outline-none"
            />
          </form>
        </div>
      </div>
      <QueryState
        query={orders}
        label="orders"
        isEmpty={(result) => result.items.length === 0 && page === 0}
        empty={q || status ? "No orders match these filters." : "No orders yet."}
      >
        {(result) => (
          <>
            <DataTable caption="Orders" columns={columns} rows={result.items} rowKey={(order) => order.id} />
            <Pagination page={result.page} totalPages={result.totalPages} onChange={(next) => go({ page: next })} label="Orders pages" />
          </>
        )}
      </QueryState>
      <Drawer
        open={opened !== null}
        onClose={() => setOpened(null)}
        title={`Order ${opened?.number ?? ""}`}
        side="right"
        width="w-[32rem]"
      >
        {opened && <OrderStatusPanel id={opened.id} />}
      </Drawer>
    </section>
  );
}
