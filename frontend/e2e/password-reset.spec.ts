import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./a11y";
import { field, PASSWORD, signUp, uniqueEmail } from "./session";

// TC-PWD-14 (F11-AC1…6). The stack runs with profile e2e, whose CapturingMailGateway is read at /api/test/mail.

const NEW_PASSWORD = "NewPassword9";

test("TC-PWD-14: forgot → emailed link → reset → sign in with the new password", async ({ page }) => {
  const email = uniqueEmail("reset");
  await signUp(page, "Reset Shopper", email);

  await page.getByRole("link", { name: "Forgot password?" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await field(page, "Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).filter({ visible: true }).click();
  await expect(page.getByText("If an account exists for this email", { exact: false }).filter({ visible: true })).toBeVisible();
  await expectNoSeriousA11yIssues(page, "/forgot-password");

  // Read the link from the captured mail; keep only its path, so any APP_BASE_URL works.
  let body = "";
  await expect(async () => {
    const mails = (await (await page.request.get(`/api/test/mail?to=${encodeURIComponent(email)}`)).json()) as { body: string }[];
    expect(mails.length).toBeGreaterThan(0);
    body = mails[0]!.body;
  }).toPass({ timeout: 10_000 });
  const link = new URL(/https?:\/\/\S+\/reset-password\?token=[\w-]+/.exec(body)![0]);

  await page.goto(link.pathname + link.search);
  await expectNoSeriousA11yIssues(page, "/reset-password");
  await field(page, "New password").fill(NEW_PASSWORD);
  await field(page, "Confirm new password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Change password" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Password changed. Please sign in with your new password.")).toBeVisible();

  // The old password no longer works; the new one does.
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).filter({ visible: true }).click();
  await expect(page.getByRole("alert").filter({ visible: true })).toBeVisible();
  await field(page, "Password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Login" }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "Logout" }).filter({ visible: true })).toBeVisible();

  // The link worked once.
  await page.goto(link.pathname + link.search);
  await field(page, "New password").fill("Another9pass");
  await field(page, "Confirm new password").fill("Another9pass");
  await page.getByRole("button", { name: "Change password" }).filter({ visible: true }).click();
  await expect(page.getByRole("link", { name: "Request a new link" }).filter({ visible: true })).toBeVisible();
});
