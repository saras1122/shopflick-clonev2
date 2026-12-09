import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductView } from "@/components/catalog/ProductView";

export const metadata: Metadata = { title: "Product" };

/** v1 path `/product/[id]` (F2-AC12…16, F2-AC19). */
export default function ProductPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse px-3 py-6" />}>
      <ProductView />
    </Suspense>
  );
}
