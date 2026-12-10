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
    <section aria-labelledby="shop-by-category" className="mx-auto flex max-w-7xl flex-col gap-4 px-3 py-8 md:flex-row md:items-center md:gap-8 md:px-6">
      <h2 id="shop-by-category" className="max-w-[10rem] shrink-0 font-v1 text-2xl font-semibold">
        {headings.categories}
      </h2>
      <div className="min-w-0 flex-1">
      <QueryState
        query={categories}
        label="categories"
        isEmpty={(data) => data.every((c) => c.productCount === 0)}
        empty="No categories to show yet."
        loading={
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-32 w-32 shrink-0 animate-pulse rounded-lg bg-tile md:h-36 md:w-40" />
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
                  <Link href={categoryHref(c.slug)} className="group flex w-32 flex-col items-center gap-1 text-center md:w-40">
                    <span className="relative block h-32 w-32 overflow-hidden rounded-lg bg-zinc-200 md:h-36 md:w-40">
                      <ProductImage src={c.imageUrl} alt="" sizes="10rem" className="p-2 mix-blend-multiply transition-transform group-hover:scale-125" />
                    </span>
                    <span className="text-sm capitalize md:text-base">{c.label}</span>
                  </Link>
                </li>
              ))}
          </Scroller>
        )}
      </QueryState>
      </div>
    </section>
  );
}
