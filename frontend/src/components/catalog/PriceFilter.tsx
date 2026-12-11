"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { priceFilterSchema, type PriceFilterInput } from "@/lib/schemas";

type Props = {
  /** Prefix for the input ids, so the panel can move focus to the min input. */
  idPrefix: string;
  min: string | null;
  max: string | null;
  onApply: (min: string | null, max: string | null) => void;
};

const INPUT =
  "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 aria-invalid:border-danger";

/**
 * The Price fieldset (F14-AC5): min and max in rupees, applied with the button or Enter. A bad number
 * or min > max shows an inline error and is not applied. The inputs follow the URL (Back, Clear filters).
 */
export function PriceFilter({ idPrefix, min, max, onApply }: Props) {
  const values = useMemo(() => ({ min: min ?? "", max: max ?? "" }), [min, max]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PriceFilterInput>({ resolver: zodResolver(priceFilterSchema), values });

  const onSubmit = handleSubmit((input) => onApply(input.min || null, input.max || null));
  const minId = `${idPrefix}-min`;
  const maxId = `${idPrefix}-max`;

  return (
    <form onSubmit={onSubmit} noValidate>
      <fieldset>
        <legend className="mb-2 font-display text-lg font-bold">Price</legend>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={minId} className="text-sm font-medium">
              Min (₹)
            </label>
            <input
              id={minId}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              aria-invalid={errors.min ? true : undefined}
              aria-describedby={errors.min ? `${minId}-error` : undefined}
              className={INPUT}
              {...register("min")}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={maxId} className="text-sm font-medium">
              Max (₹)
            </label>
            <input
              id={maxId}
              inputMode="decimal"
              autoComplete="off"
              placeholder="Any"
              aria-invalid={errors.max ? true : undefined}
              aria-describedby={errors.max ? `${maxId}-error` : undefined}
              className={INPUT}
              {...register("max")}
            />
          </div>
        </div>
        {errors.min?.message && (
          <p id={`${minId}-error`} className="mt-1 text-sm text-danger">
            {errors.min.message}
          </p>
        )}
        {errors.max?.message && (
          <p id={`${maxId}-error`} className="mt-1 text-sm text-danger">
            {errors.max.message}
          </p>
        )}
        <button
          type="submit"
          className="mt-3 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold shadow-sm transition-colors hover:bg-slate-50"
        >
          Apply
        </button>
      </fieldset>
    </form>
  );
}
