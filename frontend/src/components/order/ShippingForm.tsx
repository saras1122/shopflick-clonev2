"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/auth/TextField";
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
    <section aria-labelledby="shipping-info" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
      <h2 id="shipping-info" className="mb-3 font-display text-xl font-bold">
        Shipping info
      </h2>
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
        <TextField label="Full name" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextField
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          error={errors.mobile?.message}
          {...register("mobile")}
        />
        <TextField
          label="Pincode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          error={errors.pincode?.message}
          {...register("pincode")}
        />
        <div className="sm:col-span-2">
          <TextField label="Address" autoComplete="street-address" error={errors.address?.message} {...register("address")} />
        </div>
        <TextField label="City" autoComplete="address-level2" error={errors.city?.message} {...register("city")} />
        <button
          type="submit"
          disabled={placeOrder.isPending}
          className="self-end rounded-full bg-brand px-5 py-2.5 font-semibold text-brand-ink disabled:opacity-60 sm:col-span-2"
        >
          {placeOrder.isPending ? "Placing order…" : "Place order"}
        </button>
      </form>
    </section>
  );
}
