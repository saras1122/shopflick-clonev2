import type { Metadata } from "next";
import { OrderHistory } from "@/components/order/OrderHistory";

export const metadata: Metadata = { title: "My orders: Cancelled" };

/** v1 path `/history/cancelled` (F6). */
export default function CancelledOrdersPage() {
  return <OrderHistory tab="cancelled" />;
}
