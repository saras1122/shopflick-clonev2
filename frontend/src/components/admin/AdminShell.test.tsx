import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminPanelPage from "@/app/admin-panel/page";
import { adminUser, shopper } from "@/test/fixtures";
import { redirect, resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { AdminShell } from "./AdminShell";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

const signedInAs = (user: object) => server.use(http.get("*/api/auth/me", () => HttpResponse.json(user)));

beforeEach(() => resetNavigation("", "/admin-panel/all-products"));

// TC-ADM-U-08 (F7-AC2, F7-AC3)
describe("AdminShell", () => {
  it("shows shoppers No access and never the page", async () => {
    signedInAs(shopper);
    renderWithClient(<AdminShell>secret admin page</AdminShell>);
    expect(await screen.findByRole("heading", { name: "No access" })).toBeInTheDocument();
    expect(screen.queryByText("secret admin page")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the shop" })).toHaveAttribute("href", "/");
  });

  it("asks a visitor whose session ended to log in and come back", async () => {
    renderWithClient(<AdminShell>secret admin page</AdminShell>);
    expect(await screen.findByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fadmin-panel%2Fall-products",
    );
    expect(screen.queryByText("secret admin page")).not.toBeInTheDocument();
  });

  it("gives admins the sidebar with their name, ADMIN and the page links; deep links render", async () => {
    signedInAs(adminUser);
    renderWithClient(<AdminShell>products page body</AdminShell>);
    expect(await screen.findByText("products page body")).toBeInTheDocument();
    const sidebar = screen.getByRole("complementary", { name: "Admin" });
    expect(within(sidebar).getByText("Meera Admin")).toBeInTheDocument();
    expect(within(sidebar).getByText("ADMIN")).toBeInTheDocument();
    expect(within(sidebar).getByRole("link", { name: "All users" })).toHaveAttribute("href", "/admin-panel/all-users");
    expect(within(sidebar).getByRole("link", { name: "All products" })).toHaveAttribute("aria-current", "page");
  });

  it("gives each sidebar link a decorative icon and highlights only the current page", async () => {
    signedInAs(adminUser);
    renderWithClient(<AdminShell>products page body</AdminShell>);
    await screen.findByText("products page body");
    const links = within(screen.getByRole("complementary", { name: "Admin" })).getAllByRole("link");
    for (const link of links) expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(links.filter((link) => link.dataset.current === "true").map((link) => link.textContent)).toEqual(["All products"]);
  });

  // TC-ADM-U-08: v1 always redirected deep links; the profit page now opens on its own link.
  it("opens a deep link to profit with Revenue Analysis current, and lists every admin page", async () => {
    resetNavigation("", "/admin-panel/profit");
    signedInAs(adminUser);
    renderWithClient(<AdminShell>revenue page body</AdminShell>);
    expect(await screen.findByText("revenue page body")).toBeInTheDocument();
    const sidebar = screen.getByRole("complementary", { name: "Admin" });
    expect(within(sidebar).getByRole("link", { name: "Revenue Analysis" })).toHaveAttribute("aria-current", "page");
    expect(within(sidebar).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/admin-panel/all-users",
      "/admin-panel/all-products",
      "/admin-panel/edit-productStatus",
      "/admin-panel/charts",
      "/admin-panel/delivery-analysis",
      "/admin-panel/category-analysis",
      "/admin-panel/profit",
    ]);
  });

  it("opens the same navigation in a drawer on small screens", async () => {
    signedInAs(adminUser);
    const user = userEvent.setup();
    renderWithClient(<AdminShell>body</AdminShell>);
    await user.click(await screen.findByRole("button", { name: "Admin menu" }));
    const drawer = screen.getByRole("dialog", { name: "Admin menu" });
    await user.click(within(drawer).getByRole("link", { name: "All users" }));
    expect(screen.queryByRole("dialog", { name: "Admin menu" })).not.toBeInTheDocument();
  });

  it("sends /admin-panel to all-users", () => {
    AdminPanelPage();
    expect(redirect).toHaveBeenCalledWith("/admin-panel/all-users");
  });
});
