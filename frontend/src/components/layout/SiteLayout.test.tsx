import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Providers } from "@/app/providers";
import { navigationMock, pathname, resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

vi.mock("next/navigation", () => navigationMock);

const admin = { id: 1, name: "Asha", email: "asha@example.com", role: "ADMIN", createdAt: "2026-12-09T10:00:00Z" };
const shopper = { ...admin, role: "GENERAL" };

/** Routes that exist today or are v1 paths guarded by proxy.ts (UI_DESIGN §2). */
const KNOWN_ROUTES = ["/", "/login", "/product-category", "/cart", "/history"];

describe("SiteHeader", () => {
  beforeEach(() => resetNavigation());

  it("has the logo, v1's links and the session control", async () => {
    // TC-UI-01
    renderWithClient(<SiteHeader />);
    expect(screen.getByRole("link", { name: "ShopFlick home" })).toHaveAttribute("href", "/");
    const nav = screen.getByRole("navigation", { name: "Main" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["HOME", "ORDERS", "CART", "SHOES"]);
    expect(within(nav).getByRole("link", { name: "SHOES" })).toHaveAttribute("href", "/product-category?category=shoes");
    expect(within(nav).getByRole("link", { name: "ORDERS" })).toHaveAttribute("href", "/history");
    expect(within(nav).getByRole("link", { name: "CART" })).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("shows ADMIN only to admins", async () => {
    // TC-UI-02
    server.use(http.get("*/api/auth/me", () => HttpResponse.json(admin)));
    const { unmount } = renderWithClient(<SiteHeader />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(await within(nav).findByRole("link", { name: "ADMIN" })).toHaveAttribute("href", "/admin-panel");
    unmount();

    server.use(http.get("*/api/auth/me", () => HttpResponse.json(shopper)));
    renderWithClient(<SiteHeader />);
    await screen.findByRole("button", { name: "Logout" });
    expect(screen.queryByRole("link", { name: "ADMIN" })).not.toBeInTheDocument();
  });

  it("opens the mobile menu as a drawer that traps focus and closes on Esc and route change", async () => {
    // TC-UI-03
    const user = userEvent.setup();
    const { rerender } = renderWithClient(<SiteHeader />);
    const opener = screen.getByRole("button", { name: "Open menu" });
    await user.click(opener);

    const drawer = screen.getByRole("dialog", { name: "Menu" });
    expect(drawer).toHaveAttribute("aria-modal", "true");
    const close = within(drawer).getByRole("button", { name: "Close menu" });
    expect(close).toHaveFocus();
    const items = within(drawer).getAllByRole("link");
    items.at(-1)!.focus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(items.at(-1)).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();

    await user.click(opener);
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeInTheDocument();
    pathname.current = "/cart";
    rerender(<SiteHeader />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the drawer from the backdrop or a link", async () => {
    const user = userEvent.setup();
    renderWithClient(<SiteHeader />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("link", { name: "CART" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("toggles the search box on small screens", async () => {
    const user = userEvent.setup();
    renderWithClient(<SiteHeader />);
    const toggle = screen.getByRole("button", { name: "Open search" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Close search" })).toHaveAttribute("aria-expanded", "true");
  });
});

describe("SiteFooter", () => {
  it("keeps v1's brand text and links only to real pages, with icons", () => {
    // TC-UI-04
    const { container } = renderWithClient(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText("ShopFlick")).toBeInTheDocument();
    expect(within(footer).getByText("Choose your favourite Item")).toBeInTheDocument();
    const links = within(footer).getAllByRole("link");
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const link of links) {
      const href = link.getAttribute("href")!;
      expect(KNOWN_ROUTES).toContain(href.split("?")[0]);
    }
    expect(container.querySelectorAll("footer svg").length).toBe(links.length);
  });
});

describe("Toaster", () => {
  it("announces toasts through a live region", async () => {
    // TC-UI-05
    render(
      <Providers>
        <p>page</p>
      </Providers>,
    );
    act(() => {
      toast.success("Saved");
    });
    const message = await screen.findByText("Saved");
    await waitFor(() => expect(message.closest("[aria-live]")).toHaveAttribute("aria-live", "polite"));
  });
});
