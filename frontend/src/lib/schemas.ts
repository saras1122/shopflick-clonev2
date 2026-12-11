import { z } from "zod";
import { comparePrices, isPrice } from "./browse-params";

/** Client-side mirrors of the server's Bean Validation (ARCHITECTURE §4). The server stays the authority. */

/** The most of one product a cart line may hold (server: UpdateCartItemRequest `@Max(99)`). */
export const MAX_LINE_QUANTITY = 99;

export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length;
}

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email"),
  password: z.string().min(1, "Enter your password"),
});

const email = z.string().trim().min(1, "Enter your email").max(254, "Email is too long").pipe(z.email("Enter a valid email address"));

/** The sign-up password rules (F1-AC2), shared by the reset form (F11-AC3). */
const newPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .refine((value) => utf8Length(value) <= 72, "Password is too long (at most 72 bytes)");

const passwordsMatch = {
  path: ["confirmPassword"],
  message: "Passwords do not match",
};

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(100, "Name must be at most 100 characters"),
    email,
    password: newPassword,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, passwordsMatch);

/** A6 (F11-AC1). */
export const forgotPasswordSchema = z.object({ email });

/** A7 without the token, which comes from the link (F11-AC3). */
export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string().min(1, "Confirm your password") })
  .refine((data) => data.password === data.confirmPassword, passwordsMatch);

/** The shipping form (F5-AC4), as the server checks it: every value trimmed; mobile and pincode stay text. */
export const shippingSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name").max(100, "Full name must be at most 100 characters"),
  email: z.string().trim().min(1, "Enter your email").max(254, "Email is too long").pipe(z.email("Enter a valid email address")),
  mobile: z.string().trim().regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number"),
  address: z.string().trim().min(1, "Enter your address").max(500, "Address must be at most 500 characters"),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit pincode"),
  city: z.string().trim().min(1, "Enter your city").max(100, "City must be at most 100 characters"),
});

/** The price filter on the shop and search pages (F14-AC5), with the server's C2 rules. Empty means no bound. */
export const priceFilterSchema = z
  .object({
    min: z.string().trim().refine((v) => v === "" || isPrice(v), "Enter a min price like 499 or 499.99"),
    max: z.string().trim().refine((v) => v === "" || isPrice(v), "Enter a max price like 499 or 499.99"),
  })
  .refine((d) => d.min === "" || d.max === "" || !isPrice(d.min) || !isPrice(d.max) || comparePrices(d.min, d.max) <= 0, {
    path: ["max"],
    message: "Max price must be at least the min price",
  });

export type PriceFilterInput = z.infer<typeof priceFilterSchema>;
export type ShippingInput = z.infer<typeof shippingSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** Up to two decimals, as the server's @Digits(fraction = 2). */
const twoDecimals = (value: number) => Math.abs(Math.round(value * 100) - value * 100) < 1e-6;

const money = (missing: string) =>
  z
    .number({ error: missing })
    .min(0, "Must be 0 or more")
    .max(9_999_999.99, "Must be at most 9,999,999.99")
    .refine(twoDecimals, "Use at most 2 decimals");

const prices = z.object({ mrp: money("Enter the MRP"), sellingPrice: money("Enter the selling price") });

/** The product form (F8-AC2), mirroring ProductRequest. Images are picked and uploaded separately. */
export const productSchema = z
  .object({
    name: z.string().trim().min(1, "Enter the product name").max(200, "Name must be at most 200 characters"),
    brand: z.string().trim().min(1, "Enter the brand").max(100, "Brand must be at most 100 characters"),
    categorySlug: z.string().min(1, "Choose a category"),
    images: z
      .array(z.object({ id: z.string(), url: z.string() }))
      .min(1, "Add at least one image")
      .max(8, "At most 8 images"),
    mrp: money("Enter the MRP"),
    sellingPrice: money("Enter the selling price"),
    stock: z
      .number({ error: "Enter the stock" })
      .min(0, "Must be 0 or more")
      .max(1_000_000, "Must be at most 1,000,000")
      // A refinement, not .int(): a failed .int() stops the price check below from running.
      .refine(Number.isInteger, "Stock must be a whole number"),
    description: z.string().trim().max(4000, "Description must be at most 4000 characters"),
  })
  .refine((data) => data.sellingPrice <= data.mrp, {
    path: ["sellingPrice"],
    message: "Selling price must not be more than the MRP",
    // Checked as soon as both prices are valid, even while other fields still have errors.
    when: (payload) => prices.safeParse(payload.value).success,
  });

export type ProductInput = z.infer<typeof productSchema>;

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
