import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-6 font-display text-3xl font-bold">Login</h1>
      {/* useSearchParams (for ?next=) must render inside Suspense with Cache Components. */}
      <Suspense fallback={<div className="h-72 animate-pulse rounded-[var(--radius-card)] bg-gray-100" />}>
        <LoginForm />
      </Suspense>
    </section>
  );
}
