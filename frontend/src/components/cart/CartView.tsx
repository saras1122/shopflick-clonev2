"use client";

import { LogIn, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { QueryState } from "@/components/ui/QueryState";
import { CheckoutSteps, EmptyState, PageHeader, PRIMARY_BUTTON } from "@/components/ui/surface";
import { useCart, useSession } from "@/lib/queries";
import { CartLine } from "./CartLine";
import { CartSummary } from "./CartSummary";

function CartSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-xl bg-tile" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-tile" />
    </div>
  );
}

/** The cart page (F4-AC5…11): lines and summary, with loading, empty and error states. */
export function CartView() {
  const session = useSession();
  const cart = useCart();
  // The cart only loads for a signed-in user. A cookie the server no longer accepts (password changed
  // elsewhere, account removed) leaves the session empty, so say so instead of loading forever.
  if (session.status === "error") {
    return (
      <Page>
        <QueryState query={session} label="your session" loading={<CartSkeleton />}>
          {() => null}
        </QueryState>
      </Page>
    );
  }
  if (session.status === "success" && !session.data) {
    return (
      <Page>
        <div role="status">
          <EmptyState icon={LogIn} title="Please log in to see your cart">
            <Link href="/login?next=%2Fcart" className={PRIMARY_BUTTON}>
              Log in
            </Link>
          </EmptyState>
        </div>
      </Page>
    );
  }
  return (
    <Page>
      <QueryState
        query={cart}
        label="your cart"
        loading={<CartSkeleton />}
        isEmpty={(data) => data.items.length === 0}
        empty={
          <EmptyState icon={ShoppingCart} title="Your cart is empty">
            <Link href="/product-category" className={PRIMARY_BUTTON}>
              Shop now
            </Link>
          </EmptyState>
        }
      >
        {(data) => (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <ul aria-label="Cart items" className="space-y-4">
              {data.items.map((line, index) => (
                <CartLine key={line.id} line={line} index={index} />
              ))}
            </ul>
            <div className="lg:sticky lg:top-24">
              <CartSummary cart={data} />
            </div>
          </div>
        )}
      </QueryState>
    </Page>
  );
}

/** The cart's page frame: slate-100, the serif title and the checkout steps (#41). */
function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <PageHeader title="Cart" back={{ href: "/product-category", label: "Continue shopping" }} aside={<CheckoutSteps current={0} />} />
        {children}
      </div>
    </div>
  );
}
