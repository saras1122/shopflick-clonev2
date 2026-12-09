import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: CityWise Analysis" };

/** v1 path `/admin-panel/delivery-analysis` (F10-AC1). */
export default function DeliveryAnalysisPage() {
  return <AnalyticsView kind="cities" title="CityWise Analysis" description="Orders per delivery city: the top 10, then Other." />;
}
