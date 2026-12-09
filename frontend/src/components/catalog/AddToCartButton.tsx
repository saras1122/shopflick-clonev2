"use client";

import { useCartActions } from "@/components/cart/use-cart-actions";

/** Add to Cart on cards and the product page (F4-AC1). Disabled while the request runs, so a double click adds once. */
export function AddToCartButton({
  productId,
  className = "",
  label = "Add to Cart",
}: {
  productId: number;
  className?: string;
  label?: string;
}) {
  const { addToCart, pending } = useCartActions(productId);
  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={pending}
      aria-busy={pending}
      className={`rounded-full border-2 border-black px-4 py-1.5 text-sm font-semibold hover:bg-black hover:text-white disabled:cursor-wait disabled:opacity-50 ${className}`}
    >
      {label}
    </button>
  );
}

/** Buy on the product page (F4-AC2): adds the product, then opens the cart. */
export function BuyButton({ productId, className = "" }: { productId: number; className?: string }) {
  const { buy, pending } = useCartActions(productId);
  return (
    <button
      type="button"
      onClick={buy}
      disabled={pending}
      aria-busy={pending}
      className={`rounded-full bg-black px-4 py-2 font-semibold text-white hover:bg-gray-800 disabled:cursor-wait disabled:opacity-50 ${className}`}
    >
      Buy
    </button>
  );
}
