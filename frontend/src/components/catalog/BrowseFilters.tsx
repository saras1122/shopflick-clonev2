"use client";

import { useId } from "react";
import { SORT_OPTIONS, type BrowseState } from "@/lib/browse-params";
import type { CategoryDto, ProductSort } from "@/lib/types";

type Props = {
  state: BrowseState;
  categories: CategoryDto[] | undefined;
  onSort: (sort: ProductSort) => void;
  onToggleCategory: (slug: string) => void;
};

/** Sort radios and category checkboxes (UI_DESIGN §5). Every change updates the URL. */
export function BrowseFilters({ state, categories, onSort, onToggleCategory }: Props) {
  const name = useId();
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
    </div>
  );
}
