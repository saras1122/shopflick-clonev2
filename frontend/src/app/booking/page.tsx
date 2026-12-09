import type { Metadata } from "next";
import { CheckoutView } from "@/components/order/CheckoutView";

export const metadata: Metadata = { title: "Checkout" };

/** v1 path `/booking` (F5). The proxy sends guests to /login?next=/booking (F5-AC16). */
export default function BookingPage() {
  return <CheckoutView />;
}
