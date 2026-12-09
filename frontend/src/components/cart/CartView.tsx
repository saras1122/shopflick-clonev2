"use client";

import Link from "next/link";
import { QueryState } from "@/components/ui/QueryState";
import { useCart } from "@/lib/queries";
import { CartLine } from "./CartLine";
import { CartSummary } from "./CartSummary";

function CartSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-[var(--radius-card)] bg-gray-200" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-[var(--radius-card)] bg-gray-200" />
    </div>
  );
}

/** The cart page (F4-AC5…11): lines and summary, with loading, empty and error states. */
export function CartView() {
  const cart = useCart();
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 md:px-6">
      <h1 className="mb-4 font-display text-2xl font-bold md:text-3xl">Cart</h1>
      <QueryState
        query={cart}
        label="your cart"
        loading={<CartSkeleton />}
        isEmpty={(data) => data.items.length === 0}
        empty={
          <div className="flex flex-col items-center gap-3">
            <p className="text-lg font-semibold text-ink">Your cart is empty</p>
            <Link href="/product-category" className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink hover:no-underline">
              Shop now
            </Link>
          </div>
        }
      >
        {(data) => (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
            <ul aria-label="Cart items" className="space-y-3">
              {data.items.map((line) => (
                <CartLine key={line.id} line={line} />
              ))}
            </ul>
            <CartSummary cart={data} />
          </div>
        )}
      </QueryState>
    </div>
  );
}
