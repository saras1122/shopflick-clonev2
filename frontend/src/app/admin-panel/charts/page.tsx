import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: Sales Analysis" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/charts` (F10-AC1). */
export default function ChartsPage() {
  return <AnalyticsView kind="sales" title="Sales Analysis" description="Orders and units sold per period, cancelled orders excluded." />;
}
