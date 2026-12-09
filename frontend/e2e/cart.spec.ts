import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { signIn, signUp, uniqueEmail } from "./session";

// TC-CART-20 (F4-AC1…12) against the demo catalogue. Each project signs up its own shopper.
// Next 16 keeps the previous route mounted but hidden, so locators are limited to visible elements.

type Product = { id: number; name: string; stock: number };

const visible = (locator: Locator) => locator.filter({ visible: true });
const badge = (page: Page) => visible(page.getByTestId("cart-badge"));

/** The two in-stock products with the least stock (above 1), so "+ up to the limit" is short. */
async function pickProducts(page: Page): Promise<[Product, Product]> {
  const response = await page.request.get("/api/products?size=100");
  const products = ((await response.json()).items as Product[]).filter((p) => p.stock > 1).sort((a, b) => a.stock - b.stock);
  expect(products.length).toBeGreaterThanOrEqual(2);
  return [products[0]!, products[1]!];
}

test("TC-CART-20: guest asked to log in, add, buy, change quantity to the limit, remove, badge follows, logout hides it", async ({ page }) => {
  const [limited, other] = await pickProducts(page);
  const email = uniqueEmail("cart");
  await signUp(page, "Cart Shopper", email);

  // Guest: Add to Cart asks to log in, and the link comes back to this page (F4-AC4).
  await page.goto(`/product/${limited.id}`);
  await visible(page.getByRole("button", { name: "Add to Cart" })).first().click();
  await expect(page.getByText("Please log in")).toBeVisible();
  await page.getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL(new RegExp(`/login\\?next=%2Fproduct%2F${limited.id}$`));
  await signIn(page, email);
  await expect(page).toHaveURL(new RegExp(`/product/${limited.id}$`));
  await expect(badge(page)).toHaveCount(0);

  // Add (F4-AC1), then the same again (F4-AC3).
  await visible(page.getByRole("button", { name: "Add to Cart" })).first().click();
  await expect(page.getByText("Added to cart")).toBeVisible();
  await expect(badge(page)).toHaveText("1 item");
  await visible(page.getByRole("button", { name: "Add to Cart" })).first().click();
  await expect(page.getByText("Already in your cart")).toBeVisible();

  // Buy opens the cart (F4-AC2).
  await page.goto(`/product/${other.id}`);
  await visible(page.getByRole("button", { name: "Buy" })).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(badge(page)).toHaveText("2 items");
  await expect(visible(page.getByRole("list", { name: "Cart items" })).getByRole("listitem")).toHaveCount(2);
  await expectNoSeriousA11yIssues(page, "/cart");

  // + up to the stock, where it stops (F4-AC5); − brings it down (F4-AC6).
  const stepper = visible(page.getByRole("group", { name: `Quantity of ${limited.name}` }));
  const plus = stepper.getByRole("button", { name: "Increase quantity" });
  for (let quantity = 2; quantity <= limited.stock; quantity += 1) {
    await plus.click();
    await expect(stepper.locator("output")).toHaveText(String(quantity));
  }
  await expect(plus).toBeDisabled();
  await expect(badge(page)).toHaveText(`${limited.stock + 1} items`);
  await stepper.getByRole("button", { name: "Decrease quantity" }).click();
  await expect(stepper.locator("output")).toHaveText(String(limited.stock - 1));
  await expect(badge(page)).toHaveText(`${limited.stock} items`);

  // Remove (F4-AC7); the summary follows the server.
  await visible(page.getByRole("button", { name: `Remove ${other.name}` })).click();
  await expect(visible(page.getByRole("list", { name: "Cart items" })).getByRole("listitem")).toHaveCount(1);
  await expect(badge(page)).toHaveText(`${limited.stock - 1} items`);
  await expect(visible(page.getByRole("link", { name: "Proceed to checkout" }))).toHaveAttribute("href", "/booking");

  // Logout hides the badge (F4-AC12).
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
  await expect(badge(page)).toHaveCount(0);
});
