"use client";

import { QueryState, type QueryLike } from "@/components/ui/QueryState";
import { Scroller } from "@/components/ui/Scroller";
import type { ProductSummaryDto } from "@/lib/types";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

/** A horizontal row of product cards ("What's Trending", "Recommended Products"). */
export function ProductScroller({
  label,
  query,
  empty,
  variant = "scroller",
}: {
  label: string;
  query: QueryLike<ProductSummaryDto[]>;
  empty: string;
  variant?: "scroller" | "trending";
}) {
  return (
    <QueryState
      query={query}
      label={label.toLowerCase()}
      isEmpty={(items) => items.length === 0}
      empty={empty}
      loading={
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }, (_, i) => (
            <ProductCardSkeleton key={i} variant={variant} />
          ))}
        </div>
      }
    >
      {(items) => (
        <Scroller label={label}>
          {items.map((p) => (
            <li key={p.id} className="snap-start">
              <ProductCard product={p} variant={variant} />
            </li>
          ))}
        </Scroller>
      )}
    </QueryState>
  );
}
