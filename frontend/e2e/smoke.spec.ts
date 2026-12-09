import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// TC-F0-10: the stack is up and the /api rewrite reaches the backend.
test("home page renders and has no serious accessibility violations", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "ShopFlick home" })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

test("the /api rewrite reaches the backend and issues a CSRF cookie", async ({ request }) => {
  const response = await request.get("/api/auth/csrf");
  expect(response.status()).toBe(204);
  expect(response.headers()["set-cookie"]).toContain("XSRF-TOKEN=");
});

test("unknown pages show the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
