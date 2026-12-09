import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminUser, page } from "@/test/fixtures";
import { resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { AllUsers } from "./AllUsers";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const priya = { id: 7, name: "Priya Sharma", email: "priya@shop.in", role: "GENERAL", createdAt: "2026-12-09T10:00:00Z" };

beforeEach(() => {
  resetNavigation("", "/admin-panel/all-users");
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
  server.use(http.get("*/api/auth/me", () => HttpResponse.json(adminUser)));
});

// TC-ADM-U-09 (F7-AC4, F7-AC6)
describe("AllUsers", () => {
  it("shows Sr., name, email, role, a long created date and an action", async () => {
    server.use(http.get("*/api/admin/users", () => HttpResponse.json(page([adminUser, priya]))));
    renderWithClient(<AllUsers />);
    const table = await screen.findByRole("table", { name: "Users" });
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
      "Sr.",
      "Name",
      "Email",
      "Role",
      "Created date",
      "Action",
    ]);
    const row = within(table).getByRole("row", { name: /Priya Sharma/ });
    expect(within(row).getByText("2")).toBeInTheDocument();
    expect(within(row).getByText("priya@shop.in")).toBeInTheDocument();
    expect(within(row).getByText("GENERAL")).toBeInTheDocument();
    expect(within(row).getByText("9 December 2026")).toBeInTheDocument();
    // An admin cannot change their own role (F7-AC5).
    expect(within(within(table).getByRole("row", { name: /Meera Admin/ })).getByText("You")).toBeInTheDocument();
  });

  it("confirms, changes the role and updates the row", async () => {
    let body: unknown;
    server.use(
      http.get("*/api/admin/users", () => HttpResponse.json(page([adminUser, priya]))),
      http.patch("*/api/admin/users/7/role", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...priya, role: "ADMIN" });
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<AllUsers />);
    await user.click(await screen.findByRole("button", { name: "Make admin: Priya Sharma" }));
    const dialog = screen.getByRole("alertdialog", { name: "Change role?" });
    expect(dialog).toHaveTextContent("Priya Sharma will get full access to the admin panel.");
    await user.click(within(dialog).getByRole("button", { name: "Make admin" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Priya Sharma is now an admin"));
    expect(body).toEqual({ role: "ADMIN" });
    const row = screen.getByRole("row", { name: /Priya Sharma/ });
    expect(within(row).getByText("ADMIN")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Make shopper: Priya Sharma" })).toBeInTheDocument();
  });

  it("cancelling changes nothing, and a refused change is explained", async () => {
    let calls = 0;
    server.use(
      http.get("*/api/admin/users", () => HttpResponse.json(page([{ ...priya, role: "ADMIN" }]))),
      http.patch("*/api/admin/users/7/role", () => {
        calls += 1;
        return HttpResponse.json(
          { code: "LAST_ADMIN", detail: "This is the only admin. Make someone else an admin first.", errors: [] },
          { status: 409 },
        );
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<AllUsers />);
    await user.click(await screen.findByRole("button", { name: "Make shopper: Priya Sharma" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(calls).toBe(0);
    await user.click(screen.getByRole("button", { name: "Make shopper: Priya Sharma" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Make shopper" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("This is the only admin. Make someone else an admin first."),
    );
  });

  it("searches through the URL and pages twenty at a time", async () => {
    resetNavigation("q=sharma&page=2", "/admin-panel/all-users");
    let url: URL | undefined;
    server.use(
      http.get("*/api/admin/users", ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(page([priya], { page: 1, size: 20, totalItems: 41, totalPages: 3 }));
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<AllUsers />);
    expect(await screen.findByText("Page 2 of 3")).toBeInTheDocument();
    expect(url?.searchParams.get("q")).toBe("sharma");
    expect(url?.searchParams.get("page")).toBe("1");
    expect(url?.searchParams.get("size")).toBe("20");
    expect(screen.getByRole("row", { name: /Priya Sharma/ })).toHaveTextContent("21");

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(router.replace).toHaveBeenLastCalledWith("/admin-panel/all-users?q=sharma&page=3", { scroll: false });

    const search = screen.getByRole("searchbox", { name: "Search users by name or email" });
    await user.clear(search);
    await user.type(search, "asha{Enter}");
    expect(router.replace).toHaveBeenLastCalledWith("/admin-panel/all-users?q=asha", { scroll: false });
  });
});
