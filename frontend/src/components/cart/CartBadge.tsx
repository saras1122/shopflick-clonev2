"use client";

import { useCart, useSession } from "@/lib/queries";

/** Total quantity in the cart (F4-AC12). Hidden for guests and at 0; gone after logout (the cache is cleared). */
export function CartBadge({ className = "" }: { className?: string }) {
  const session = useSession();
  const cart = useCart();
  const count = session.data ? (cart.data?.totalQuantity ?? 0) : 0;
  if (count === 0) return null;
  return (
    <span
      data-testid="cart-badge"
      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold leading-none tracking-normal text-brand-ink ${className}`}
    >
      {count}
      <span className="sr-only">{count === 1 ? " item" : " items"}</span>
    </span>
  );
}
