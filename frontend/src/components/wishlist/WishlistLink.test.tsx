import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { queryKeys } from "@/lib/queries";
import { shopper } from "@/test/fixtures";
import { resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

beforeEach(() => {
  resetNavigation();
  document.cookie = "XSRF-TOKEN=t; path=/";
});

// TC-WSH-17 (F13-AC12): the header and drawer links, and logout drops the wishlist caches.
describe("WishlistLink", () => {
  it("is hidden for guests", async () => {
    renderWithClient(<SiteHeader />);
    await screen.findByRole("link", { name: "Login" });
    expect(screen.queryByRole("link", { name: /wishlist/i })).not.toBeInTheDocument();
  });

  it("shows signed-in users a heart link in the header and in the mobile drawer", async () => {
    server.use(http.get("*/api/auth/me", () => HttpResponse.json(shopper)));
    renderWithClient(<SiteHeader />);
    expect(await screen.findByRole("link", { name: "Wishlist" })).toHaveAttribute("href", "/wishlist");

    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const drawer = screen.getByRole("dialog", { name: "Menu" });
    expect(within(drawer).getByRole("link", { name: "WISHLIST" })).toHaveAttribute("href", "/wishlist");
  });

  it("drops the wishlist caches on logout", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(shopper)),
      http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),
    );
    const { client } = renderWithClient(<SiteHeader />);
    client.setQueryData(queryKeys.wishlistIds, { productIds: [7] });
    client.setQueryData(queryKeys.wishlist(0), { items: [], page: 0, size: 24, totalItems: 0, totalPages: 0 });

    await userEvent.click(await screen.findByRole("button", { name: "Logout" }));
    await waitFor(() => expect(screen.queryByRole("link", { name: "Wishlist" })).not.toBeInTheDocument());
    expect(client.getQueryData(queryKeys.wishlistIds)).toBeUndefined();
    expect(client.getQueryData(queryKeys.wishlist(0))).toBeUndefined();
  });
});
