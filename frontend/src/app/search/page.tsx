import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductBrowser } from "@/components/catalog/ProductBrowser";
import { ProductGridSkeleton } from "@/components/catalog/ProductGrid";

export const metadata: Metadata = { title: "Search" };

/** v1 path `/search?q=…` (F2-AC8, F2-AC9): the same browser, with the text query. */
export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-3 py-6 md:px-6">
          <ProductGridSkeleton />
        </div>
      }
    >
      <ProductBrowser mode="search" />
    </Suspense>
  );
}
