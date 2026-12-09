import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Cart" };

/** v1 path `/cart` (F4). The proxy sends guests to /login?next=/cart. */
export default function CartPage() {
  return <CartView />;
}
