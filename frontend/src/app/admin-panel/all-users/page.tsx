import type { Metadata } from "next";
import { Suspense } from "react";
import { AllUsers } from "@/components/admin/AllUsers";

export const metadata: Metadata = { title: "Admin: All users" };

/** v1 path `/admin-panel/all-users` (F7-AC4…6). */
export default function AllUsersPage() {
  return (
    <Suspense>
      <AllUsers />
    </Suspense>
  );
}
