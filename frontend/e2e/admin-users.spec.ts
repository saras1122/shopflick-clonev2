import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { signIn, signInAsAdmin, signUp, uniqueEmail } from "./session";

// TC-ADM-U-10 (F7-AC2…5): an admin promotes a shopper, who has admin access on the next load.

test("TC-ADM-U-10: shopper sees No access, is promoted, then gets the admin panel", async ({ browser, page }, testInfo) => {
  const email = uniqueEmail("promote");
  const name = `Promoted ${testInfo.project.name}`;
  const shopperContext = await browser.newContext();
  const shopper = await shopperContext.newPage();
  await signUp(shopper, name, email);
  await signIn(shopper, email);
  await expect(shopper.getByRole("button", { name: "Logout" }).filter({ visible: true })).toBeVisible();
  await shopper.goto("/admin-panel/all-users");
  await expect(shopper.getByRole("heading", { name: "No access" })).toBeVisible();

  await signInAsAdmin(page);
  await page.goto("/admin-panel");
  await expect(page).toHaveURL(/\/admin-panel\/all-users$/);
  await expect(page.getByRole("heading", { name: "All users" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search users by name or email" }).fill(email);
  await expect(page).toHaveURL(/q=/);
  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row).toContainText("GENERAL");
  await expectNoSeriousA11yIssues(page, "/admin-panel/all-users");

  await row.getByRole("button", { name: `Make admin: ${name}` }).click();
  await page.getByRole("alertdialog", { name: "Change role?" }).getByRole("button", { name: "Make admin" }).click();
  await expect(page.getByText(`${name} is now an admin`)).toBeVisible();
  await expect(row).toContainText("ADMIN");

  await shopper.reload();
  await expect(shopper.getByRole("heading", { name: "All users" })).toBeVisible();

  if (testInfo.project.name === "mobile") {
    // At 360 px the sidebar is a drawer (F7-AC3).
    await shopper.getByRole("button", { name: "Admin menu" }).click();
    const drawer = shopper.getByRole("dialog", { name: "Admin menu" });
    await expect(drawer.getByText("ADMIN", { exact: true })).toBeVisible();
    await drawer.getByRole("link", { name: "All products" }).click();
    await expect(shopper).toHaveURL(/\/admin-panel\/all-products$/);
    await expect(drawer).toBeHidden();
  } else {
    const sidebar = shopper.getByRole("complementary", { name: "Admin" });
    await expect(sidebar.getByText(name)).toBeVisible();
    await sidebar.getByRole("link", { name: "All products" }).click();
    await expect(shopper).toHaveURL(/\/admin-panel\/all-products$/);
  }
  await shopperContext.close();
});
