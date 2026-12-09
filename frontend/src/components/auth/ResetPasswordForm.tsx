"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { isApiError } from "@/lib/api";
import { applyServerErrors } from "@/lib/form-errors";
import { useConfirmPasswordReset } from "@/lib/queries";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/schemas";
import { PasswordField } from "./PasswordField";

/** `/reset-password?token=` (F11-AC3, F11-AC4): a new password, or a way to ask for a new link. */
export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const confirmReset = useConfirmPasswordReset();
  const [invalid, setInvalid] = useState(token === "");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = handleSubmit((values) =>
    confirmReset.mutate(
      { ...values, token },
      {
        onSuccess: () => {
          toast.success("Password changed. Please sign in with your new password.");
          router.push("/login");
        },
        onError: (error) => {
          if (isApiError(error) && error.code === "INVALID_RESET_TOKEN") {
            setInvalid(true);
            return;
          }
          if (applyServerErrors(error, setError, ["password", "confirmPassword"])) return;
          setError("root", { message: isApiError(error) ? error.detail : "Something went wrong. Please try again." });
        },
      },
    ),
  );

  if (invalid) {
    return (
      <div role="alert" className="flex flex-col gap-4">
        <p className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          This reset link is invalid or has expired. Links work once, for 30 minutes.
        </p>
        <Link href="/forgot-password" className="rounded-full bg-brand px-5 py-2 text-center font-semibold text-brand-ink">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {errors.root?.message && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          {errors.root.message}
        </p>
      )}
      <PasswordField label="New password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <button
        type="submit"
        disabled={confirmReset.isPending}
        className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink disabled:opacity-60"
      >
        {confirmReset.isPending ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
