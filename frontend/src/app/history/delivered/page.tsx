import type { Metadata } from "next";
import { OrderHistory } from "@/components/order/OrderHistory";

export const metadata: Metadata = { title: "My orders: Delivered" };

/** v1 path `/history/delivered` (F6). */
export default function DeliveredOrdersPage() {
  return <OrderHistory tab="delivered" />;
}
