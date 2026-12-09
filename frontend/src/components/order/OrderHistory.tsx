"use client";

import Link from "next/link";
import { QueryState } from "@/components/ui/QueryState";
import { useOrders } from "@/lib/queries";
import type { OrderTab } from "@/lib/types";
import { OrderCard } from "./OrderCard";
import { HISTORY_TABS } from "./order-labels";

const EMPTY: Record<OrderTab, string> = {
  open: "No orders on their way.",
  delivered: "No delivered orders yet.",
  cancelled: "No cancelled orders.",
};

/** `/history/shipped|delivered|cancelled` (F6-AC1, F6-AC2, F6-AC8): pill tabs, newest first, Load more. */
export function OrderHistory({ tab }: { tab: OrderTab }) {
  const orders = useOrders(tab);
  const pages = orders.data?.pages ?? [];
  return (
    <div className="mx-auto max-w-4xl px-3 py-6 md:px-6">
      <h1 className="mb-4 font-display text-2xl font-bold md:text-3xl">My orders</h1>
      <nav aria-label="Order status" className="mb-5">
        <ul className="flex flex-wrap gap-2">
          {HISTORY_TABS.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={t.tab === tab ? "page" : undefined}
                className={`inline-block rounded-full px-4 py-2 font-semibold hover:no-underline ${
                  t.tab === tab ? "bg-black text-white" : "bg-gray-100 text-ink hover:bg-gray-200"
                }`}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <QueryState
        query={orders}
        label="orders"
        loading={
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-[var(--radius-card)] bg-gray-200" />
            ))}
          </div>
        }
        isEmpty={() => pages.every((page) => page.items.length === 0)}
        empty={
          <div className="flex flex-col items-center gap-3">
            <p>{EMPTY[tab]}</p>
            <Link href="/product-category" className="font-semibold text-ink underline">
              Continue shopping
            </Link>
          </div>
        }
      >
        {() => (
          <>
            <ul aria-label="Orders" className="space-y-4">
              {pages.flatMap((page) => page.items).map((order) => (
                <li key={order.id}>
                  <OrderCard order={order} />
                </li>
              ))}
            </ul>
            {orders.hasNextPage && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => void orders.fetchNextPage()}
                  disabled={orders.isFetchingNextPage}
                  className="rounded-full border-2 border-black px-5 py-2 font-semibold disabled:opacity-60"
                >
                  {orders.isFetchingNextPage ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </QueryState>
    </div>
  );
}
