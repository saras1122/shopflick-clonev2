import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartDto } from "@/lib/types";
import { cart, cartLine, shopper, summary } from "@/test/fixtures";
import { navigationMock, resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { CartSummary } from "./CartSummary";
import { CartView } from "./CartView";

vi.mock("next/navigation", () => navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

function signedInWith(initial: CartDto) {
  let current = initial;
  server.use(
    http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
    http.get("*/api/cart", () => HttpResponse.json(current)),
  );
  return (next: CartDto) => {
    current = next;
  };
}

beforeEach(() => {
  resetNavigation("", "/cart");
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
});

// TC-CART-16 (F4-AC5, F4-AC6, F4-AC14)
describe("cart line stepper", () => {
  it("stops + at 99, the most one line may hold, even with more in stock (#33)", async () => {
    signedInWith(cart([cartLine({ quantity: 99, availableStock: 150 })]));
    renderWithClient(<CartView />);
    const group = await screen.findByRole("group", { name: "Quantity of boAt Airdopes 141" });
    expect(within(group).getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(within(group).getByRole("button", { name: "Decrease quantity" })).toBeEnabled();
  });

  it("disables − at 1 and + at the stock, and sends the new quantity", async () => {
    signedInWith(cart([cartLine({ quantity: 1, availableStock: 2 })]));
    let sent: unknown;
    server.use(
      http.patch("*/api/cart/items/1", async ({ request }) => {
        sent = await request.json();
        await delay(30);
        return HttpResponse.json(cart([cartLine({ quantity: 2, lineTotal: 2598, availableStock: 2 })]));
      }),
    );
    renderWithClient(<CartView />);

    const group = await screen.findByRole("group", { name: "Quantity of boAt Airdopes 141" });
    const minus = within(group).getByRole("button", { name: "Decrease quantity" });
    const plus = within(group).getByRole("button", { name: "Increase quantity" });
    expect(minus).toBeDisabled();
    expect(plus).toBeEnabled();

    await userEvent.click(plus);
    expect(plus).toBeDisabled(); // pending
    expect(minus).toBeDisabled();
    await waitFor(() => expect(within(group).getByText("2")).toBeInTheDocument());
    expect(sent).toEqual({ quantity: 2 });
    expect(minus).toBeEnabled();
    expect(plus).toBeDisabled(); // at the stock
    expect(screen.getByText("₹2,598.00", { selector: "p" })).toBeInTheDocument();
  });

  it("shows the server's message when the stock ran out meanwhile", async () => {
    signedInWith(cart([cartLine({ quantity: 1, availableStock: 5 })]));
    server.use(
      http.patch("*/api/cart/items/1", () =>
        HttpResponse.json({ status: 409, code: "INSUFFICIENT_STOCK", detail: "Only 1 left in stock.", available: 1 }, { status: 409 }),
      ),
    );
    renderWithClient(<CartView />);
    await userEvent.click(await screen.findByRole("button", { name: "Increase quantity" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Only 1 left in stock."));
  });

  it("marks lines with too little stock or no longer sold", async () => {
    signedInWith(
      cart([
        cartLine({ id: 1, quantity: 3, available: false, availableStock: 1 }),
        cartLine({ id: 2, product: summary({ id: 8, name: "Old pods" }), available: false, availableStock: 0 }),
      ]),
    );
    renderWithClient(<CartView />);
    expect(await screen.findByText("Only 1 left")).toBeInTheDocument();
    expect(screen.getByText("No longer available")).toBeInTheDocument();
  });

  it("removes a line", async () => {
    const setCart = signedInWith(cart([cartLine()]));
    server.use(
      http.delete("*/api/cart/items/1", () => {
        setCart(cart([]));
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderWithClient(<CartView />);
    await userEvent.click(await screen.findByRole("button", { name: "Remove boAt Airdopes 141" }));
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Removed boAt Airdopes 141");
  });
});

// TC-CART-17 (F4-AC10)
describe("cart summary", () => {
  it("shows the server's totals and links to checkout", () => {
    renderWithClient(<CartSummary cart={{ ...cart([cartLine({ quantity: 2, lineTotal: 2598 })]), subtotal: 2598 }} />);
    expect(screen.getByText("Total quantity").nextElementSibling).toHaveTextContent("2");
    expect(screen.getByText("Total price").nextElementSibling).toHaveTextContent("₹2,598.00");
    expect(screen.getByRole("link", { name: "Proceed to checkout" })).toHaveAttribute("href", "/booking");
  });

  it("is disabled when the cart is empty or a line is unavailable", () => {
    const { unmount } = renderWithClient(<CartSummary cart={cart([])} />);
    expect(screen.getByRole("button", { name: "Proceed to checkout" })).toBeDisabled();
    unmount();

    renderWithClient(<CartSummary cart={cart([cartLine(), cartLine({ id: 2, available: false, availableStock: 0 })])} />);
    expect(screen.getByRole("button", { name: "Proceed to checkout" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Proceed to checkout" })).not.toBeInTheDocument();
  });
});

// TC-CART-18 (F4-AC11)
describe("cart page states", () => {
  it("shows a skeleton while loading", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
      http.get("*/api/cart", async () => {
        await delay("infinite");
        return HttpResponse.json(cart([]));
      }),
    );
    renderWithClient(<CartView />);
    expect(await screen.findByRole("status", { name: "Loading your cart" })).toBeInTheDocument();
  });

  it("shows the empty state with a link to the shop", async () => {
    signedInWith(cart([]));
    renderWithClient(<CartView />);
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shop now" })).toHaveAttribute("href", "/product-category");
  });

  it("shows an error with Retry, and Retry loads the cart", async () => {
    let fail = true;
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
      http.get("*/api/cart", () =>
        fail
          ? HttpResponse.json({ status: 503, code: "INTERNAL_ERROR", detail: "Cart is unavailable." }, { status: 503 })
          : HttpResponse.json(cart([cartLine()])),
      ),
    );
    renderWithClient(<CartView />);
    expect(await screen.findByText("Cart is unavailable.")).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("list", { name: "Cart items" })).toBeInTheDocument();
  });
});

describe("cart without a valid session (#33)", () => {
  it("asks to log in instead of loading forever when the cookie is no longer accepted", async () => {
    server.use(
      http.get("*/api/auth/me", () =>
        HttpResponse.json({ status: 401, code: "UNAUTHENTICATED" }, { status: 401, headers: { "Content-Type": "application/problem+json" } }),
      ),
    );
    renderWithClient(<CartView />);
    expect(await screen.findByText("Please log in to see your cart")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login?next=%2Fcart");
  });
});
