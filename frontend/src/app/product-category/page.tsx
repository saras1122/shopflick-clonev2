import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductBrowser } from "@/components/catalog/ProductBrowser";
import { ProductGridSkeleton } from "@/components/catalog/ProductGrid";

export const metadata: Metadata = { title: "Shop" };

/** v1 path `/product-category?category=…&sort=…` (F2-AC3…7). */
export default function ProductCategoryPage() {
  return (
    <Suspense fallback={<BrowserFallback />}>
      <ProductBrowser mode="category" />
    </Suspense>
  );
}

function BrowserFallback() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 md:px-6">
      <ProductGridSkeleton />
    </div>
  );
}
