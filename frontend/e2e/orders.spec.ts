import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { field, signIn, signUp, uniqueEmail } from "./session";

// TC-ORD-30, TC-ORD-31 against the demo catalogue. The desktop and mobile projects run at the same time
// on one database, so each buys different products, and never the two lowest-stock ones (cart.spec).

type Product = { id: number; name: string; stock: number };

const visible = (locator: Locator) => locator.filter({ visible: true });

async function pickProducts(page: Page, projectName: string): Promise<[Product, Product]> {
  const response = await page.request.get("/api/products?size=100");
  const products = ((await response.json()).items as Product[])
    .filter((p) => p.stock > 1 && p.stock <= 99)
    .sort((a, b) => a.stock - b.stock)
    .slice(2) // left for cart.spec
    .reverse();
  const offset = projectName === "mobile" ? 2 : 0;
  expect(products.length).toBeGreaterThanOrEqual(offset + 2);
  return [products[offset]!, products[offset + 1]!];
}

/** Calls the API from inside the page as the app does: fresh CSRF cookie, echoed in the header. */
async function apiWithCsrf(page: Page, method: "PATCH", path: string, data: unknown) {
  const result = await page.evaluate(
    async ({ method, path, data }) => {
      await fetch("/api/auth/csrf", { credentials: "same-origin" });
      const cookie = document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="));
      const token = cookie ? decodeURIComponent(cookie.slice("XSRF-TOKEN=".length)) : "";
      const response = await fetch(path, {
        method,
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": token },
        body: JSON.stringify(data),
      });
      return { status: response.status, body: await response.text() };
    },
    { method, path, data },
  );
  expect(result.status, `${method} ${path} → ${result.status} ${result.body}`).toBeLessThan(300);
}

async function fillShipping(page: Page, pincode: string) {
  await field(page, "Full name").fill("Order Shopper");
  await field(page, "Email").fill("order.shopper@example.com");
  await field(page, "Mobile number").fill("0987654321");
  await field(page, "Pincode").fill(pincode);
  await field(page, "Address").fill("12 MG Road");
  await field(page, "City").fill("Delhi");
}

test("TC-ORD-30: checkout, confirmation, stock, history, cancel and restock", async ({ page }, testInfo) => {
  const [soldOut, other] = await pickProducts(page, testInfo.project.name);
  const email = uniqueEmail("orders");
  await signUp(page, "Order Shopper", email);
  await signIn(page, email);
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();

  // Add two products; take every unit of the first.
  for (const product of [soldOut, other]) {
    await page.goto(`/product/${product.id}`);
    await visible(page.getByRole("button", { name: "Add to Cart" })).first().click();
    await expect(page.getByText("Added to cart")).toBeVisible();
  }
  const cart = await (await page.request.get("/api/cart")).json();
  const line = cart.items.find((l: { product: { id: number } }) => l.product.id === soldOut.id);
  await apiWithCsrf(page, "PATCH", `/api/cart/items/${line.id}`, { quantity: soldOut.stock });

  await page.goto("/cart");
  await visible(page.getByRole("link", { name: "Proceed to checkout" })).click();
  await expect(page).toHaveURL(/\/booking$/);
  await expect(visible(page.getByRole("region", { name: "Payment info" }))).toContainText("Tax");
  await expectNoSeriousA11yIssues(page, "/booking");

  // A bad pincode is caught, then the order goes through (F5-AC4, F5-AC10).
  await fillShipping(page, "012345");
  await visible(page.getByRole("button", { name: "Place order" })).click();
  await expect(visible(page.getByText("Enter a 6-digit pincode"))).toBeVisible();
  await field(page, "Pincode").fill("110001");
  await visible(page.getByRole("button", { name: "Place order" })).click();
  await expect(page).toHaveURL(/\/history\/orders\/\d+\?placed=1$/);
  const banner = visible(page.getByRole("status").filter({ hasText: "Order placed" }));
  await expect(banner).toContainText(/SF-\d{4}-\d{6}/);
  const number = (await banner.locator("strong").textContent())!;
  await expect(visible(page.getByTestId("cart-badge"))).toHaveCount(0);

  // Every unit was bought (F5-AC7).
  await page.goto(`/product/${soldOut.id}`);
  await expect(visible(page.getByText("Not Available"))).toBeVisible();

  // On Shipping lists it (F6-AC1); cancel it (F6-AC6).
  await page.goto("/history");
  await expect(page).toHaveURL(/\/history\/shipped$/);
  const card = visible(page.getByRole("article").filter({ hasText: number }));
  await expect(card).toBeVisible();
  await expectNoSeriousA11yIssues(page, "/history/shipped");
  await card.getByRole("link", { name: `View details of order ${number}` }).click();
  await visible(page.getByRole("button", { name: "Cancel order" })).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel order" }).click();
  await expect(page.getByText(`Order ${number} cancelled`)).toBeVisible();

  await page.goto("/history/cancelled");
  await expect(visible(page.getByRole("article").filter({ hasText: number }))).toBeVisible();

  // The stock is back (F6-AC6).
  await page.goto(`/product/${soldOut.id}`);
  await expect(visible(page.getByRole("button", { name: "Add to Cart" })).first()).toBeVisible();
  const restored = await (await page.request.get(`/api/products/${soldOut.id}`)).json();
  expect(restored.stock).toBe(soldOut.stock);
});

test("TC-ORD-31: a guest opening /booking signs in and comes back", async ({ page }) => {
  const email = uniqueEmail("guest-booking");
  await signUp(page, "Guest Shopper", email);
  await page.goto("/booking");
  await expect(page).toHaveURL(/\/login\?next=%2Fbooking$/);
  await signIn(page, email);
  await expect(page).toHaveURL(/\/booking$/);
  await expect(visible(page.getByText("Your cart is empty"))).toBeVisible();
});
