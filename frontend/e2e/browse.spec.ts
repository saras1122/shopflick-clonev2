import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// Phase 3 journeys against the demo catalogue (seeded with SHOPFLICK_SEED_DEMO=true).
// Next 16 keeps the previous route mounted but hidden, so locators are limited to visible elements.

const visible = (locator: Locator) => locator.filter({ visible: true });

function isNarrow(page: Page) {
  return (page.viewportSize()?.width ?? 1280) < 1024;
}

async function expectNoSeriousA11yIssues(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
}

/** The filter controls: the sidebar at ≥ 1024 px, a drawer below. */
async function openFilters(page: Page): Promise<Locator> {
  if (!isNarrow(page)) return visible(page.getByRole("complementary", { name: "Filters" }));
  await visible(page.getByRole("button", { name: "Filters" })).click();
  return page.getByRole("dialog", { name: "Filters" });
}

async function search(page: Page, text: string) {
  if ((page.viewportSize()?.width ?? 1280) < 768) {
    await page.getByRole("button", { name: "Open search" }).click();
  }
  await page.getByRole("searchbox", { name: "Search products" }).fill(text);
}

function sellingPrices(page: Page) {
  return visible(page.getByRole("article")).evaluateAll((cards) =>
    cards.map((card) => {
      const text = card.querySelector("p span.font-bold")?.textContent ?? "";
      return Number(text.replace(/[^\d.]/g, ""));
    }),
  );
}

test("TC-CAT-24: browse, filter, sort, open products, search and come back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("list", { name: "Categories" }).getByRole("link", { name: "Airpodes" }).click();
  await expect(page).toHaveURL(/\/product-category\?category=airpodes$/);
  await expect(visible(page.getByRole("heading", { level: 1 }))).toHaveText("Airpodes");

  const filters = await openFilters(page);
  await filters.getByRole("checkbox", { name: "Earphones" }).check();
  await expect(page).toHaveURL(/category=airpodes&category=earphones$/);
  await filters.getByRole("radio", { name: "Price: low to high" }).check();
  await expect(page).toHaveURL(/category=airpodes&category=earphones&sort=price_asc$/);
  if (isNarrow(page)) await page.keyboard.press("Escape");

  await expect(visible(page.getByText(/^\d+ results?$/))).toHaveText("10 results");
  await expect(visible(page.getByRole("article"))).toHaveCount(10);
  const prices = await sellingPrices(page);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));

  // Reloading keeps the selection (F2-AC3).
  await page.reload();
  await expect(visible(page.getByText(/^\d+ results?$/))).toHaveText("10 results");

  await visible(page.getByRole("article")).first().getByRole("heading").getByRole("link").click();
  await expect(page).toHaveURL(/\/product\/\d+$/);
  const firstProduct = page.url();
  await expect(visible(page.getByRole("heading", { level: 1 }))).toBeVisible();
  await expect(visible(page.getByRole("heading", { name: "Delivery options" }))).toBeVisible();

  const recommended = visible(page.getByRole("list", { name: "Recommended Products" }));
  await recommended.getByRole("article").first().getByRole("heading").getByRole("link").click();
  await expect(page).not.toHaveURL(firstProduct);
  await expect(page).toHaveURL(/\/product\/\d+$/);

  await search(page, "air");
  await expect(page).toHaveURL(/\/search\?q=air$/);
  await expect(visible(page.getByRole("heading", { level: 1 }))).toHaveText("Results for “air”");
  await visible(page.getByRole("article")).first().getByRole("heading").getByRole("link").click();
  await expect(page).toHaveURL(/\/product\/\d+$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/search\?q=air$/);
  await expect(visible(page.getByRole("heading", { level: 1 }))).toHaveText("Results for “air”");
  await expect(page.getByRole("searchbox", { name: "Search products" })).toHaveValue("air");
});

test("the home page shows the sections in v1's order", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Offers" })).toBeVisible();
  for (const name of ["SHOP BY CATEGORY", "DINOS", "Top Shoes", "What's Trending", "HAPPY CUSTOMERS"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeAttached();
  }
  await expect(page.getByRole("region", { name: "Top Shoes" }).getByRole("article")).toHaveCount(6);
});

test("SHOES and the mobile menu reach the shoe category", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1280) < 768) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "SHOES" }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
  } else {
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "SHOES" }).click();
  }
  await expect(page).toHaveURL(/\/product-category\?category=shoes$/);
  await expect(visible(page.getByRole("heading", { level: 1 }))).toHaveText("Shoes");
});

test("there is no horizontal scrolling on the main pages", async ({ page }) => {
  for (const path of ["/", "/product-category", "/search?q=air"]) {
    await page.goto(path);
    await expect(visible(page.getByRole("article")).first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("axe: home, shop and product pages have no serious issues", async ({ page }) => {
  await page.goto("/");
  await expect(visible(page.getByRole("article")).first()).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await page.goto("/product-category");
  await expect(visible(page.getByRole("article")).first()).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await visible(page.getByRole("article")).first().getByRole("heading").getByRole("link").click();
  await expect(visible(page.getByRole("heading", { name: "Delivery options" }))).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test("TC-UI-06: unknown pages and products show the branded 404", async ({ page }) => {
  const response = await page.goto("/definitely/not/here");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to the home page" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/product/999999999");
  await expect(page.getByRole("heading", { name: "Product not found" })).toBeVisible();
  await page.goto("/product/abc");
  await expect(page.getByRole("heading", { name: "Product not found" })).toBeVisible();
});

test("TC-UI-14: v1 paths render, and guarded ones send guests to sign in", async ({ page }) => {
  for (const path of ["/", "/login", "/sign-up", "/product-category?category=shoes&sort=price_desc", "/search?q=boat"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
  }
  for (const path of ["/cart", "/booking", "/history", "/history/shipped", "/admin-panel", "/admin-panel/all-users"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/[/]/g, "%2F")}$`));
  }
});
