import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { queryKeys, useLogout } from "@/lib/queries";
import { cart, cartLine, shopper } from "@/test/fixtures";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { CartBadge } from "./CartBadge";

// TC-CART-19 (F4-AC12)
describe("CartBadge", () => {
  it("shows the total quantity and follows the cached cart", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
      http.get("*/api/cart", () => HttpResponse.json(cart([cartLine({ quantity: 2 }), cartLine({ id: 2, quantity: 1 })]))),
    );
    const { client } = renderWithClient(<CartBadge />);
    expect(await screen.findByTestId("cart-badge")).toHaveTextContent("3 items");

    // A mutation writes the server's new cart into the cache (useAddToCart / useUpdateCartItem).
    act(() => client.setQueryData(queryKeys.cart, cart([cartLine({ quantity: 1 })])));
    await waitFor(() => expect(screen.getByTestId("cart-badge")).toHaveTextContent("1 item"));
  });

  it("is hidden at 0", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
      http.get("*/api/cart", () => HttpResponse.json(cart([]))),
    );
    const { client } = renderWithClient(<CartBadge />);
    await waitFor(() => expect(client.getQueryData(queryKeys.cart)).toEqual(cart([])));
    expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument();
  });

  it("is hidden for guests, who never ask for a cart", async () => {
    let asked = false;
    server.use(
      http.get("*/api/cart", () => {
        asked = true;
        return HttpResponse.json(cart([cartLine()]));
      }),
    );
    const { client } = renderWithClient(<CartBadge />);
    await waitFor(() => expect(client.getQueryData(queryKeys.session)).toBeNull());
    expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument();
    expect(asked).toBe(false);
  });

  it("disappears on logout, though nothing else re-renders it", async () => {
    document.cookie = "XSRF-TOKEN=t; path=/";
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
      http.get("*/api/cart", () => HttpResponse.json(cart([cartLine()]))),
      http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),
    );
    // A sibling, like SessionNav in the header: only it re-renders when the logout mutation runs.
    function LogoutButton() {
      const logout = useLogout();
      return (
        <button type="button" onClick={() => logout.mutate()}>
          Logout
        </button>
      );
    }
    const { client } = renderWithClient(
      <>
        <CartBadge />
        <LogoutButton />
      </>,
    );
    expect(await screen.findByTestId("cart-badge")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Logout" }));
    await waitFor(() => expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument());
    expect(client.getQueryData(queryKeys.cart)).toBeUndefined();
  });
});
