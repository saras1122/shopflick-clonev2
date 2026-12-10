import type { ProductSummaryDto } from "@/lib/types";
import { RISE, riseDelay } from "@/components/ui/surface";
import { type CardVariant, ProductCard, ProductCardSkeleton } from "./ProductCard";

const GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export function ProductGrid({
  products,
  className = GRID,
  variant = "grid",
}: {
  products: ProductSummaryDto[];
  className?: string;
  variant?: CardVariant;
}) {
  return (
    <ul className={className}>
      {products.map((p, index) => (
        <li key={p.id} className={RISE} style={riseDelay(index % 20, 50)}>
          <ProductCard product={p} variant={variant} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({
  count = 10,
  className = GRID,
  variant = "grid",
}: {
  count?: number;
  className?: string;
  variant?: CardVariant;
}) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} variant={variant} />
      ))}
    </div>
  );
}
