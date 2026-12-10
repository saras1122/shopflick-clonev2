"use client";

import { ShoppingBag, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Reveal } from "@/components/home/Reveal";
import { QueryState } from "@/components/ui/QueryState";
import { CARD, CardHeading, CheckoutSteps, EmptyState, PageHeader, PRIMARY_BUTTON, RISE, riseDelay } from "@/components/ui/surface";
import { formatINR } from "@/lib/format";
import { useCheckoutPreview } from "@/lib/queries";
import type { CheckoutPreviewDto } from "@/lib/types";
import { CheckoutSummary } from "./CheckoutSummary";
import { ShippingForm } from "./ShippingForm";
import { StoreContact } from "./StoreContact";

/**
 * `/booking` (F5-AC1…4, #39): the shipping form and store contact on the left, a sticky order summary
 * on the right. Like v1, the columns slide in from the sides; reduced motion turns that off, and
 * horizontal overflow is clipped so the slide never widens the page.
 */
export function CheckoutView() {
  const preview = useCheckoutPreview();
  return (
    <div className="overflow-x-hidden bg-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <PageHeader title="Checkout" back={{ href: "/cart", label: "Back to cart" }} aside={<CheckoutSteps current={1} />} />
        <QueryState
          query={preview}
          label="checkout"
          loading={<div className="h-96 animate-pulse rounded-xl bg-tile" />}
          isEmpty={(data) => data.items.length === 0}
          empty={
            <EmptyState icon={ShoppingCart} title="Your cart is empty">
              <Link href="/product-category" className={PRIMARY_BUTTON}>
                Shop now
              </Link>
            </EmptyState>
          }
        >
          {(data) => (
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
              <Reveal effect="fade-left" className="space-y-6">
                <ShippingForm onStale={() => void preview.refetch()} />
                <StoreContact contact={data.storeContact} />
              </Reveal>
              <Reveal effect="fade-right" className="lg:sticky lg:top-24">
                <OrderSummary preview={data} />
              </Reveal>
            </div>
          )}
        </QueryState>
      </div>
    </div>
  );
}

function OrderSummary({ preview }: { preview: CheckoutPreviewDto }) {
  return (
    <div className={CARD}>
      <section aria-labelledby="order-info">
        <CardHeading id="order-info" icon={ShoppingBag}>
          Order info
        </CardHeading>
        <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto pr-1">
          {preview.items.map((line, index) => (
            <li key={line.id} className={`flex items-center gap-3 py-3 first:pt-0 ${RISE}`} style={riseDelay(index + 2)}>
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-tile">
                <ProductImage src={line.product.imageUrl} alt="" sizes="4rem" className="p-1.5 mix-blend-multiply" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-ink">{line.product.name}</p>
                <p className="text-sm text-slate-600">
                  {formatINR(line.unitPrice)} × {line.quantity}
                </p>
              </div>
              <p className="text-sm font-semibold text-ink">{formatINR(line.lineTotal)}</p>
            </li>
          ))}
        </ul>
      </section>
      <hr className="my-5 border-slate-200" />
      <CheckoutSummary preview={preview} />
    </div>
  );
}
