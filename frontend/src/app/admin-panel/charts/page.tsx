import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: Sales Analysis" };

/** v1 path `/admin-panel/charts` (F10-AC1). */
export default function ChartsPage() {
  return <AnalyticsView kind="sales" title="Sales Analysis" description="Orders and units sold per period, cancelled orders excluded." />;
}
