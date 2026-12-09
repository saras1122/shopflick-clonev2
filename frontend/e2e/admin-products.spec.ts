import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { field, signInAsAdmin } from "./session";

// TC-ADM-P-18 (F8-AC1…9): create with two images → in the shop → new price → archive → gone.

/** A 1×1 PNG, so the browser can draw the uploaded images. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

async function productId(page: Page, name: string): Promise<number> {
  const response = await page.request.get(`/api/admin/products?q=${encodeURIComponent(name)}`);
  expect(response.ok()).toBe(true);
  const items = (await response.json()).items as { id: number; name: string }[];
  const product = items.find((p) => p.name === name);
  expect(product, `product ${name}`).toBeDefined();
  return product!.id;
}

test("TC-ADM-P-18: upload a product, see it in the shop, change its price, archive it", async ({ page }, testInfo) => {
  const name = `E2E Speaker ${testInfo.project.name} ${Date.now()}`;
  await signInAsAdmin(page);
  await page.goto("/admin-panel/all-products");
  await expect(page.getByRole("heading", { name: "All products" })).toBeVisible();

  await page.getByRole("button", { name: "Upload Product" }).click();
  const form = page.getByRole("dialog", { name: "Upload product" });
  await field(page, "Product name").fill(name);
  await field(page, "Brand").fill("boAt");
  await form.getByLabel("Category").selectOption("speakers");
  await field(page, "MRP (₹)").fill("2000");
  await field(page, "Selling price (₹)").fill("1500");
  await field(page, "Stock").fill("7");
  await form.getByLabel("Add images").setInputFiles([
    { name: "front.png", mimeType: "image/png", buffer: PNG },
    { name: "back.png", mimeType: "image/png", buffer: PNG },
  ]);
  await expect(form.getByText("Images (2/8)")).toBeVisible();
  await expect(form.getByText("Thumbnail", { exact: true })).toBeVisible();
  await expectNoSeriousA11yIssues(page, "product form");
  await form.getByRole("button", { name: "Upload product" }).click();
  await expect(page.getByText("Product uploaded")).toBeVisible();
  await expect(form).toBeHidden();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expectNoSeriousA11yIssues(page, "/admin-panel/all-products");

  const id = await productId(page, name);
  await page.goto(`/search?q=${encodeURIComponent(name)}`);
  await expect(page.getByRole("link", { name: new RegExp(name) }).filter({ visible: true }).first()).toBeVisible();
  await page.goto(`/product/${id}`);
  await expect(page.getByRole("heading", { name }).filter({ visible: true })).toBeVisible();
  await expect(page.getByText("₹1,500.00").filter({ visible: true }).first()).toBeVisible();

  await page.goto(`/admin-panel/all-products?q=${encodeURIComponent(name)}`);
  await page.getByRole("button", { name: `Edit: ${name}` }).click();
  const edit = page.getByRole("dialog", { name: `Edit ${name}` });
  await field(page, "Selling price (₹)").fill("1200");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Product updated")).toBeVisible();
  await page.goto(`/product/${id}`);
  await expect(page.getByText("₹1,200.00").filter({ visible: true }).first()).toBeVisible();

  await page.goto(`/admin-panel/all-products?q=${encodeURIComponent(name)}`);
  await page.getByRole("button", { name: `Archive: ${name}` }).click();
  await expect(page.getByText(`${name} is hidden from the shop`)).toBeVisible();
  await expect(page.getByText("Archived", { exact: true })).toBeVisible();

  await page.goto(`/search?q=${encodeURIComponent(name)}`);
  await expect(page.getByText("No products found").filter({ visible: true })).toBeVisible();
  // Logged out, an archived product is gone (admins still see it).
  await page.context().clearCookies();
  await page.goto(`/product/${id}`);
  await expect(page.getByRole("heading", { name: "Product not found" }).filter({ visible: true })).toBeVisible();
});
