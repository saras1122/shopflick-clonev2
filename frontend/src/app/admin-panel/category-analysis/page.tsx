import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export const metadata: Metadata = { title: "Admin: Category Analysis" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/category-analysis` (F10-AC1). */
export default function CategoryAnalysisPage() {
  return <AnalyticsView kind="categories" title="Category Analysis" description="Units sold per category, cancelled orders excluded." />;
}
