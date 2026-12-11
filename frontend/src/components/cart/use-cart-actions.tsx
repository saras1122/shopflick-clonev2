"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { isApiError } from "@/lib/api";
import { useAddToCart } from "@/lib/queries";

/** The page the shopper is on, so login can bring them back (F4-AC4). */
function currentPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function loginHref(next: string): string {
  return `/login?next=${encodeURIComponent(next)}`;
}

/** The "Please log in" toast with a link back to this page (F4-AC4); also used by Buy again (F15-AC9). */
export function toastPleaseLogIn() {
  toast.error("Please log in", {
    description: (
      <Link href={loginHref(currentPath())} className="font-semibold underline">
        Log in
      </Link>
    ),
  });
}

function isAlreadyInCart(error: unknown) {
  return isApiError(error) && error.code === "CART_ITEM_EXISTS";
}

function toastError(error: unknown) {
  toast.error(isApiError(error) ? error.detail : "Something went wrong. Please try again.");
}

/**
 * Add to Cart and Buy (F4-AC1…4). The server decides everything (stock, duplicates, sign-in);
 * these only turn its answer into a toast or a navigation.
 */
export function useCartActions(productId: number) {
  const router = useRouter();
  const add = useAddToCart();

  function addToCart() {
    add.mutate(productId, {
      onSuccess: () => toast.success("Added to cart"),
      onError: (error) => {
        if (isApiError(error) && error.status === 401) toastPleaseLogIn();
        else if (isAlreadyInCart(error)) toast.info("Already in your cart");
        else toastError(error);
      },
    });
  }

  function buy() {
    add.mutate(productId, {
      onSuccess: () => router.push("/cart"),
      onError: (error) => {
        if (isApiError(error) && error.status === 401) toastPleaseLogIn();
        else if (isAlreadyInCart(error)) router.push("/cart");
        else toastError(error);
      },
    });
  }

  return { addToCart, buy, pending: add.isPending };
}
