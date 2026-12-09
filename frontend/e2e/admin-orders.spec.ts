import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { signIn, signInAsAdmin, signUp, uniqueEmail } from "./session";

// TC-ADM-O-14 and TC-ANL-16. Buys one unit of the best-stocked product, so it never meets cart.spec or orders.spec.

/**
 * Calls the API from inside the page as the app's apiFetch does: fresh CSRF cookie echoed in the header,
 * and on a 403 one more try with a new token (the page's own requests can rotate the cookie meanwhile).
 */
async function apiCall<T>(page: Page, method: "POST" | "PATCH", path: string, data: unknown): Promise<T> {
  const result = await page.evaluate(
    async ({ method, path, data }) => {
      const send = async () => {
        await fetch("/api/auth/csrf", { credentials: "same-origin" });
        const cookie = document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="));
        const token = cookie ? decodeURIComponent(cookie.slice("XSRF-TOKEN=".length)) : "";
        return fetch(path, {
          method,
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": token },
          body: JSON.stringify(data),
        });
      };
      let response = await send();
      if (response.status === 403) response = await send();
      return { status: response.status, body: await response.text() };
    },
    { method, path, data },
  );
  expect(result.status, `${method} ${path} → ${result.status} ${result.body}`).toBeLessThan(300);
  return JSON.parse(result.body) as T;
}

async function changeStatus(admin: Page, number: string, label: string) {
  const drawer = admin.getByRole("dialog", { name: `Order ${number}` });
  if (!(await drawer.isVisible())) await admin.getByRole("button", { name: `Open order ${number}`, exact: true }).click();
  await drawer.getByRole("combobox", { name: "Change status" }).selectOption({ label });
  await drawer.getByRole("button", { name: "Save" }).click();
  await expect(drawer.getByText(label, { exact: true }).first()).toBeVisible();
  await expect(admin.getByText(`${number} is now ${label}`)).toBeVisible();
}

test("TC-ADM-O-14, TC-ANL-16: admin ships and delivers an order; the shopper and analytics see it", async ({ page, browser }, testInfo) => {
  const city = `E2E ${testInfo.project.name} ${Date.now().toString(36)}`;
  const products = (await (await page.request.get("/api/products?size=100")).json()).items as { id: number; stock: number }[];
  const best = products.reduce((a, b) => (b.stock > a.stock ? b : a));
  expect(best.stock).toBeGreaterThan(5);

  const email = uniqueEmail("admin-orders");
  await signUp(page, "Status Shopper", email);
  await signIn(page, email);
  await expect(page.getByRole("button", { name: "Logout" }).filter({ visible: true })).toBeVisible();
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await apiCall(page, "POST", "/api/cart/items", { productId: best.id });
  const order = await apiCall<{ number: string }>(page, "POST", "/api/orders", {
    shipping: { fullName: "Status Shopper", email, mobile: "0987654321", address: "12 MG Road", pincode: "110001", city },
  });

  const adminContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const admin = await adminContext.newPage();
  await signInAsAdmin(admin);
  await admin.goto(`/admin-panel/edit-productStatus?q=${order.number}`);
  const row = admin.getByRole("row").filter({ hasText: order.number });
  await expect(row).toContainText("Pending");
  await expect(row).toContainText(city);
  await expectNoSeriousA11yIssues(admin, "/admin-panel/edit-productStatus");
  await changeStatus(admin, order.number, "Shipped");
  await expect(row).toContainText("Shipped");
  await changeStatus(admin, order.number, "Delivered");
  await expect(admin.getByText("Delivered is final; the status can no longer change.")).toBeVisible();
  await expect(row).toContainText("Delivered");
  await expectNoSeriousA11yIssues(admin, "order drawer");

  // The shopper sees it under Delivered.
  await page.goto("/history/delivered");
  await expect(page.getByRole("article").filter({ hasText: order.number }).filter({ visible: true })).toBeVisible();

  // TC-ANL-16: the four views at v1 paths, with F10-AC1 labels, show the new order.
  const views: [string, string, RegExp][] = [
    ["/admin-panel/charts", "Sales Analysis", /\d/],
    ["/admin-panel/delivery-analysis", "CityWise Analysis", new RegExp(city)],
    ["/admin-panel/category-analysis", "Category Analysis", /\d/],
    ["/admin-panel/profit", "Revenue Analysis", /₹/],
  ];
  for (const [path, title, expected] of views) {
    await admin.goto(path);
    await expect(admin.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(admin.getByRole("table", { name: `${title}, Last 7 Days` })).toContainText(expected);
    await expectNoSeriousA11yIssues(admin, path);
  }
  await adminContext.close();
});
