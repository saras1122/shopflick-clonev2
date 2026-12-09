import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

/** The admin panel (F7-AC2). The proxy sends visitors without a session to /login first. */
export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
