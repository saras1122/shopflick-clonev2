import Link from "next/link";
import type { ProductSummaryDto } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";

type Props = { product: ProductSummaryDto; variant?: "grid" | "scroller" };

const SIZES = {
  grid: "(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  scroller: "14rem",
};

/** A product card (F2-AC11): image, brand, name, price, MRP, and Add to Cart or Not Available. */
export function ProductCard({ product, variant = "grid" }: Props) {
  const href = `/product/${product.id}`;
  return (
    <article
      className={`flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-gray-200 bg-white shadow-sm ${
        variant === "scroller" ? "w-56 shrink-0" : ""
      }`}
    >
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-square bg-surface-alt">
        <ProductImage src={product.imageUrl} alt="" sizes={SIZES[variant]} className="p-4" />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-sm text-muted">{product.brand}</p>
        <h3 className="line-clamp-2 font-semibold">
          <Link href={href}>{product.name}</Link>
        </h3>
        <p className="text-sm capitalize text-muted">{product.category.label}</p>
        <div className="mt-auto flex flex-col gap-2 pt-2">
          <Price sellingPrice={product.sellingPrice} mrp={product.mrp} />
          {product.inStock ? <AddToCartButton productId={product.id} /> : <p className="font-bold text-danger">Not Available</p>}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ variant = "grid" }: { variant?: "grid" | "scroller" }) {
  return (
    <div className={`animate-pulse rounded-[var(--radius-card)] border border-gray-200 ${variant === "scroller" ? "w-56 shrink-0" : ""}`}>
      <div className="aspect-square bg-gray-200" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/3 rounded bg-gray-200" />
        <div className="h-4 w-full rounded bg-gray-200" />
        <div className="h-4 w-1/2 rounded bg-gray-200" />
      </div>
    </div>
  );
}
