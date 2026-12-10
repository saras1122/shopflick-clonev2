import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CartBadge } from "@/components/cart/CartBadge";
import type { WishlistItemDto } from "@/lib/types";
import { cart, cartLine, page, shopper, summary } from "@/test/fixtures";
import { resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { WishlistView } from "./WishlistView";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

function item(overrides: Partial<WishlistItemDto> = {}): WishlistItemDto {
  return { product: summary({ id: 7, name: "boAt Airdopes 141", brand: "boAt", sellingPrice: 1299, mrp: 4490 }), savedAt: "2026-12-10T10:00:00Z", available: true, ...overrides };
}

/** A signed-in shopper; `serverCart.current` is what K1 answers. */
const serverCart = { current: cart() };
function signedIn() {
  serverCart.current = cart();
  server.use(
    http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
    http.get("*/api/cart", () => HttpResponse.json(serverCart.current)),
  );
}

/** Serves W1 from a list the test can change, honouring page and size. */
function wishlistOf(items: WishlistItemDto[]) {
  const state = { items: [...items], requests: [] as string[] };
  server.use(
    http.get("*/api/wishlist", async ({ request }) => {
      const url = new URL(request.url);
      state.requests.push(url.search);
      const p = Number(url.searchParams.get("page"));
      const size = Number(url.searchParams.get("size"));
      const slice = state.items.slice(p * size, p * size + size);
      const totalPages = Math.ceil(state.items.length / size);
      return HttpResponse.json(page(slice, { page: p, size, totalItems: state.items.length, totalPages }));
    }),
    http.delete("*/api/wishlist/items/:id", ({ params }) => {
      state.items = state.items.filter((i) => i.product.id !== Number(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return state;
}

beforeEach(() => {
  resetNavigation("", "/wishlist");
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
});

// TC-WSH-15 (F13-AC6, F13-AC8)
describe("Wishlist page states", () => {
  it("shows a skeleton while loading, then the rows with brand, name and the server's price", async () => {
    signedIn();
    server.use(
      http.get("*/api/wishlist", async () => {
        await delay(30);
        return HttpResponse.json(page([item()]));
      }),
    );
    renderWithClient(<WishlistView />);
    expect(await screen.findByRole("status", { name: "Loading your wishlist" })).toBeInTheDocument();
    const list = await screen.findByRole("list", { name: "Wishlist items" });
    const row = within(list).getByRole("listitem");
    expect(within(row).getByText("boAt")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "boAt Airdopes 141" })).toHaveAttribute("href", "/product/7");
    expect(within(row).getByText("₹1,299.00")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Move to cart: boAt Airdopes 141" })).toBeEnabled();
  });

  it("shows the empty state with a link to the shop", async () => {
    signedIn();
    wishlistOf([]);
    renderWithClient(<WishlistView />);
    expect(await screen.findByText("Your wishlist is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shop now" })).toHaveAttribute("href", "/product-category");
  });

  it("shows the error with Retry, and Retry loads the list", async () => {
    signedIn();
    let fail = true;
    server.use(
      http.get("*/api/wishlist", () =>
        fail
          ? HttpResponse.json({ status: 500, code: "INTERNAL_ERROR", detail: "Something went wrong. Please try again." }, { status: 500 })
          : HttpResponse.json(page([item()])),
      ),
    );
    renderWithClient(<WishlistView />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong. Please try again.");
    fail = false;
    await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("list", { name: "Wishlist items" })).toBeInTheDocument();
  });

  it("asks a signed-out visitor to log in", async () => {
    renderWithClient(<WishlistView />);
    expect(await screen.findByText("Please log in to see your wishlist")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login?next=%2Fwishlist");
  });

  it("removes an item with a toast", async () => {
    signedIn();
    const state = wishlistOf([item(), item({ product: summary({ id: 8, name: "Cam" }) })]);
    renderWithClient(<WishlistView />);
    await userEvent.click(await screen.findByRole("button", { name: "Remove: boAt Airdopes 141" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Removed from wishlist"));
    await waitFor(() => expect(screen.queryByRole("link", { name: "boAt Airdopes 141" })).not.toBeInTheDocument());
    expect(screen.getByRole("link", { name: "Cam" })).toBeInTheDocument();
    expect(state.items).toHaveLength(1);
  });

  it("reads ?page= from the URL, pages with Next, and goes back one page when its last item is removed", async () => {
    signedIn();
    resetNavigation("page=2", "/wishlist");
    const many = Array.from({ length: 25 }, (_, i) => item({ product: summary({ id: 100 + i, name: `Item ${i}` }) }));
    const state = wishlistOf(many);
    renderWithClient(<WishlistView />);
    expect(await screen.findByRole("link", { name: "Item 24" })).toBeInTheDocument();
    expect(state.requests[0]).toBe("?page=1&size=24");
    const pages = screen.getByRole("navigation", { name: "Wishlist pages" });
    expect(within(pages).getByText("Page 2 of 2")).toBeInTheDocument();

    await userEvent.click(within(pages).getByRole("button", { name: "Previous" }));
    expect(router.replace).toHaveBeenCalledWith("/wishlist", { scroll: false });

    await userEvent.click(screen.getByRole("button", { name: "Remove: Item 24" }));
    await waitFor(() => expect(router.replace).toHaveBeenLastCalledWith("/wishlist", { scroll: false }));
    expect(router.replace).toHaveBeenCalledTimes(2);
  });
});

// TC-WSH-16 (F13-AC9, F13-AC10)
describe("Move to cart", () => {
  it("is disabled for unavailable and out-of-stock items, with the reason shown", async () => {
    signedIn();
    wishlistOf([
      item({ product: summary({ id: 1, name: "Gone" }), available: false }),
      item({ product: summary({ id: 2, name: "Empty", stock: 0, inStock: false }) }),
    ]);
    renderWithClient(<WishlistView />);
    expect(await screen.findByRole("button", { name: "Move to cart: Gone" })).toBeDisabled();
    expect(screen.getByText("No longer available")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move to cart: Empty" })).toBeDisabled();
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove: Gone" })).toBeEnabled();
  });

  it("moves an item: busy while it runs, the badge updates, the row leaves and a toast says so", async () => {
    signedIn();
    const state = wishlistOf([item()]);
    server.use(
      http.post("*/api/wishlist/items/:id/move-to-cart", async ({ params }) => {
        await delay(30);
        state.items = state.items.filter((i) => i.product.id !== Number(params.id));
        serverCart.current = cart([cartLine({ quantity: 1 })]);
        return HttpResponse.json(serverCart.current);
      }),
    );
    renderWithClient(
      <>
        <CartBadge />
        <WishlistView />
      </>,
    );
    const move = await screen.findByRole("button", { name: "Move to cart: boAt Airdopes 141" });
    expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument();
    await userEvent.click(move);
    expect(move).toHaveAttribute("aria-busy", "true");
    expect(move).toBeDisabled();
    expect(await screen.findByTestId("cart-badge")).toHaveTextContent("1");
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Moved boAt Airdopes 141 to your cart"));
    expect(await screen.findByText("Your wishlist is empty")).toBeInTheDocument();
  });

  it("shows the server's message when the move is refused", async () => {
    signedIn();
    wishlistOf([item()]);
    server.use(
      http.post("*/api/wishlist/items/:id/move-to-cart", () =>
        HttpResponse.json({ status: 409, code: "OUT_OF_STOCK", detail: "This product is out of stock." }, { status: 409 }),
      ),
    );
    renderWithClient(<WishlistView />);
    await userEvent.click(await screen.findByRole("button", { name: "Move to cart: boAt Airdopes 141" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This product is out of stock."));
  });
});
