"use client";

import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { QueryState } from "@/components/ui/QueryState";
import { Scroller } from "@/components/ui/Scroller";
import { headings } from "@/content/marketing";
import { categoryHref } from "@/lib/browse-params";
import { useCategories } from "@/lib/queries";

/** "Shop by category" (F3-AC9): categories with at least one active product, each a link to its shop page. */
export function CategoryStrip() {
  const categories = useCategories();
  return (
    <section aria-labelledby="shop-by-category" className="mx-auto max-w-7xl px-3 py-8 md:px-6">
      <h2 id="shop-by-category" className="mb-6 font-display text-2xl font-semibold">
        {headings.categories}
      </h2>
      <QueryState
        query={categories}
        label="categories"
        isEmpty={(data) => data.every((c) => c.productCount === 0)}
        empty="No categories to show yet."
        loading={
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-24 w-24 shrink-0 animate-pulse rounded-full bg-gray-200" />
            ))}
          </div>
        }
      >
        {(data) => (
          <Scroller label="Categories">
            {data
              .filter((c) => c.productCount > 0)
              .map((c) => (
                <li key={c.slug} className="snap-start">
                  <Link href={categoryHref(c.slug)} className="flex w-24 flex-col items-center gap-2 text-center md:w-28">
                    <span className="relative block h-20 w-20 overflow-hidden rounded-full bg-surface-alt md:h-24 md:w-24">
                      <ProductImage src={c.imageUrl} alt="" sizes="6rem" className="p-3 mix-blend-multiply" />
                    </span>
                    <span className="text-sm font-medium capitalize">{c.label}</span>
                  </Link>
                </li>
              ))}
          </Scroller>
        )}
      </QueryState>
    </section>
  );
}
