"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { isApiError } from "@/lib/api";
import { applyServerErrors } from "@/lib/form-errors";
import { useRegister } from "@/lib/queries";
import { signUpSchema, type SignUpInput } from "@/lib/schemas";
import { PasswordField } from "./PasswordField";
import { TextField } from "./TextField";

/** F1 sign-up (A2). On success the user goes to /login with a toast (F1-AC7). */
export function SignUpForm() {
  const router = useRouter();
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });

  const onSubmit = handleSubmit((values) =>
    registerUser.mutate(values, {
      onSuccess: () => {
        toast.success("Account created. Please sign in.");
        router.push("/login");
      },
      onError: (error) => {
        if (applyServerErrors(error, setError, ["name", "email", "password", "confirmPassword"])) return;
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
      <TextField label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <button
        type="submit"
        disabled={registerUser.isPending}
        className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink disabled:opacity-60"
      >
        {registerUser.isPending ? "Creating account…" : "Sign Up"}
      </button>
      <p className="text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-semibold text-ink">Login</Link>
      </p>
    </form>
  );
}
