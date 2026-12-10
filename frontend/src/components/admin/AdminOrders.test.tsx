import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatINR } from "@/lib/format";
import { adminUser, orderDetail, orderSummary, page } from "@/test/fixtures";
import { resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import type { AdminOrderDetailDto, AdminOrderSummaryDto } from "@/lib/types";
import { AdminOrders } from "./AdminOrders";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const customer = { id: 1, name: "Asha Rao", email: "asha@example.com" };
const row: AdminOrderSummaryDto = { ...orderSummary(), customer, city: "Delhi", pincode: "110001" };
const detail = orderDetail();
const pending: AdminOrderDetailDto = {
  ...detail,
  customer, version: 0, allowedStatuses: ["SHIPPED", "IN_TRANSIT", "DELIVERED", "CANCELLED"] };

beforeEach(() => {
  resetNavigation("", "/admin-panel/edit-productStatus");
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
  server.use(http.get("*/api/auth/me", () => HttpResponse.json(adminUser)));
});

describe("AdminOrders", () => {
  // F9-AC1
  it("lists number, date, customer, city, pincode, items, total and status", async () => {
    server.use(http.get("*/api/admin/orders", () => HttpResponse.json(page([row]))));
    renderWithClient(<AdminOrders />);
    const table = await screen.findByRole("table", { name: "Orders" });
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
      "Order",
      "Date",
      "Customer",
      "City",
      "Pincode",
      "Items",
      "Total",
      "Status",
    ]);
    const cells = within(table).getByRole("row", { name: /SF-2026-000005/ });
    for (const text of ["Asha Rao", "asha@example.com", "Delhi", "110001", formatINR(1399), "Pending"]) {
      expect(within(cells).getByText(text)).toBeInTheDocument();
    }
  });

  // TC-ADM-O-12 (F9-AC4, F9-AC5)
  it("offers only the allowed targets, saves with the version and refreshes the table", async () => {
    let body: unknown;
    let listCalls = 0;
    server.use(
      http.get("*/api/admin/orders", () => {
        listCalls += 1;
        return HttpResponse.json(page([listCalls === 1 ? row : { ...row, status: "SHIPPED" }]));
      }),
      http.get("*/api/admin/orders/5", () => HttpResponse.json(pending)),
      http.patch("*/api/admin/orders/5/status", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...pending, status: "SHIPPED", version: 1, allowedStatuses: ["IN_TRANSIT", "DELIVERED", "CANCELLED"] });
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<AdminOrders />);
    await user.click(await screen.findByRole("button", { name: "Open order SF-2026-000005" }));
    const drawer = screen.getByRole("dialog", { name: "Order SF-2026-000005" });
    const select = await within(drawer).findByRole("combobox", { name: "Change status" });
    expect(within(select).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Choose a status",
      "Shipped",
      "In transit",
      "Delivered",
      "Cancelled",
    ]);
    expect(within(drawer).getByText("12 MG Road", { exact: false })).toBeInTheDocument();
    await user.selectOptions(select, "SHIPPED");
    await user.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(body).toEqual({ status: "SHIPPED", version: 0 }));
    expect(toast.success).toHaveBeenCalledWith("SF-2026-000005 is now Shipped");
    const table = screen.getByRole("table", { name: "Orders" });
    expect(await within(table).findByText("Shipped")).toBeInTheDocument();
    expect(within(drawer).queryByRole("option", { name: "Pending" })).not.toBeInTheDocument();
  });

  it("says a final status can no longer change and shows the server's refusal", async () => {
    server.use(
      http.get("*/api/admin/orders", () => HttpResponse.json(page([{ ...row, status: "DELIVERED" }]))),
      http.get("*/api/admin/orders/5", () => HttpResponse.json({ ...pending, status: "DELIVERED", allowedStatuses: [] })),
    );
    const user = userEvent.setup();
    renderWithClient(<AdminOrders />);
    await user.click(await screen.findByRole("button", { name: "Open order SF-2026-000005" }));
    expect(await screen.findByText("Delivered is final; the status can no longer change.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Change status" })).not.toBeInTheDocument();
  });

  // F9-AC2
  it("keeps the status filter in the URL and sends it to the server", async () => {
    let url = "";
    server.use(
      http.get("*/api/admin/orders", ({ request }) => {
        url = request.url;
        return HttpResponse.json(page([row]));
      }),
    );
    resetNavigation("status=PENDING&q=asha", "/admin-panel/edit-productStatus");
    const user = userEvent.setup();
    renderWithClient(<AdminOrders />);
    await screen.findByRole("table", { name: "Orders" });
    expect(new URL(url).searchParams.getAll("status")).toEqual(["PENDING"]);
    expect(new URL(url).searchParams.get("q")).toBe("asha");
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by status" }), "SHIPPED");
    expect(router.replace).toHaveBeenLastCalledWith("/admin-panel/edit-productStatus?q=asha&status=SHIPPED", { scroll: false });
  });

  // TC-ADM-O-15 (F9-AC7)
  it("sorts by order date: newest first by default, oldest first kept in the URL and sent to the server", async () => {
    let url = "";
    server.use(
      http.get("*/api/admin/orders", ({ request }) => {
        url = request.url;
        return HttpResponse.json(page([row]));
      }),
    );
    resetNavigation("status=PENDING&page=2", "/admin-panel/edit-productStatus");
    const user = userEvent.setup();
    const { unmount } = renderWithClient(<AdminOrders />);
    await screen.findByRole("table", { name: "Orders" });
    expect(screen.getByRole("combobox", { name: "Sort by date" })).toHaveValue("newest");
    expect(new URL(url).searchParams.has("sort")).toBe(false);
    await user.selectOptions(screen.getByRole("combobox", { name: "Sort by date" }), "oldest");
    expect(router.replace).toHaveBeenLastCalledWith("/admin-panel/edit-productStatus?status=PENDING&sort=oldest", { scroll: false });
    unmount();

    resetNavigation("sort=oldest", "/admin-panel/edit-productStatus");
    renderWithClient(<AdminOrders />);
    await screen.findByRole("table", { name: "Orders" });
    expect(screen.getByRole("combobox", { name: "Sort by date" })).toHaveValue("oldest");
    await waitFor(() => expect(new URL(url).searchParams.get("sort")).toBe("oldest"));
  });

  // TC-ADM-O-13 (F9-AC1)
  it("steps back a page when the last row of a filtered last page has left it", async () => {
    server.use(http.get("*/api/admin/orders", () => HttpResponse.json(page<AdminOrderSummaryDto>([], { page: 1, totalPages: 1, totalItems: 20 }))));
    resetNavigation("status=PENDING&page=2", "/admin-panel/edit-productStatus");
    renderWithClient(<AdminOrders />);
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/admin-panel/edit-productStatus?status=PENDING", { scroll: false }),
    );
  });
});
