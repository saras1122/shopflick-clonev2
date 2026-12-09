import { redirect } from "next/navigation";

/** v1 path `/admin-panel` opens the users list (F7-AC2). */
export default function AdminPanelPage() {
  redirect("/admin-panel/all-users");
}
