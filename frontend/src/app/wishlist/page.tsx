import type { Metadata } from "next";
import { Suspense } from "react";
import { WishlistView } from "@/components/wishlist/WishlistView";

export const metadata: Metadata = { title: "Wishlist" };

/** `/wishlist` (F13-AC8). The proxy sends visitors without a session cookie to /login?next=/wishlist. */
export default function WishlistPage() {
  return (
    <Suspense>
      <WishlistView />
    </Suspense>
  );
}
