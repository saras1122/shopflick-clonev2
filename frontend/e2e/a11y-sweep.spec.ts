import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { field, signIn, signInAsAdmin, signUp, uniqueEmail } from "./session";

// T9.02 / T9.03: axe on every route of UI_DESIGN §2 (TC-A11Y-01…04), headers (TC-SEC-03), the session cookie
// (TC-SEC-09) and a keyboard-only checkout (TC-A11Y-05). Runs at 1280 and 360 px like every spec.

const visible = (locator: Locator) => locator.filter({ visible: true });

async function sweep(page: Page, paths: string[]) {
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBeLessThan(400);
    await expect(page.locator("main")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoSeriousA11yIssues(page, path);
  }
}

/** Presses Tab until the target has focus, and checks that focus is visible on it. */
async function tabTo(page: Page, target: Locator, maxPresses = 120) {
  for (let i = 0; i < maxPresses; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) {
      const ring = await target.evaluate((el) => {
        const style = getComputedStyle(el);
        return style.outlineStyle !== "none" || style.boxShadow !== "none";
      });
      expect(ring, "focus is visible").toBe(true);
      return;
    }
  }
  throw new Error(`Could not reach ${target} with Tab`);
}

test("TC-A11Y-01, TC-A11Y-03, TC-SEC-03: public pages and headers", async ({ page }) => {
  const products = (await (await page.request.get("/api/products?size=1")).json()).items as { id: number }[];
  const categories = (await (await page.request.get("/api/categories")).json()) as { slug: string }[];

  const home = await page.goto("/");
  const headers = home!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  const api = await page.request.get("/api/categories");
  expect(api.headers()["x-content-type-options"]).toBe("nosniff");
  expect(api.headers()["x-frame-options"]).toBe("DENY");
  expect(api.headers()["referrer-policy"]).toBeTruthy();

  await sweep(page, [
    "/",
    `/product-category?category=${categories[0]!.slug}&sort=price_asc`,
    "/search?q=a",
    `/product/${products[0]!.id}`,
    "/login",
    "/sign-up",
    "/forgot-password",
    "/reset-password?token=sweep",
    "/reset-password",
  ]);
});

test("TC-A11Y-02, TC-A11Y-05, TC-SEC-09: shopper pages, the session cookie and a keyboard-only checkout", async ({ page, context }) => {
  const products = (await (await page.request.get("/api/products?size=100")).json()).items as { id: number; stock: number }[];
  const best = products.reduce((a, b) => (b.stock > a.stock ? b : a));
  const email = uniqueEmail("sweep");
  await signUp(page, "Sweep Shopper", email);
  await signIn(page, email);
  await expect(visible(page.getByRole("button", { name: "Logout" }))).toBeVisible();

  const session = (await context.cookies()).find((c) => c.name === "SHOPFLICK_SESSION");
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe("Lax");
  expect(session?.secure).toBe(false); // SHOPFLICK_COOKIE_SECURE is false in the CI stack (plain HTTP)

  // Keyboard only from here: add to cart, go to checkout, fill the form, place the order.
  await page.goto(`/product/${best.id}`);
  await tabTo(page, visible(page.getByRole("button", { name: "Add to Cart" })).first());
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added to cart")).toBeVisible();
  await page.goto("/cart");
  await tabTo(page, visible(page.getByRole("link", { name: "Proceed to checkout" })));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/booking$/);
  const shipping: [string, string][] = [
    ["Full name", "Sweep Shopper"],
    ["Email", email],
    ["Mobile number", "0987654321"],
    ["Pincode", "110001"],
    ["Address", "12 MG Road"],
    ["City", "Delhi"],
  ];
  for (const [label, value] of shipping) {
    await tabTo(page, field(page, label));
    await page.keyboard.type(value);
  }
  await tabTo(page, visible(page.getByRole("button", { name: "Place order" })));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/history\/orders\/\d+\?placed=1$/);
  const orderPath = new URL(page.url()).pathname;

  await sweep(page, ["/cart", "/history", "/history/shipped", "/history/delivered", "/history/cancelled", orderPath]);
});

test("TC-A11Y-04: admin pages", async ({ page }) => {
  await signInAsAdmin(page);
  await sweep(page, [
    "/admin-panel/all-users",
    "/admin-panel/all-products",
    "/admin-panel/edit-productStatus",
    "/admin-panel/charts",
    "/admin-panel/delivery-analysis",
    "/admin-panel/category-analysis",
    "/admin-panel/profit",
  ]);
  await page.goto("/admin-panel/all-products");
  await visible(page.getByRole("button", { name: "Upload Product" })).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoSeriousA11yIssues(page, "product form");
});
