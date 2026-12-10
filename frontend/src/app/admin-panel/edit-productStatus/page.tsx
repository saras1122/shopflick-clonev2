import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminOrders } from "@/components/admin/AdminOrders";

export const metadata: Metadata = { title: "Admin: Orders" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/edit-productStatus` (F9). */
export default function EditProductStatusPage() {
  return (
    <Suspense>
      <AdminOrders />
    </Suspense>
  );
}
