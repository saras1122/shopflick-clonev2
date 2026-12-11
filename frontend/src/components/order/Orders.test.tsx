import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { isValidElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HistoryPage from "@/app/history/page";
import { CartBadge } from "@/components/cart/CartBadge";
import { queryKeys } from "@/lib/queries";
import type { BuyAgainResultDto } from "@/lib/types";
import { cart, cartLine, orderDetail, orderItem, orderSummary, page, shopper, summary } from "@/test/fixtures";
import { redirect, resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient, testQueryClient } from "@/test/utils";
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
    renderWithClient(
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
    renderWithClient(<OrderCard order={orderSummary({ status: "CANCELLED" })} />);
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

// TC-ORD-38 (F15-AC7, F15-AC8, F15-AC9)
describe("Buy again", () => {
  type ToastOptions = { description: ReactElement };

  function result(overrides: Partial<BuyAgainResultDto> = {}): BuyAgainResultDto {
    const lines = [
      cartLine({ id: 1, product: summary({ id: 7, name: "Pods" }), quantity: 2, lineTotal: 2598 }),
      cartLine({ id: 2, product: summary({ id: 8, name: "Cable" }), quantity: 1, unitPrice: 199, lineTotal: 199 }),
    ];
    return {
      cart: cart(lines),
      added: [
        { productId: 7, name: "Pods", requested: 2, quantity: 2 },
        { productId: 8, name: "Cable", requested: 1, quantity: 1 },
      ],
      skipped: [],
      ...overrides,
    };
  }

  /** The text and links inside a toast's description. */
  function renderDescription(call: unknown[]) {
    const [, options] = call as [string, ToastOptions];
    expect(isValidElement(options.description)).toBe(true);
    return render(<div data-testid="toast">{options.description}</div>);
  }

  it("shows Adding… while it runs, then the success toast with View cart, and updates the badge", async () => {
    let calls = 0;
    server.use(
      http.get("*/api/cart", () => HttpResponse.json(cart())),
      http.post("*/api/orders/5/buy-again", async ({ request }) => {
        calls += 1;
        expect(await request.text()).toBe(""); // no body: no price, quantity or stock from the client
        await delay(50);
        return HttpResponse.json(result());
      }),
    );
    const client = testQueryClient();
    client.setQueryData(queryKeys.session, shopper); // signed in, so the badge reads the cart
    renderWithClient(
      <>
        <CartBadge />
        <OrderCard order={orderSummary({ status: "DELIVERED" })} />
      </>,
      client,
    );
    await waitFor(() => expect(client.getQueryData(queryKeys.cart)).toEqual(cart())); // the empty cart has loaded
    expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Buy again order SF-2026-000005" }));
    const busy = screen.getByRole("button", { name: /Adding…/ });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");

    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(toast.success.mock.calls[0]![0]).toBe("Added 3 items to your cart");
    renderDescription(toast.success.mock.calls[0]!);
    const box = screen.getByTestId("toast");
    expect(within(box).getByRole("link", { name: "View cart" })).toHaveAttribute("href", "/cart");
    expect(within(box).queryByRole("list")).not.toBeInTheDocument();

    expect(await screen.findByTestId("cart-badge")).toHaveTextContent("3");
    expect(client.getQueryData(queryKeys.cart)).toEqual(result().cart);
    expect(screen.getByRole("button", { name: "Buy again order SF-2026-000005" })).toBeEnabled();
    expect(calls).toBe(1);
  });

  it("lists up to three problems with their reasons and '+N more' on the order page", async () => {
    resetNavigation("", "/history/orders/5", { id: "5" });
    server.use(
      http.get("*/api/orders/5", () => HttpResponse.json(orderDetail({ status: "DELIVERED", cancellable: false }))),
      http.post("*/api/orders/5/buy-again", () =>
        HttpResponse.json(
          result({
            added: [{ productId: 7, name: "Pods", requested: 3, quantity: 2 }],
            skipped: [
              { productId: 8, name: "Cable", requested: 1, reason: "OUT_OF_STOCK" },
              { productId: 9, name: "Watch", requested: 1, reason: "UNAVAILABLE" },
              { productId: 10, name: "Mouse", requested: 1, reason: "ALREADY_IN_CART" },
              { productId: 11, name: "Fan", requested: 1, reason: "OUT_OF_STOCK" },
            ],
          }),
        ),
      ),
    );
    renderWithClient(<OrderDetailView />);
    await userEvent.click(await screen.findByRole("button", { name: "Buy again order SF-2026-000005" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(toast.success.mock.calls[0]![0]).toBe("Added 2 items to your cart");
    renderDescription(toast.success.mock.calls[0]!);
    const items = within(within(screen.getByTestId("toast")).getByRole("list")).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "Pods: Only 2 added",
      "Cable: Out of stock",
      "Watch: No longer available",
      "+2 more",
    ]);
    expect(within(screen.getByTestId("toast")).getByRole("link", { name: "View cart" })).toBeInTheDocument();
  });

  it("shows an error toast with the reasons when nothing could be added", async () => {
    server.use(
      http.post("*/api/orders/5/buy-again", () =>
        HttpResponse.json(
          result({
            cart: cart([cartLine()]),
            added: [],
            skipped: [{ productId: 7, name: "Pods", requested: 1, reason: "ALREADY_IN_CART" }],
          }),
        ),
      ),
    );
    renderWithClient(<OrderCard order={orderSummary({ status: "CANCELLED" })} />);
    await userEvent.click(screen.getByRole("button", { name: "Buy again order SF-2026-000005" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(toast.error.mock.calls[0]![0]).toBe("None of these items could be added");
    renderDescription(toast.error.mock.calls[0]!);
    expect(within(screen.getByTestId("toast")).getByRole("listitem")).toHaveTextContent("Pods: Already in your cart");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("asks a signed-out shopper to log in", async () => {
    server.use(
      http.post("*/api/orders/5/buy-again", () =>
        HttpResponse.json({ status: 401, code: "UNAUTHENTICATED", detail: "Please sign in to continue." }, { status: 401 }),
      ),
    );
    renderWithClient(<OrderCard order={orderSummary()} />);
    await userEvent.click(screen.getByRole("button", { name: "Buy again order SF-2026-000005" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    const [message, options] = toast.error.mock.calls[0] as [string, { description: ReactElement<{ href: string }> }];
    expect(message).toBe("Please log in");
    expect(options.description.props.href).toMatch(/^\/login\?next=/);
  });

  it("shows the server's detail for any other error", async () => {
    server.use(
      http.post("*/api/orders/5/buy-again", () =>
        HttpResponse.json({ status: 404, code: "NOT_FOUND", detail: "Order not found" }, { status: 404 }),
      ),
    );
    renderWithClient(<OrderCard order={orderSummary()} />);
    await userEvent.click(screen.getByRole("button", { name: "Buy again order SF-2026-000005" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Order not found"));
  });
});
