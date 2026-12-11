"use client";

import { ProductScroller } from "@/components/catalog/ProductScroller";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { QueryState } from "@/components/ui/QueryState";
import { headings } from "@/content/marketing";
import { DEFAULT_BROWSE, type BrowseState } from "@/lib/browse-params";
import { useProducts } from "@/lib/queries";
import { Reveal } from "./Reveal";

const SHOES: BrowseState = { ...DEFAULT_BROWSE, categories: ["shoes"] };
export const TOP_SHOES = 6;
export const TRENDING_SHOES = 12;
const THREE_COLUMNS = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

/** "Top Shoes": the first 6 active shoes as cards (F3-AC11). */
export function TopShoes() {
  const shoes = useProducts(SHOES, TOP_SHOES);
  return (
    <Reveal className="mx-auto max-w-5xl px-3 py-8 md:px-6">
      <section aria-labelledby="top-shoes">
        <h2 id="top-shoes" className="mb-6 text-center font-v1 text-3xl font-semibold text-heading md:text-4xl">
          {headings.topShoes}
        </h2>
        <QueryState
          query={shoes}
          label="shoes"
          loading={<ProductGridSkeleton count={TOP_SHOES} className={THREE_COLUMNS} variant="showcase" />}
          isEmpty={(page) => page.items.length === 0}
          empty="No shoes in stock yet."
        >
          {(page) => <ProductGrid products={page.items.slice(0, TOP_SHOES)} className={THREE_COLUMNS} variant="showcase" />}
        </QueryState>
      </section>
    </Reveal>
  );
}

/** "What's Trending": a horizontal scroller of shoes (F3-AC12). */
export function TrendingShoes() {
  const shoes = useProducts(SHOES, TRENDING_SHOES);
  const items = { ...shoes, data: shoes.data?.items };
  return (
    <Reveal className="mx-auto max-w-6xl px-3 py-8 md:px-6">
      <section aria-labelledby="trending">
        <h2 id="trending" className="mb-6 font-v1 text-3xl font-semibold text-heading md:text-4xl">
          {headings.trending}
        </h2>
        <ProductScroller label={headings.trending} query={items} empty="Nothing trending yet." variant="trending" />
      </section>
    </Reveal>
  );
}
