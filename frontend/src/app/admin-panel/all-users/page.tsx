import type { Metadata } from "next";
import { Suspense } from "react";
import { AllUsers } from "@/components/admin/AllUsers";

export const metadata: Metadata = { title: "Admin: All users" };

// AdminShell waits for the browser-side role check, so these pages are never instant (opts out of dev validation).
export const instant = false;

/** v1 path `/admin-panel/all-users` (F7-AC4…6). */
export default function AllUsersPage() {
  return (
    <Suspense>
      <AllUsers />
    </Suspense>
  );
}
