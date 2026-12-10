import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: CityWise Analysis" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/delivery-analysis` (F10-AC1). */
export default function DeliveryAnalysisPage() {
  return <AnalyticsView kind="cities" title="CityWise Analysis" description="Orders per delivery city: the top 10, then Other." />;
}
