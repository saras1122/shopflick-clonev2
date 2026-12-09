"use client";

import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { QueryState } from "@/components/ui/QueryState";
import { formatINR } from "@/lib/format";
import { useCheckoutPreview } from "@/lib/queries";
import { CheckoutSummary } from "./CheckoutSummary";
import { ShippingForm } from "./ShippingForm";
import { StoreContact } from "./StoreContact";

/** `/booking` (F5-AC1…4): v1's two columns, Order info + Payment info, then Contact info + Shipping info. */
export function CheckoutView() {
  const preview = useCheckoutPreview();
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 md:px-6">
      <h1 className="mb-4 font-display text-2xl font-bold md:text-3xl">Checkout</h1>
      <QueryState
        query={preview}
        label="checkout"
        loading={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-gray-200" />}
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
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <section aria-labelledby="order-info" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
                <h2 id="order-info" className="mb-3 font-display text-xl font-bold">
                  Order info
                </h2>
                <ul className="divide-y divide-gray-100">
                  {data.items.map((line) => (
                    <li key={line.id} className="flex items-center gap-3 py-2">
                      <div className="relative h-16 w-16 shrink-0 rounded bg-surface-alt">
                        <ProductImage src={line.product.imageUrl} alt="" sizes="4rem" className="p-1" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 font-semibold">{line.product.name}</p>
                        <p className="text-sm text-muted">
                          {formatINR(line.unitPrice)} × {line.quantity}
                        </p>
                      </div>
                      <p className="font-bold">{formatINR(line.lineTotal)}</p>
                    </li>
                  ))}
                </ul>
              </section>
              <CheckoutSummary preview={data} />
            </div>
            <div className="space-y-6">
              <StoreContact contact={data.storeContact} />
              <ShippingForm onStale={() => void preview.refetch()} />
            </div>
          </div>
        )}
      </QueryState>
    </div>
  );
}
