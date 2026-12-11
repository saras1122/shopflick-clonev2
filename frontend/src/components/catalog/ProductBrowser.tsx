"use client";

import { SearchX, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useOptimistic, useState } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { CARD, EmptyState, PRIMARY_BUTTON, RISE } from "@/components/ui/surface";
import { QueryState } from "@/components/ui/QueryState";
import { browseSearch, hasPriceOrStockFilter, readBrowse, type BrowseState } from "@/lib/browse-params";
import { useCategories, useProductPages } from "@/lib/queries";
import type { ProductSort } from "@/lib/types";
import { BrowseFilters } from "./BrowseFilters";
import { ProductGrid, ProductGridSkeleton } from "./ProductGrid";

type Mode = "category" | "search";

/**
 * The shop and search pages (F2-AC3…10, F14). The URL holds the whole state; this component only reads
 * it and pushes new URLs, so a reload or Back shows the same results. The filter controls show the
 * new choice at once (an optimistic copy of the state) while the navigation commits.
 */
export function ProductBrowser({ mode }: { mode: Mode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const parsed = readBrowse(params);
  const state: BrowseState = mode === "search" ? parsed : { ...parsed, q: "" };

  const [filtersOpen, setFiltersOpen] = useState(false);
  const products = useProductPages(state);
  const categories = useCategories();

  const [selected, showSelected] = useOptimistic(state);

  function update(next: BrowseState) {
    startTransition(() => {
      showSelected(next);
      router.push(`${pathname}${browseSearch(next, mode === "search")}`, { scroll: false });
    });
  }
  const onSort = (sort: ProductSort) => update({ ...selected, sort });
  const onToggleCategory = (slug: string) =>
    update({
      ...selected,
      categories: selected.categories.includes(slug) ? selected.categories.filter((c) => c !== slug) : [...selected.categories, slug],
    });
  const onPrice = (minPrice: string | null, maxPrice: string | null) => update({ ...selected, minPrice, maxPrice });
  const onToggleInStock = () => update({ ...selected, inStock: !selected.inStock });
  const onClearFilters = () => update({ ...selected, minPrice: null, maxPrice: null, inStock: false });

  const total = products.data?.pages[0]?.totalItems;
  const filters = (
    <BrowseFilters
      state={selected}
      categories={categories.data}
      onSort={onSort}
      onToggleCategory={onToggleCategory}
      onPrice={onPrice}
      onToggleInStock={onToggleInStock}
      onClearFilters={onClearFilters}
    />
  );

  return (
    <div className="bg-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className={`font-v1 text-4xl text-heading ${RISE}`}>{title(mode, state, categories.data)}</h1>
            <p aria-live="polite" className="mt-1 text-slate-600">
              {total === undefined ? " " : `${total} ${total === 1 ? "result" : "results"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold shadow-sm lg:hidden"
          >
            <SlidersHorizontal aria-hidden="true" size={18} />
            Filters
          </button>
        </div>
        <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:items-start lg:gap-8">
          <aside aria-label="Filters" className={`hidden lg:sticky lg:top-24 lg:block ${CARD} ${RISE}`}>
            {filters}
          </aside>
          <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
            {filters}
          </Drawer>
          <section aria-label="Results">
            <QueryState
              query={{ ...products, refetch: () => products.refetch() }}
              label="products"
              loading={<ProductGridSkeleton />}
              isEmpty={(data) => (data.pages[0]?.totalItems ?? 0) === 0}
              empty={
                <EmptyState icon={SearchX} title="No products found">
                  {hasPriceOrStockFilter(state) && (
                    <button type="button" onClick={onClearFilters} className={PRIMARY_BUTTON}>
                      Clear filters
                    </button>
                  )}
                  <Link href="/product-category" className={hasPriceOrStockFilter(state) ? "font-semibold text-ink underline" : PRIMARY_BUTTON}>
                    Back to the shop
                  </Link>
                </EmptyState>
              }
            >
              {(data) => (
                <>
                  <ProductGrid products={data.pages.flatMap((p) => p.items)} />
                  {products.hasNextPage && (
                    <div className="mt-6 text-center">
                      <button
                        type="button"
                        onClick={() => products.fetchNextPage()}
                        disabled={products.isFetchingNextPage}
                        className={PRIMARY_BUTTON}
                      >
                        {products.isFetchingNextPage ? "Loading…" : "Load more"}
                      </button>
                    </div>
                  )}
                </>
              )}
            </QueryState>
          </section>
        </div>
      </div>
    </div>
  );
}

function title(mode: Mode, state: BrowseState, categories: { slug: string; label: string }[] | undefined): string {
  if (mode === "search") return state.q ? `Results for “${state.q}”` : "All products";
  if (state.categories.length === 1) {
    return categories?.find((c) => c.slug === state.categories[0])?.label ?? "Shop";
  }
  return "Shop";
}
