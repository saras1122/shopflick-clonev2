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
