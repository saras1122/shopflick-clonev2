import { Store } from "lucide-react";
import Link from "next/link";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import type { ProductSummaryDto } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";

/** "showcase" and "trending" are v1's home page cards (#37); "grid" and "scroller" serve every other page. */
export type CardVariant = "grid" | "scroller" | "showcase" | "trending";
type Props = { product: ProductSummaryDto; variant?: CardVariant };

const SIZES = {
  grid: "(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  scroller: "14rem",
  showcase: "(min-width: 1024px) 20rem, (min-width: 640px) 50vw, 100vw",
  trending: "20rem",
};

/** A product card (F2-AC11): image, brand, name, price, MRP, and Add to Cart or Not Available. */
export function ProductCard({ product, variant = "grid" }: Props) {
  if (variant === "showcase" || variant === "trending") return <HomeCard product={product} variant={variant} />;
  const href = `/product/${product.id}`;
  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        variant === "scroller" ? "w-56 shrink-0" : ""
      }`}
    >
      {/* #41: the image zooms gently and the card lifts on hover. The heart is the link's sibling (F13-AC1). */}
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-square overflow-hidden bg-tile">
          <ProductImage
            src={product.imageUrl}
            alt=""
            sizes={SIZES[variant]}
            className="p-4 mix-blend-multiply transition-transform duration-500 group-hover:scale-110 motion-reduce:transition-none"
          />
        </Link>
        <WishlistButton productId={product.id} productName={product.name} />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-600">{product.brand}</p>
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

/** v1's raised card (VerticalCard, "Top Shoes") and its flat card (VerticalCardProduct, "What's Trending"). */
const HOME_SHELL = {
  showcase:
    "rounded-lg p-4 shadow-[0_10px_20px_rgba(0,0,0,0.2),0_6px_6px_rgba(0,0,0,0.23)] transition-[transform,box-shadow] duration-300 hover:-translate-y-2 hover:shadow-[0_15px_25px_rgba(0,0,0,0.3),0_10px_10px_rgba(0,0,0,0.22)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
  trending: "w-[280px] shrink-0 rounded-sm shadow md:w-[320px]",
};

function HomeCard({ product, variant }: { product: ProductSummaryDto; variant: "showcase" | "trending" }) {
  const href = `/product/${product.id}`;
  const showcase = variant === "showcase";
  return (
    <article className={`flex h-full flex-col overflow-hidden bg-white ${HOME_SHELL[variant]}`}>
      <div className="relative shrink-0">
        <Link href={href} tabIndex={-1} aria-hidden="true" className={`group relative block bg-tile ${showcase ? "h-52 rounded-lg" : "h-48"}`}>
          <ProductImage src={product.imageUrl} alt="" sizes={SIZES[variant]} className="p-4 mix-blend-multiply transition-transform group-hover:scale-110" />
        </Link>
        <WishlistButton productId={product.id} productName={product.name} />
      </div>
      <div className={`flex flex-1 flex-col gap-2 ${showcase ? "pt-4" : "p-4"}`}>
        {showcase && (
          <p className="flex items-center gap-2 text-gray-600">
            <Store aria-hidden="true" size={14} />
            <span>
              By <span>{product.brand}</span>
            </span>
          </p>
        )}
        <h3 className={showcase ? "line-clamp-1 font-v1 font-semibold capitalize" : "line-clamp-1 font-medium md:text-lg"}>
          <Link href={href}>{product.name}</Link>
        </h3>
        {!showcase && <p className="capitalize text-gray-600">{product.category.label}</p>}
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <Price sellingPrice={product.sellingPrice} mrp={product.mrp} tone="offer" />
          {product.inStock ? (
            <AddToCartButton productId={product.id} variant="offer" />
          ) : (
            <p className="font-bold text-danger">Not Available</p>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ variant = "grid" }: { variant?: CardVariant }) {
  if (variant === "showcase" || variant === "trending") {
    const showcase = variant === "showcase";
    return (
      <div className={`animate-pulse bg-white ${HOME_SHELL[variant]}`}>
        <div className={`bg-tile ${showcase ? "h-52 rounded-lg" : "h-48"}`} />
        <div className={`space-y-3 ${showcase ? "pt-4" : "p-4"}`}>
          <div className="h-4 w-1/3 rounded-full bg-tile" />
          <div className="h-5 w-full rounded-full bg-tile" />
          <div className="h-6 w-full rounded-full bg-tile" />
        </div>
      </div>
    );
  }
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
