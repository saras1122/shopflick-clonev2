import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "Password1";

function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function signUp(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign Up" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Account created. Please sign in.")).toBeVisible();
}

async function signIn(page: Page, email: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
}

// TC-AUTH-22 (F1-AC7, F1-AC9, F1-AC12)
test("sign up, sign in, keep the session on reload, sign out, then switch users", async ({ page }) => {
  const first = uniqueEmail("first");
  const second = uniqueEmail("second");

  await signUp(page, "First Shopper", first);
  await signIn(page, first);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);

  await signUp(page, "Second Shopper", second);
  await signIn(page, second);
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
  const me = await (await page.request.get("/api/auth/me")).json();
  expect(me.email).toBe(second);
});

test("wrong password shows one message", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, uniqueEmail("nobody"));
  await expect(page.locator("form").getByRole("alert")).toHaveText("Email or password is incorrect");
});

test("guarded pages send guests to login with next", async ({ page }) => {
  await page.goto("/cart");
  await expect(page).toHaveURL(/\/login\?next=%2Fcart$/);
});

test("login and sign-up pages have no serious accessibility violations", async ({ page }) => {
  for (const path of ["/login", "/sign-up"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical"), path).toEqual([]);
  }
});
