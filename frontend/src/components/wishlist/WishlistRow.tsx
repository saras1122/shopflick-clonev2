"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Price } from "@/components/catalog/Price";
import { ProductImage } from "@/components/catalog/ProductImage";
import { CARD, RISE, riseDelay } from "@/components/ui/surface";
import { isApiError } from "@/lib/api";
import { useMoveToCart, useRemoveFromWishlist } from "@/lib/queries";
import type { WishlistItemDto } from "@/lib/types";

/** Why a saved product cannot go to the cart now (F13-AC8, F13-AC10), or null. */
export function wishlistWarning(item: WishlistItemDto): string | null {
  if (!item.available) return "No longer available";
  if (!item.product.inStock) return "Out of stock";
  return null;
}

const ACTION =
  "w-full rounded-lg px-4 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 md:w-auto";

function toastError(error: unknown, fallback: string) {
  toast.error(isApiError(error) ? error.detail : fallback);
}

/**
 * One saved product: image, brand, name, live price, status, and Move to cart / Remove (F13-AC8…10).
 * Stacked at phone width; one line per item from `md` up.
 */
export function WishlistRow({ item, index = 0 }: { item: WishlistItemDto; index?: number }) {
  const move = useMoveToCart();
  const remove = useRemoveFromWishlist();
  const { product } = item;
  const warning = wishlistWarning(item);
  const pending = move.isPending || remove.isPending;
  const href = `/product/${product.id}`;

  return (
    <li className={`group flex flex-col gap-4 ${CARD} p-4 md:flex-row md:items-center ${RISE}`} style={riseDelay(index)}>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-square w-full shrink-0 overflow-hidden rounded-lg bg-tile md:h-28 md:w-28"
      >
        <ProductImage src={product.imageUrl} alt="" sizes="(min-width: 768px) 7rem, 100vw" className="p-2 mix-blend-multiply" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-600">{product.brand}</p>
        <h2 className="line-clamp-2 font-semibold">
          <Link href={href}>{product.name}</Link>
        </h2>
        {warning && <p className="text-sm font-semibold text-danger">{warning}</p>}
      </div>
      <div className="md:w-40 md:text-right">
        <Price sellingPrice={product.sellingPrice} mrp={product.mrp} />
      </div>
      <div className="flex flex-col gap-2 md:w-44">
        <button
          type="button"
          onClick={() =>
            move.mutate(product.id, {
              onSuccess: () => toast.success(`Moved ${product.name} to your cart`),
              onError: (error) => toastError(error, "Could not move the item."),
            })
          }
          disabled={pending || warning !== null}
          aria-busy={move.isPending}
          className={`${ACTION} bg-brand text-brand-ink hover:brightness-95`}
        >
          Move to cart<span className="sr-only">: {product.name}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            remove.mutate(product.id, {
              onSuccess: () => toast.success("Removed from wishlist"),
              onError: (error) => toastError(error, "Could not remove the item."),
            })
          }
          disabled={pending}
          aria-busy={remove.isPending}
          className={`${ACTION} border border-slate-300 bg-white hover:bg-slate-50`}
        >
          Remove<span className="sr-only">: {product.name}</span>
        </button>
      </div>
    </li>
  );
}
