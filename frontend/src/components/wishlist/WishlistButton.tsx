"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toastPleaseLogIn } from "@/components/cart/use-cart-actions";
import { isApiError } from "@/lib/api";
import { useRemoveFromWishlist, useSaveToWishlist, useWishlistIds } from "@/lib/queries";

export const WISHLIST_FULL_MESSAGE = "Your wishlist is full (100 items)";

const VARIANT = {
  /** On a card image: a white disc in the top right corner. */
  overlay: "absolute right-2 top-2 z-10 bg-white/90 shadow-sm hover:bg-white",
  /** On the product page, beside Add to Cart and Buy. */
  outline: "shrink-0 border-2 border-ink bg-white hover:bg-slate-50",
};

function toastError(error: unknown) {
  if (isApiError(error) && error.status === 401) toastPleaseLogIn();
  else if (isApiError(error) && error.code === "WISHLIST_FULL") toast.error(WISHLIST_FULL_MESSAGE);
  else toast.error(isApiError(error) ? error.detail : "Something went wrong. Please try again.");
}

/**
 * The heart (F13-AC1…5): saves or removes one product. Its state comes from the saved ids (W2), so a page of cards
 * makes one request. A guest's click reaches the server, which answers 401, and the toast offers to log in.
 * Always a sibling of the card's image link, never inside it, so there are no nested interactive elements.
 */
export function WishlistButton({
  productId,
  productName,
  variant = "overlay",
  className = "",
}: {
  productId: number;
  productName: string;
  variant?: keyof typeof VARIANT;
  className?: string;
}) {
  const ids = useWishlistIds();
  const save = useSaveToWishlist();
  const remove = useRemoveFromWishlist();
  const saved = ids.data?.productIds.includes(productId) ?? false;
  const pending = save.isPending || remove.isPending;

  function toggle() {
    if (saved) {
      remove.mutate(productId, { onSuccess: () => toast.success("Removed from wishlist"), onError: toastError });
    } else {
      save.mutate(productId, { onSuccess: () => toast.success("Saved to wishlist"), onError: toastError });
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      aria-busy={pending}
      aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-rose-600 transition-colors disabled:cursor-wait disabled:opacity-60 ${VARIANT[variant]} ${className}`}
    >
      <Heart aria-hidden="true" size={22} fill={saved ? "currentColor" : "none"} data-saved={saved} />
    </button>
  );
}
