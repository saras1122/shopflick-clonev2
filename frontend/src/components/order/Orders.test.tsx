import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HistoryPage from "@/app/history/page";
import { orderDetail, orderItem, orderSummary, page } from "@/test/fixtures";
import { redirect, resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { OrderCard } from "./OrderCard";
import { OrderDetailView } from "./OrderDetailView";
import { OrderHistory } from "./OrderHistory";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => {
  resetNavigation();
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
});

// TC-ORD-27 (F6-AC3, F6-AC4)
describe("OrderCard", () => {
  it("shows the real number, the first two items, how many more, totals and progress", () => {
    render(
      <OrderCard
        order={orderSummary({
          number: "SF-2026-000841",
          status: "SHIPPED",
          itemCount: 6,
          total: 5300,
          previewItems: [orderItem({ name: "Pods", quantity: 1 }), orderItem({ productId: 8, name: "Cable", quantity: 2, lineTotal: 400 })],
        })}
      />,
    );
    expect(screen.getByRole("heading", { name: "Order SF-2026-000841" })).toBeInTheDocument();
    expect(screen.getByText("Pods")).toBeInTheDocument();
    expect(screen.getByText("Cable")).toBeInTheDocument();
    expect(screen.getByText("+3 more items")).toBeInTheDocument();
    expect(screen.getByText("Total items").nextElementSibling).toHaveTextContent("6");
    expect(screen.getByText("Order total").nextElementSibling).toHaveTextContent("₹5,300.00");
    expect(screen.getByText("9 Dec 2026, 3:45 pm")).toBeInTheDocument();
    const progress = screen.getByRole("list", { name: "Order progress" });
    expect(within(progress).getAllByRole("listitem")).toHaveLength(4);
    expect(within(progress).getByText("Shipped").closest("li")).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "View details of order SF-2026-000841" })).toHaveAttribute("href", "/history/orders/5");
  });

  it("shows Cancelled instead of progress, and no '+ more' when all items are shown", () => {
    render(<OrderCard order={orderSummary({ status: "CANCELLED" })} />);
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Order progress" })).not.toBeInTheDocument();
    expect(screen.queryByText(/more item/)).not.toBeInTheDocument();
  });
});

// TC-ORD-28 (F5-AC10, F6-AC6, F6-AC7)
describe("order detail", () => {
  function serveOrder(order = orderDetail()) {
    server.use(http.get("*/api/orders/5", () => HttpResponse.json(order)));
  }

  it("confirms a new order with its number", async () => {
    resetNavigation("placed=1", "/history/orders/5", { id: "5" });
    serveOrder();
    renderWithClient(<OrderDetailView />);
    const banner = (await screen.findByText("Order placed", { selector: "span" })).closest('[role="status"]');
    expect(banner).toHaveTextContent("Order placed");
    expect(banner).toHaveTextContent("SF-2026-000005");
  });

  it("shows items, totals, shipping, delivery and the timeline; no banner without ?placed=1", async () => {
    resetNavigation("", "/history/orders/5", { id: "5" });
    serveOrder(
      orderDetail({
        status: "SHIPPED",
        cancellable: false,
        history: [
          { from: null, to: "PENDING", at: "2026-12-09T10:15:00Z", by: "SHOPPER" },
          { from: "PENDING", to: "SHIPPED", at: "2026-12-10T05:00:00Z", by: "ADMIN" },
        ],
      }),
    );
    renderWithClient(<OrderDetailView />);
    expect(await screen.findByRole("heading", { level: 1, name: "Order SF-2026-000005" })).toBeInTheDocument();
    expect(screen.queryByText("Order placed", { selector: "span" })).not.toBeInTheDocument();
    expect(screen.getByText("Tax").nextElementSibling).toHaveTextContent("₹100.00");
    expect(screen.getByText("Estimated delivery")).toHaveTextContent("14 Dec 2026");
    expect(screen.getByText("12 MG Road")).toBeInTheDocument();
    const timeline = screen.getByRole("list", { name: "Status history" });
    expect(within(timeline).getAllByRole("listitem")).toHaveLength(2);
    expect(within(timeline).getByText(/by ShopFlick/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
  });

  it("cancels after confirmation, and keeps the order when the shopper changes their mind", async () => {
    resetNavigation("", "/history/orders/5", { id: "5" });
    serveOrder();
    let cancelled = 0;
    server.use(
      http.post("*/api/orders/5/cancel", () => {
        cancelled += 1;
        return HttpResponse.json(
          orderDetail({
            status: "CANCELLED",
            cancellable: false,
            history: [
              { from: null, to: "PENDING", at: "2026-12-09T10:15:00Z", by: "SHOPPER" },
              { from: "PENDING", to: "CANCELLED", at: "2026-12-09T11:00:00Z", by: "SHOPPER" },
            ],
          }),
        );
      }),
    );
    renderWithClient(<OrderDetailView />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel order" }));
    const dialog = screen.getByRole("alertdialog", { name: "Cancel this order?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep order" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(cancelled).toBe(0);

    await userEvent.click(screen.getByRole("button", { name: "Cancel order" }));
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel order" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Order SF-2026-000005 cancelled"));
    expect(cancelled).toBe(1);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    // The badge replaces the progress, and the timeline gains a "Cancelled" step.
    await waitFor(() => expect(screen.getAllByText("Cancelled")).toHaveLength(2));
    expect(screen.queryByRole("list", { name: "Order progress" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
  });

  it("shows not found for someone else's order", async () => {
    resetNavigation("", "/history/orders/5", { id: "5" });
    server.use(http.get("*/api/orders/5", () => HttpResponse.json({ status: 404, code: "NOT_FOUND", detail: "Order not found." }, { status: 404 })));
    renderWithClient(<OrderDetailView />);
    expect(await screen.findByText("Order not found")).toBeInTheDocument();
  });
});

// TC-ORD-29 (F6-AC1, F6-AC2, F6-AC8)
describe("order history", () => {
  it("sends /history to the On Shipping tab", () => {
    HistoryPage();
    expect(redirect).toHaveBeenCalledWith("/history/shipped");
  });

  it("marks the current tab, asks for that tab, and loads more", async () => {
    const asked: string[] = [];
    server.use(
      http.get("*/api/orders", ({ request }) => {
        const url = new URL(request.url);
        asked.push(`${url.searchParams.get("tab")}:${url.searchParams.get("page")}:${url.searchParams.get("size")}`);
        const pageNo = Number(url.searchParams.get("page"));
        const items = pageNo === 0
          ? Array.from({ length: 10 }, (_, i) => orderSummary({ id: 100 - i, number: `SF-2026-0001${String(i).padStart(2, "0")}` }))
          : [orderSummary({ id: 1, number: "SF-2026-000001" })];
        return HttpResponse.json(page(items, { page: pageNo, size: 10, totalItems: 11, totalPages: 2 }));
      }),
    );
    renderWithClient(<OrderHistory tab="delivered" />);
    const tabs = screen.getByRole("navigation", { name: "Order status" });
    expect(within(tabs).getByRole("link", { name: "Delivered" })).toHaveAttribute("aria-current", "page");
    expect(within(tabs).getByRole("link", { name: "On Shipping" })).toHaveAttribute("href", "/history/shipped");
    expect(within(tabs).getByRole("link", { name: "Cancelled" })).toHaveAttribute("href", "/history/cancelled");

    const list = await screen.findByRole("list", { name: "Orders" });
    expect(within(list).getAllByRole("article")).toHaveLength(10);
    await userEvent.click(screen.getByRole("button", { name: "Load more" }));
    await waitFor(() => expect(within(list).getAllByRole("article")).toHaveLength(11));
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    expect(asked).toEqual(["delivered:0:10", "delivered:1:10"]);
  });

  it("says so when a tab is empty", async () => {
    server.use(http.get("*/api/orders", () => HttpResponse.json(page([], { totalItems: 0, totalPages: 0 }))));
    renderWithClient(<OrderHistory tab="cancelled" />);
    expect(await screen.findByText("No cancelled orders.")).toBeInTheDocument();
  });
});
