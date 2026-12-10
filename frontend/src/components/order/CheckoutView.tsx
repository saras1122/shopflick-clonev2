"use client";

import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Reveal } from "@/components/home/Reveal";
import { QueryState } from "@/components/ui/QueryState";
import { formatINR } from "@/lib/format";
import { useCheckoutPreview } from "@/lib/queries";
import { BookingHeading } from "./BookingHeading";
import { CheckoutSummary } from "./CheckoutSummary";
import { ShippingForm } from "./ShippingForm";
import { StoreContact } from "./StoreContact";

/** `/booking` (F5-AC1…4): v1's two columns, Order info + Payment info, then Contact info + Shipping info. */
export function CheckoutView() {
  const preview = useCheckoutPreview();
  return (
    // v1's OrderPage (#39): two rows on slate-100, the left sections sliding in from one side and the
    // right ones from the other. Horizontal overflow is clipped so the slide never widens the page.
    <div className="overflow-x-hidden bg-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-16">
        <h1 className="sr-only">Checkout</h1>
        <QueryState
          query={preview}
          label="checkout"
          loading={<div className="h-96 animate-pulse rounded-lg bg-tile" />}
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
            <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
              <Reveal effect="fade-left">
                <section aria-labelledby="order-info">
                  <BookingHeading id="order-info" lead="Order" tail="info" />
                  <ul className="space-y-2">
                    {data.items.map((line) => (
                      <li key={line.id} className="grid h-32 grid-cols-[128px_1fr] overflow-hidden rounded border border-slate-300 bg-white">
                        <div className="relative h-32 w-32 bg-tile">
                          <ProductImage src={line.product.imageUrl} alt="" sizes="8rem" className="p-2 mix-blend-multiply" />
                        </div>
                        <div className="min-w-0 px-4 py-2">
                          <p className="line-clamp-1 text-lg lg:text-xl">{line.product.name}</p>
                          <p className="text-lg font-medium text-red-600">{formatINR(line.unitPrice)}</p>
                          <p className="mt-1 text-slate-600">
                            Qty {line.quantity} · <span className="font-semibold">{formatINR(line.lineTotal)}</span>
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </Reveal>
              <Reveal effect="fade-right">
                <CheckoutSummary preview={data} />
              </Reveal>
              <Reveal effect="fade-left">
                <StoreContact contact={data.storeContact} />
              </Reveal>
              <Reveal effect="fade-right">
                <ShippingForm onStale={() => void preview.refetch()} />
              </Reveal>
            </div>
          )}
        </QueryState>
      </div>
    </div>
  );
}
