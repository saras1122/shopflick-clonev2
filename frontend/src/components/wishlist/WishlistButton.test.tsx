import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { isValidElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductCard } from "@/components/catalog/ProductCard";
import { shopper, summary } from "@/test/fixtures";
import { resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { WishlistButton } from "./WishlistButton";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const problem = (status: number, code: string, detail: string) => ({ status, code, detail });

/** A signed-in shopper whose saved ids live on a tiny fake server, so save and remove round-trip. */
function signedInWith(saved: number[]) {
  const ids = new Set(saved);
  const calls = { put: 0, delete: 0 };
  server.use(
    http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
    http.get("*/api/wishlist/ids", () => HttpResponse.json({ productIds: [...ids] })),
    http.put("*/api/wishlist/items/:id", async ({ params }) => {
      calls.put += 1;
      await delay(20);
      ids.add(Number(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete("*/api/wishlist/items/:id", async ({ params }) => {
      calls.delete += 1;
      await delay(20);
      ids.delete(Number(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return calls;
}

beforeEach(() => {
  resetNavigation();
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
  window.history.replaceState({}, "", "/product/7?ref=home");
});

// TC-WSH-14 (F13-AC1, F13-AC4, F13-AC5)
describe("WishlistButton", () => {
  it("saves, then removes, with aria-pressed and the toasts; disabled while the request runs", async () => {
    const calls = signedInWith([]);
    renderWithClient(<WishlistButton productId={7} productName="boAt Airdopes 141" />);
    const heart = await screen.findByRole("button", { name: "Save boAt Airdopes 141 to wishlist" });
    expect(heart).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(heart);
    expect(heart).toBeDisabled();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Saved to wishlist"));
    const saved = await screen.findByRole("button", { name: "Remove boAt Airdopes 141 from wishlist" });
    expect(saved).toHaveAttribute("aria-pressed", "true");
    expect(saved).toBeEnabled();
    expect(calls.put).toBe(1);

    await userEvent.click(saved);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Removed from wishlist"));
    expect(await screen.findByRole("button", { name: "Save boAt Airdopes 141 to wishlist" })).toHaveAttribute("aria-pressed", "false");
    expect(calls.delete).toBe(1);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows filled for a product that is already saved", async () => {
    signedInWith([7]);
    renderWithClient(<WishlistButton productId={7} productName="Pods" />);
    expect(await screen.findByRole("button", { name: "Remove Pods from wishlist" })).toHaveAttribute("aria-pressed", "true");
  });

  it("asks a guest to log in, with a link back to this page", async () => {
    server.use(http.put("*/api/wishlist/items/:id", () => HttpResponse.json(problem(401, "UNAUTHENTICATED", "Please sign in to continue."), { status: 401 })));
    renderWithClient(<WishlistButton productId={7} productName="Pods" />);
    await userEvent.click(screen.getByRole("button", { name: "Save Pods to wishlist" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    const [message, options] = toast.error.mock.calls[0] as [string, { description: ReactElement<{ href: string }> }];
    expect(message).toBe("Please log in");
    expect(isValidElement(options.description)).toBe(true);
    expect(options.description.props.href).toBe("/login?next=%2Fproduct%2F7%3Fref%3Dhome");
  });

  it("says when the wishlist is full, and shows the server's message otherwise", async () => {
    signedInWith([]);
    server.use(http.put("*/api/wishlist/items/:id", () => HttpResponse.json(problem(409, "WISHLIST_FULL", "Full."), { status: 409 })));
    renderWithClient(<WishlistButton productId={7} productName="Pods" />);
    await userEvent.click(await screen.findByRole("button", { name: "Save Pods to wishlist" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Your wishlist is full (100 items)"));

    server.use(http.put("*/api/wishlist/items/:id", () => HttpResponse.json(problem(404, "NOT_FOUND", "Product not found"), { status: 404 })));
    await userEvent.click(screen.getByRole("button", { name: "Save Pods to wishlist" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Product not found"));
  });

  it("sits on every card variant as a sibling of the image link, not inside it", () => {
    for (const variant of ["grid", "scroller", "showcase", "trending"] as const) {
      const { unmount } = renderWithClient(<ProductCard product={summary({ id: 9, name: "Cam", stock: 0, inStock: false })} variant={variant} />);
      const heart = screen.getByRole("button", { name: "Save Cam to wishlist" });
      expect(heart.closest("a")).toBeNull();
      expect(heart).toHaveClass("h-11", "w-11");
      unmount();
    }
  });
});
