import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetailView } from "@/components/order/OrderDetailView";

export const metadata: Metadata = { title: "Order" };

/** One order, and the confirmation after checkout with `?placed=1` (F5-AC10, F6-AC7). */
export default function OrderPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-4xl animate-pulse px-3 py-6" />}>
      <OrderDetailView />
    </Suspense>
  );
}
