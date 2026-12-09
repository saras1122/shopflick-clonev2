import { redirect } from "next/navigation";

/** v1 path `/history` opens the On Shipping tab (F6-AC1). */
export default function HistoryPage() {
  redirect("/history/shipped");
}
