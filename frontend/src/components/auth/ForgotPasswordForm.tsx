"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { isApiError } from "@/lib/api";
import { applyServerErrors } from "@/lib/form-errors";
import { useRequestPasswordReset } from "@/lib/queries";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/schemas";
import { TextField } from "./TextField";

/** `/forgot-password` (F11-AC1): every email gets the same confirmation, so the page never tells who has an account. */
export function ForgotPasswordForm() {
  const requestReset = useRequestPasswordReset();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = handleSubmit((values) =>
    requestReset.mutate(values, {
      onError: (error) => {
        if (applyServerErrors(error, setError, ["email"])) return;
        setError("root", { message: isApiError(error) ? error.detail : "Something went wrong. Please try again." });
      },
    }),
  );

  if (requestReset.isSuccess) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900">{requestReset.data.message}</p>
        <p className="text-sm text-muted">
          No email? Check the address, or ask again in a few minutes.{" "}
          <button type="button" onClick={() => requestReset.reset()} className="font-semibold text-ink underline">
            Try another email
          </button>
        </p>
        <Link href="/login" className="text-center text-sm font-semibold text-ink">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-muted">Enter the email of your account and we will send you a link to choose a new password.</p>
      {errors.root?.message && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          {errors.root.message}
        </p>
      )}
      <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <button
        type="submit"
        disabled={requestReset.isPending}
        className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink disabled:opacity-60"
      >
        {requestReset.isPending ? "Sending…" : "Send reset link"}
      </button>
      <p className="text-center text-sm text-muted">
        Remembered it? <Link href="/login" className="font-semibold text-ink">Login</Link>
      </p>
    </form>
  );
}
