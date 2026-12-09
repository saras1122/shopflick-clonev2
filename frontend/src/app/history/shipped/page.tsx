import type { Metadata } from "next";
import { OrderHistory } from "@/components/order/OrderHistory";

export const metadata: Metadata = { title: "My orders: On Shipping" };

/** v1 path `/history/shipped` (F6). */
export default function ShippedOrdersPage() {
  return <OrderHistory tab="open" />;
}
