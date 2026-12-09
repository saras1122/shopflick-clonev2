import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: Revenue Analysis" };

/** v1 path `/admin-panel/profit` (F10-AC1). */
export default function ProfitPage() {
  return <AnalyticsView kind="revenue" title="Revenue Analysis" description="Order subtotals per period, delivery fees excluded." />;
}
