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

/** The shipping form (F5-AC4), as the server checks it: every value trimmed; mobile and pincode stay text. */
export const shippingSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name").max(100, "Full name must be at most 100 characters"),
  email: z.string().trim().min(1, "Enter your email").max(254, "Email is too long").pipe(z.email("Enter a valid email address")),
  mobile: z.string().trim().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number"),
  address: z.string().trim().min(1, "Enter your address").max(500, "Address must be at most 500 characters"),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit pincode"),
  city: z.string().trim().min(1, "Enter your city").max(100, "City must be at most 100 characters"),
});

export type ShippingInput = z.infer<typeof shippingSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
