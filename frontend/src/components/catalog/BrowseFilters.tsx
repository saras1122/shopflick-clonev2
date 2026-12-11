"use client";

import { useId } from "react";
import { hasPriceOrStockFilter, SORT_OPTIONS, type BrowseState } from "@/lib/browse-params";
import { formatINR } from "@/lib/format";
import type { CategoryDto, ProductSort } from "@/lib/types";
import { PriceFilter } from "./PriceFilter";

type Props = {
  state: BrowseState;
  categories: CategoryDto[] | undefined;
  onSort: (sort: ProductSort) => void;
  onToggleCategory: (slug: string) => void;
  onPrice: (min: string | null, max: string | null) => void;
  onToggleInStock: () => void;
  onClearFilters: () => void;
};

/** The active price range for people to read, for example "₹500.00 – ₹2,000.00" (F14-AC7). */
export function priceRangeLabel(min: string | null, max: string | null): string | null {
  if (min !== null && max !== null) return `${formatINR(Number(min))} – ${formatINR(Number(max))}`;
  if (min !== null) return `${formatINR(Number(min))} and above`;
  if (max !== null) return `Up to ${formatINR(Number(max))}`;
  return null;
}

/**
 * Sort radios, category checkboxes, the price range and "In stock only" (UI_DESIGN §5, F14-AC5).
 * Every change updates the URL; Clear filters resets price and stock and keeps the rest (F14-AC7).
 */
export function BrowseFilters({ state, categories, onSort, onToggleCategory, onPrice, onToggleInStock, onClearFilters }: Props) {
  const name = useId();
  const range = priceRangeLabel(state.minPrice, state.maxPrice);

  function clear() {
    onClearFilters();
    // The button disappears with the filters; keep keyboard focus inside the panel.
    document.getElementById(`${name}-price-min`)?.focus();
  }
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 font-display text-lg font-bold">Sort by</legend>
        <div className="space-y-1">
          {SORT_OPTIONS.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-center gap-2 py-1">
              <input
                type="radio"
                name={`${name}-sort`}
                value={option.value}
                checked={state.sort === option.value}
                onChange={() => onSort(option.value)}
                className="h-4 w-4 accent-[var(--color-brand)]"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-display text-lg font-bold">Category</legend>
        {categories ? (
          <div className="space-y-1">
            {categories.map((c) => (
              <label key={c.slug} className="flex cursor-pointer items-center gap-2 py-1">
                <input
                  type="checkbox"
                  value={c.slug}
                  checked={state.categories.includes(c.slug)}
                  onChange={() => onToggleCategory(c.slug)}
                  className="h-4 w-4 accent-[var(--color-brand)]"
                />
                {c.label}
              </label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Loading categories…</p>
        )}
      </fieldset>
      <PriceFilter idPrefix={`${name}-price`} min={state.minPrice} max={state.maxPrice} onApply={onPrice} />
      <fieldset>
        <legend className="mb-2 font-display text-lg font-bold">Availability</legend>
        <label className="flex cursor-pointer items-center gap-2 py-1">
          <input
            type="checkbox"
            checked={state.inStock}
            onChange={onToggleInStock}
            className="h-4 w-4 accent-[var(--color-brand)]"
          />
          In stock only
        </label>
      </fieldset>
      {hasPriceOrStockFilter(state) && (
        <div className="space-y-2 border-t border-slate-200 pt-4 text-sm">
          {range && (
            <p>
              <span className="font-semibold">Price:</span> {range}
            </p>
          )}
          {state.inStock && <p>In stock only</p>}
          <button
            type="button"
            onClick={clear}
            className="min-h-11 font-semibold text-ink underline underline-offset-2 hover:text-brand-ink"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
