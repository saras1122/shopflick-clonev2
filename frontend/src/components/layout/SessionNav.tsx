"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLogout, useSession } from "@/lib/queries";

/** Login link or Logout button, from GET /api/auth/me (F1-AC9, P-06). */
export function SessionNav() {
  const session = useSession();
  const logout = useLogout();
  const router = useRouter();

  if (session.isPending) {
    return <span className="inline-block h-9 w-20" aria-hidden="true" />;
  }

  if (session.data) {
    return (
      <button
        type="button"
        onClick={() =>
          logout.mutate(undefined, {
            onSuccess: () => {
              toast.success("You are signed out.");
              router.push("/");
            },
            onError: () => toast.error("Could not sign out. Please try again."),
          })
        }
        disabled={logout.isPending}
        className="rounded-full border border-white px-6 py-1 font-v1 font-bold tracking-[1px] text-white transition-colors hover:border-brand hover:bg-brand hover:text-black hover:no-underline disabled:opacity-60"
      >
        Logout
      </button>
    );
  }

  // Signed out, or /me failed: Login keeps the page usable.
  return (
    <Link href="/login" className="rounded-full border border-white px-6 py-1 font-v1 font-bold tracking-[1px] text-white transition-colors hover:border-brand hover:bg-brand hover:text-black hover:no-underline">
      Login
    </Link>
  );
}
