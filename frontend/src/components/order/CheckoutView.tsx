"use client";

import { ArrowLeft, Check, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Reveal } from "@/components/home/Reveal";
import { QueryState } from "@/components/ui/QueryState";
import { formatINR } from "@/lib/format";
import { useCheckoutPreview } from "@/lib/queries";
import type { CheckoutPreviewDto } from "@/lib/types";
import { BOOKING_CARD, BookingHeading, RISE, riseDelay } from "./BookingHeading";
import { CheckoutSummary } from "./CheckoutSummary";
import { ShippingForm } from "./ShippingForm";
import { StoreContact } from "./StoreContact";

const STEPS = ["Cart", "Checkout", "Confirmation"] as const;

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
        <Link href="/cart" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-ink">
          <ArrowLeft aria-hidden="true" size={16} />
          Back to cart
        </Link>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-v1 text-4xl text-heading">Checkout</h1>
          <Steps />
        </div>
        <QueryState
          query={preview}
          label="checkout"
          loading={<div className="h-96 animate-pulse rounded-xl bg-tile" />}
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

function Steps() {
  return (
    <ol aria-label="Checkout progress" className="flex items-center gap-2 text-sm">
      {STEPS.map((step, i) => {
        const done = i === 0;
        const current = i === 1;
        return (
          <li key={step} aria-current={current ? "step" : undefined} className={`flex items-center gap-2 ${RISE}`} style={riseDelay(i, 120)}>
            {i > 0 && <span aria-hidden="true" className="h-px w-6 bg-slate-300 sm:w-10" />}
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${current ? "ring-4 ring-amber-200" : ""} ${
                done ? "bg-ink text-white" : current ? "bg-brand text-brand-ink" : "bg-slate-200 text-slate-600"
              }`}
            >
              {done ? <Check size={14} /> : i + 1}
            </span>
            <span className={current ? "font-semibold text-ink" : "text-slate-600"}>
              {step}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderSummary({ preview }: { preview: CheckoutPreviewDto }) {
  return (
    <div className={BOOKING_CARD}>
      <section aria-labelledby="order-info">
        <BookingHeading id="order-info" icon={ShoppingBag}>
          Order info
        </BookingHeading>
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
