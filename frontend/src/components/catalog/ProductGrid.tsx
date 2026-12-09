import type { ProductSummaryDto } from "@/lib/types";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

const GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export function ProductGrid({ products, className = GRID }: { products: ProductSummaryDto[]; className?: string }) {
  return (
    <ul className={className}>
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 10, className = GRID }: { count?: number; className?: string }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
