import { ArrowRight, Receipt, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { CARD, CardHeading, PRIMARY_BUTTON, RISE } from "@/components/ui/surface";
import { formatINR } from "@/lib/format";
import type { CartDto } from "@/lib/types";

/** Totals from the server and the checkout button (F4-AC9, F4-AC10). */
export function CartSummary({ cart }: { cart: CartDto }) {
  const blocked = cart.items.length === 0 || cart.items.some((line) => !line.available);
  return (
    <section aria-labelledby="cart-summary" className={`${CARD} ${RISE}`}>
      <CardHeading id="cart-summary" icon={Receipt}>
        Summary
      </CardHeading>
      <dl className="mb-5 space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-600">Total quantity</dt>
          <dd className="font-medium text-ink">{cart.totalQuantity}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 text-base">
          <dt className="font-semibold text-ink">Total price</dt>
          <dd className="text-xl font-bold text-ink">{formatINR(cart.subtotal)}</dd>
        </div>
      </dl>
      {blocked ? (
        <>
          <button
            type="button"
            disabled
            aria-describedby="checkout-blocked"
            className="block w-full cursor-not-allowed rounded-lg bg-slate-200 px-4 py-3 text-center font-semibold text-slate-700"
          >
            Proceed to checkout
          </button>
          <p id="checkout-blocked" className="mt-2 text-sm text-muted">
            {cart.items.length === 0 ? "Your cart is empty." : "Remove or reduce the items marked above to continue."}
          </p>
        </>
      ) : (
        <Link href="/booking" className={`${PRIMARY_BUTTON} w-full`}>
          Proceed to checkout
          <ArrowRight aria-hidden="true" size={18} className="transition-transform group-hover:translate-x-1" />
        </Link>
      )}
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-600">
        <ShieldCheck aria-hidden="true" size={14} />
        Prices and stock are checked again when you place the order.
      </p>
    </section>
  );
}
