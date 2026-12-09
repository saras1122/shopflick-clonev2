import { expect, type Page } from "@playwright/test";

// Sign-up and sign-in steps shared by the e2e specs.

export const PASSWORD = "Password1";

/**
 * Next 16 (Cache Components) keeps the previous page mounted but hidden, so the sign-up form's
 * fields still exist after redirecting to /login. Only visible fields are ever the target.
 */
export function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true }).filter({ visible: true });
}

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

export async function signUp(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await field(page, "Name").fill(name);
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(PASSWORD);
  await field(page, "Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign Up" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Account created. Please sign in.")).toBeVisible();
}

export async function signIn(page: Page, email: string) {
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).filter({ visible: true }).click();
}

/**
 * The first admin from the stack's .env. CI copies .env.example, whose placeholder values are the
 * defaults here; a local stack with other values sets E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD.
 */
export async function signInAsAdmin(page: Page) {
  await page.goto("/login");
  await field(page, "Email").fill(process.env.E2E_ADMIN_EMAIL ?? "admin@example.com");
  await field(page, "Password").fill(process.env.E2E_ADMIN_PASSWORD ?? "change-me-please");
  await page.getByRole("button", { name: "Login" }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "Logout" }).filter({ visible: true })).toBeVisible();
}
