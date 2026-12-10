"use client";

import { useCartActions } from "@/components/cart/use-cart-actions";

const BUTTON = {
  outline: "rounded-full border-2 border-black px-4 py-1.5 text-sm font-semibold hover:bg-black hover:text-white",
  offer: "rounded-full bg-offer px-3 py-0.5 text-sm text-white transition-colors hover:bg-cyan-700",
};

/** Add to Cart on cards and the product page (F4-AC1). Disabled while the request runs, so a double click adds once. */
export function AddToCartButton({
  productId,
  className = "",
  label = "Add to Cart",
  variant = "outline",
}: {
  productId: number;
  className?: string;
  label?: string;
  /** "offer": v1's blueviolet pill on the home page cards (#37). */
  variant?: "outline" | "offer";
}) {
  const { addToCart, pending } = useCartActions(productId);
  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={pending}
      aria-busy={pending}
      className={`${BUTTON[variant]} disabled:cursor-wait disabled:opacity-50 ${className}`}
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
