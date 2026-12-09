import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminOrders } from "@/components/admin/AdminOrders";

export const metadata: Metadata = { title: "Admin: Orders" };

/** v1 path `/admin-panel/edit-productStatus` (F9). */
export default function EditProductStatusPage() {
  return (
    <Suspense>
      <AdminOrders />
    </Suspense>
  );
}
