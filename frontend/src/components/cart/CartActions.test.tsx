import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { isValidElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddToCartButton, BuyButton } from "@/components/catalog/AddToCartButton";
import { queryKeys } from "@/lib/queries";
import { cart, cartLine } from "@/test/fixtures";
import { resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const added = cart([cartLine()]);

function answerAdd(status: number, body: unknown = added) {
  let calls = 0;
  server.use(
    http.post("*/api/cart/items", async () => {
      calls += 1;
      await delay(20);
      return HttpResponse.json(body as Record<string, unknown>, { status });
    }),
  );
  return () => calls;
}

const problem = (status: number, code: string, detail: string) => ({ status, code, detail });

beforeEach(() => {
  resetNavigation();
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
  window.history.replaceState({}, "", "/product/7?ref=home");
});

// TC-CART-14 (F4-AC1, F4-AC3, F4-AC4)
describe("Add to Cart", () => {
  it("adds, toasts and puts the server's cart in the cache; one request for a double click", async () => {
    const calls = answerAdd(201);
    const { client } = renderWithClient(<AddToCartButton productId={7} />);
    const button = screen.getByRole("button", { name: "Add to Cart" });

    await userEvent.dblClick(button);
    expect(button).toBeDisabled();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Added to cart"));
    expect(calls()).toBe(1);
    expect(client.getQueryData(queryKeys.cart)).toEqual(added);
    expect(button).toBeEnabled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("asks a guest to log in, with a link back to this page", async () => {
    answerAdd(401, problem(401, "UNAUTHENTICATED", "Please sign in to continue."));
    renderWithClient(<AddToCartButton productId={7} />);
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    const [message, options] = toast.error.mock.calls[0] as [string, { description: ReactElement<{ href: string }> }];
    expect(message).toBe("Please log in");
    expect(isValidElement(options.description)).toBe(true);
    expect(options.description.props.href).toBe("/login?next=%2Fproduct%2F7%3Fref%3Dhome");
  });

  it("says when the product is already in the cart", async () => {
    answerAdd(409, problem(409, "CART_ITEM_EXISTS", "This product is already in your cart."));
    renderWithClient(<AddToCartButton productId={7} />);
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));
    await waitFor(() => expect(toast.info).toHaveBeenCalledWith("Already in your cart"));
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows the server's message for other errors", async () => {
    answerAdd(409, problem(409, "OUT_OF_STOCK", "This product is out of stock."));
    renderWithClient(<AddToCartButton productId={7} />);
    await userEvent.click(screen.getByRole("button", { name: "Add to Cart" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This product is out of stock."));
  });
});

// TC-CART-15 (F4-AC2)
describe("Buy", () => {
  it("adds the product and opens the cart", async () => {
    answerAdd(201);
    renderWithClient(<BuyButton productId={7} />);
    await userEvent.click(screen.getByRole("button", { name: "Buy" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cart"));
  });

  it("opens the cart without an error when the product is already there", async () => {
    answerAdd(409, problem(409, "CART_ITEM_EXISTS", "This product is already in your cart."));
    renderWithClient(<BuyButton productId={7} />);
    await userEvent.click(screen.getByRole("button", { name: "Buy" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cart"));
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });

  it("stays on the page with a toast for any other error", async () => {
    answerAdd(500, problem(500, "INTERNAL_ERROR", "Something went wrong. Please try again."));
    renderWithClient(<BuyButton productId={7} />);
    await userEvent.click(screen.getByRole("button", { name: "Buy" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."));
    expect(router.push).not.toHaveBeenCalled();
  });
});
