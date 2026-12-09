import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password" };

/** F11-AC1, F11-AC8: the login page's "Forgot password?" link (v1's page was empty). */
export default function ForgotPasswordPage() {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-6 font-display text-3xl font-bold">Forgot password</h1>
      <ForgotPasswordForm />
    </section>
  );
}
