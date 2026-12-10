import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: Revenue Analysis" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/profit` (F10-AC1). */
export default function ProfitPage() {
  return <AnalyticsView kind="revenue" title="Revenue Analysis" description="Order subtotals per period, delivery fees excluded." />;
}
