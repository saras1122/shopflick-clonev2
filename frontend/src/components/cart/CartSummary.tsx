import Link from "next/link";
import { formatINR } from "@/lib/format";
import type { CartDto } from "@/lib/types";

/** Totals from the server and the checkout button (F4-AC9, F4-AC10). */
export function CartSummary({ cart }: { cart: CartDto }) {
  const blocked = cart.items.length === 0 || cart.items.some((line) => !line.available);
  const button = "block w-full rounded-full px-4 py-3 text-center font-semibold";
  return (
    <section aria-labelledby="cart-summary" className="rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
      <h2 id="cart-summary" className="mb-3 font-display text-xl font-bold">
        Summary
      </h2>
      <dl className="mb-4 space-y-2">
        <div className="flex justify-between">
          <dt>Total quantity</dt>
          <dd className="font-semibold">{cart.totalQuantity}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Total price</dt>
          <dd className="font-bold">{formatINR(cart.subtotal)}</dd>
        </div>
      </dl>
      {blocked ? (
        <>
          <button type="button" disabled aria-describedby="checkout-blocked" className={`${button} cursor-not-allowed bg-gray-300 text-gray-700`}>
            Proceed to checkout
          </button>
          <p id="checkout-blocked" className="mt-2 text-sm text-muted">
            {cart.items.length === 0 ? "Your cart is empty." : "Remove or reduce the items marked above to continue."}
          </p>
        </>
      ) : (
        <Link href="/booking" className={`${button} bg-brand text-brand-ink hover:no-underline`}>
          Proceed to checkout
        </Link>
      )}
    </section>
  );
}
