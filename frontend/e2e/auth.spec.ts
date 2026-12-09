import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { signIn, signUp, uniqueEmail } from "./session";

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
  await expect(page.locator("form").filter({ visible: true }).getByRole("alert")).toHaveText("Email or password is incorrect");
});

test("guarded pages send guests to login with next", async ({ page }) => {
  await page.goto("/cart");
  await expect(page).toHaveURL(/\/login\?next=%2Fcart$/);
});

test("login and sign-up pages have no serious accessibility violations", async ({ page }) => {
  for (const path of ["/login", "/sign-up"]) {
    await page.goto(path);
    await expectNoSeriousA11yIssues(page, path);
  }
});
