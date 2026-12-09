import { z } from "zod";

/** Client-side mirrors of the server's Bean Validation (ARCHITECTURE §4). The server stays the authority. */

export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length;
}

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email"),
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(100, "Name must be at most 100 characters"),
    email: z.string().trim().min(1, "Enter your email").max(254, "Email is too long").pipe(z.email("Enter a valid email address")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters")
      .refine((value) => utf8Length(value) <= 72, "Password is too long (at most 72 bytes)"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
