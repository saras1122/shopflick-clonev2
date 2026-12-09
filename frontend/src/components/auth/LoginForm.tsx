"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { isApiError } from "@/lib/api";
import { applyServerErrors } from "@/lib/form-errors";
import { useLogin } from "@/lib/queries";
import { safeNext } from "@/lib/safe-next";
import { loginSchema, type LoginInput } from "@/lib/schemas";
import { PasswordField } from "./PasswordField";
import { TextField } from "./TextField";

/** F1 sign-in (A3). Goes to `?next=` only when it is a same-origin path (F1-AC15). */
export function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const login = useLogin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: () => router.replace(safeNext(next)),
      onError: (error) => {
        if (applyServerErrors(error, setError, ["email", "password"])) return;
        setError("root", {
          message: isApiError(error) ? error.detail : "Something went wrong. Please try again.",
        });
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {errors.root?.message && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          {errors.root.message}
        </p>
      )}
      <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="text-muted">
          Forgot password?
        </Link>
      </div>
      <button
        type="submit"
        disabled={login.isPending}
        className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink disabled:opacity-60"
      >
        {login.isPending ? "Signing in…" : "Login"}
      </button>
      <p className="text-center text-sm text-muted">
        New to ShopFlick? <Link href="/sign-up" className="font-semibold text-ink">Create an account</Link>
      </p>
    </form>
  );
}
