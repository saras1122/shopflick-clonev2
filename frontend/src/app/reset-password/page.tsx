import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

/** The token is in the URL: keep it out of the Referer of any link on this page. */
export const metadata: Metadata = { title: "Reset password", referrer: "no-referrer" };

/** F11-AC3, F11-AC4: the page the emailed link opens. */
export default function ResetPasswordPage() {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-6 font-display text-3xl font-bold">Choose a new password</h1>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </section>
  );
}
