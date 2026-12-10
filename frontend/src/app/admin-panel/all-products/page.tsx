import type { Metadata } from "next";
import { Suspense } from "react";
import { AllProducts } from "@/components/admin/AllProducts";

export const metadata: Metadata = { title: "Admin: All products" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/all-products` (F8). */
export default function AllProductsPage() {
  return (
    <Suspense>
      <AllProducts />
    </Suspense>
  );
}
