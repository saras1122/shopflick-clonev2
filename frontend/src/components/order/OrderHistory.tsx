"use client";

import { PackageOpen } from "lucide-react";
import Link from "next/link";
import { QueryState } from "@/components/ui/QueryState";
import { EmptyState, PageHeader, PRIMARY_BUTTON } from "@/components/ui/surface";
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
    <div className="bg-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
        <PageHeader title="My orders" />
        <nav aria-label="Order status" className="mb-6">
          <ul className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {HISTORY_TABS.map((t) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={t.tab === tab ? "page" : undefined}
                  className={`inline-block rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-200 hover:no-underline ${
                    t.tab === tab ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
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
                <div key={i} className="h-48 animate-pulse rounded-xl bg-tile" />
              ))}
            </div>
          }
          isEmpty={() => pages.every((page) => page.items.length === 0)}
          empty={
            <EmptyState icon={PackageOpen} title={EMPTY[tab]}>
              <Link href="/product-category" className={PRIMARY_BUTTON}>
                Continue shopping
              </Link>
            </EmptyState>
          }
        >
          {() => (
            <>
              <ul aria-label="Orders" className="space-y-4">
                {pages
                  .flatMap((page) => page.items)
                  .map((order, index) => (
                    <li key={order.id}>
                      <OrderCard order={order} index={index % 10} />
                    </li>
                  ))}
              </ul>
              {orders.hasNextPage && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => void orders.fetchNextPage()}
                    disabled={orders.isFetchingNextPage}
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2 font-semibold shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-60"
                  >
                    {orders.isFetchingNextPage ? "Loading…" : "Load more"}
                  </button>
                </div>
              )}
            </>
          )}
        </QueryState>
      </div>
    </div>
  );
}
