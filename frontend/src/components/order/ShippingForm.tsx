"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/auth/TextField";
import { BOOKING_CARD, BookingHeading, RISE, riseDelay } from "./BookingHeading";
import { isApiError } from "@/lib/api";
import { usePlaceOrder, useRefreshCart } from "@/lib/queries";
import { shippingSchema, type ShippingInput } from "@/lib/schemas";
import type { ShortageLine } from "@/lib/types";

const FIELDS = ["fullName", "email", "mobile", "address", "pincode", "city"] as const;

type Problem = { kind: "shortage"; lines: ShortageLine[] } | { kind: "cart"; message: string } | null;

/**
 * Shipping info and **Place order** (F5-AC4, F5-AC10). The server checks everything again: its field
 * errors land under the fields, and a stock problem lists the short lines with a way back to the cart.
 */
export function ShippingForm({ onStale }: { onStale: () => void }) {
  const router = useRouter();
  const placeOrder = usePlaceOrder();
  const refreshCart = useRefreshCart();
  const [problem, setProblem] = useState<Problem>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ShippingInput>({ resolver: zodResolver(shippingSchema) });

  const onSubmit = handleSubmit((values) => {
    setProblem(null);
    placeOrder.mutate(values, {
      onSuccess: (order) => router.push(`/history/orders/${order.id}?placed=1`),
      onError: (error) => {
        if (!isApiError(error)) {
          setError("root", { message: "Something went wrong. Please try again." });
          return;
        }
        if (error.code === "INSUFFICIENT_STOCK") {
          setProblem({ kind: "shortage", lines: (error.problem.lines as ShortageLine[] | undefined) ?? [] });
          onStale();
          refreshCart();
          return;
        }
        if (error.code === "CART_EMPTY" || error.code === "PRODUCT_UNAVAILABLE") {
          setProblem({ kind: "cart", message: error.detail });
          onStale();
          refreshCart();
          return;
        }
        let shown = false;
        for (const fieldError of error.errors) {
          const field = FIELDS.find((f) => `shipping.${f}` === fieldError.field || f === fieldError.field);
          if (field) {
            setError(field, { type: "server", message: fieldError.message });
            shown = true;
          }
        }
        if (!shown) setError("root", { message: error.detail });
      },
    });
  });

  return (
    <section aria-labelledby="shipping-info" className={BOOKING_CARD}>
      <BookingHeading id="shipping-info" icon={MapPin}>
        Shipping info
      </BookingHeading>
      {problem && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-danger">
          {problem.kind === "shortage" ? (
            <>
              <p className="font-semibold">Some items are no longer available in that quantity:</p>
              <ul className="my-2 list-disc pl-5">
                {problem.lines.map((line) => (
                  <li key={line.productId}>
                    {line.name}: you asked for {line.requested}, {line.available === 0 ? "none are" : `only ${line.available}`} left
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mb-2 font-semibold">{problem.message}</p>
          )}
          <Link href="/cart" className="font-semibold text-ink underline">
            Review cart
          </Link>
        </div>
      )}
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {errors.root?.message && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger sm:col-span-2">
            {errors.root.message}
          </p>
        )}
        <div className={`sm:col-span-2 ${RISE}`} style={riseDelay(1)}>
          <TextField className="bg-white" label="Full name" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        </div>
        <div className={RISE} style={riseDelay(2)}>
          <TextField className="bg-white" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        </div>
        <div className={RISE} style={riseDelay(2)}>
          <TextField
            className="bg-white"
            label="Mobile number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={10}
            error={errors.mobile?.message}
            {...register("mobile")}
          />
        </div>
        <div className={`sm:col-span-2 ${RISE}`} style={riseDelay(3)}>
          <TextField className="bg-white" label="Address" autoComplete="street-address" error={errors.address?.message} {...register("address")} />
        </div>
        <div className={RISE} style={riseDelay(4)}>
          <TextField className="bg-white" label="City" autoComplete="address-level2" error={errors.city?.message} {...register("city")} />
        </div>
        <div className={RISE} style={riseDelay(4)}>
          <TextField
            className="bg-white"
            label="Pincode"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            error={errors.pincode?.message}
            {...register("pincode")}
          />
        </div>
        <button
          type="submit"
          disabled={placeOrder.isPending}
          style={riseDelay(5)}
          className={`group mt-2 flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand hover:text-brand-ink hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:opacity-60 motion-reduce:transform-none sm:col-span-2 ${RISE}`}
        >
          <Lock aria-hidden="true" size={16} className="transition-transform group-hover:scale-110" />
          {placeOrder.isPending ? "Placing order…" : "Place order"}
        </button>
      </form>
    </section>
  );
}
