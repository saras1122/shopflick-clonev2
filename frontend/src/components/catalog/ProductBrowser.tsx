"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useOptimistic, useState } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { QueryState } from "@/components/ui/QueryState";
import { browseSearch, readBrowse, type BrowseState } from "@/lib/browse-params";
import { useCategories, useProductPages } from "@/lib/queries";
import type { ProductSort } from "@/lib/types";
import { BrowseFilters } from "./BrowseFilters";
import { ProductGrid, ProductGridSkeleton } from "./ProductGrid";

type Mode = "category" | "search";

/**
 * The shop and search pages (F2-AC3…10). The URL holds the whole state; this component only reads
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
      categories: selected.categories.includes(slug)
        ? selected.categories.filter((c) => c !== slug)
        : [...selected.categories, slug],
    });

  const total = products.data?.pages[0]?.totalItems;
  const filters = <BrowseFilters state={selected} categories={categories.data} onSort={onSort} onToggleCategory={onToggleCategory} />;

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold md:text-3xl">{title(mode, state, categories.data)}</h1>
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-gray-300 px-4 py-2 font-semibold lg:hidden"
        >
          <SlidersHorizontal aria-hidden="true" size={18} />
          Filters
        </button>
      </div>
      <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
        <aside aria-label="Filters" className="hidden lg:block">
          {filters}
        </aside>
        <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
          {filters}
        </Drawer>
        <section aria-label="Results">
          <p aria-live="polite" className="mb-3 text-muted">
            {total === undefined ? " " : `${total} ${total === 1 ? "result" : "results"}`}
          </p>
          <QueryState
            query={{ ...products, refetch: () => products.refetch() }}
            label="products"
            loading={<ProductGridSkeleton />}
            isEmpty={(data) => (data.pages[0]?.totalItems ?? 0) === 0}
            empty={
              <>
                <p className="text-lg font-semibold text-ink">No products found</p>
                <Link href="/product-category" className="mt-3 inline-block text-brand underline">
                  Back to the shop
                </Link>
              </>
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
                      className="rounded-full bg-brand px-6 py-2 font-semibold text-brand-ink disabled:opacity-60"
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
  );
}

function title(mode: Mode, state: BrowseState, categories: { slug: string; label: string }[] | undefined): string {
  if (mode === "search") return state.q ? `Results for “${state.q}”` : "All products";
  if (state.categories.length === 1) {
    return categories?.find((c) => c.slug === state.categories[0])?.label ?? "Shop";
  }
  return "Shop";
}
