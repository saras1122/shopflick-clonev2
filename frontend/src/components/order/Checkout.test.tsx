import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/queries";
import { checkoutPreview, orderDetail } from "@/test/fixtures";
import { resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { CheckoutView } from "./CheckoutView";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);

function servePreview(preview = checkoutPreview()) {
  server.use(http.get("*/api/checkout/preview", () => HttpResponse.json(preview)));
}

async function fillShipping(overrides: Partial<Record<string, string>> = {}) {
  const values: Record<string, string> = {
    "Full name": "Asha Rao",
    Email: "asha@example.com",
    "Mobile number": "0987654321",
    Pincode: "110001",
    Address: "12 MG Road",
    City: "Delhi",
    ...overrides,
  };
  for (const [label, value] of Object.entries(values)) {
    const field = screen.getByLabelText(label);
    await userEvent.clear(field);
    if (value) await userEvent.type(field, value);
  }
}

const placeOrderButton = () => screen.getByRole("button", { name: /Place order|Placing order/ });

beforeEach(() => {
  resetNavigation("", "/booking");
  document.cookie = "XSRF-TOKEN=t; path=/";
});

// TC-ORD-25 (F5-AC1, F5-AC2, F5-AC3)
describe("checkout summary", () => {
  it("shows the server's amounts, the fee label, the delivery date and the store contact", async () => {
    servePreview(checkoutPreview({ feeLabel: "Handling" }));
    renderWithClient(<CheckoutView />);
    const payment = within(await screen.findByRole("region", { name: "Payment info" }));
    const value = (term: string) => payment.getByText(term).nextElementSibling;
    expect(value("Total Items")).toHaveTextContent("2");
    expect(value("Total Amount")).toHaveTextContent("₹2,598.00");
    expect(value("Handling")).toHaveTextContent("₹100.00");
    expect(value("Total")).toHaveTextContent("₹2,698.00");
    expect(value("Delivered by")).toHaveTextContent("14 Dec 2026");
    const contact = within(screen.getByRole("region", { name: "Contact info" }));
    expect(contact.getByRole("link", { name: "info@yourdomain.com" })).toHaveAttribute("href", "mailto:info@yourdomain.com");
    expect(contact.getByRole("link", { name: "+440 875369208" })).toHaveAttribute("href", "tel:+440875369208");
  });

  // #39: professional layout — progress steps and the way back to the cart.
  it("shows the checkout steps with Checkout as the current one, and links back to the cart", async () => {
    servePreview(checkoutPreview());
    renderWithClient(<CheckoutView />);
    await screen.findByRole("region", { name: "Order info" });
    const steps = within(screen.getByRole("list", { name: "Checkout progress" })).getAllByRole("listitem");
    expect(steps.map((s) => s.textContent)).toEqual(["Cart (done)", "2Checkout", "3Confirmation"]);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "Back to cart" })).toHaveAttribute("href", "/cart");
  });

  it("offers the shop when the cart is empty", async () => {
    servePreview(checkoutPreview({ items: [], itemCount: 0, subtotal: 0, total: 100 }));
    renderWithClient(<CheckoutView />);
    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Place order" })).not.toBeInTheDocument();
  });
});

// TC-ORD-24 (F5-AC4, F5-AC10)
describe("shipping form", () => {
  it("checks the fields like the server does", async () => {
    servePreview();
    renderWithClient(<CheckoutView />);
    await screen.findByRole("region", { name: "Shipping info" });
    await fillShipping({ "Mobile number": "98765", Pincode: "012345", Email: "nope", City: "" });
    await userEvent.click(placeOrderButton());
    expect(await screen.findByText("Enter a 10-digit mobile number")).toBeInTheDocument();
    expect(screen.getByText("Enter a 6-digit pincode")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Enter your city")).toBeInTheDocument();
    expect(screen.getByLabelText("Pincode")).toHaveAttribute("aria-invalid", "true");
  });

  it("sends trimmed text values, waits, then opens the confirmation", async () => {
    servePreview();
    let sent: unknown;
    server.use(
      http.post("*/api/orders", async ({ request }) => {
        sent = await request.json();
        await delay(30);
        return HttpResponse.json(orderDetail({ id: 41 }), { status: 201 });
      }),
    );
    const { client } = renderWithClient(<CheckoutView />);
    await screen.findByRole("region", { name: "Shipping info" });
    await fillShipping({ City: "  Delhi  " });
    await userEvent.click(placeOrderButton());
    expect(placeOrderButton()).toBeDisabled();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/history/orders/41?placed=1"));
    expect(sent).toEqual({
      shipping: { fullName: "Asha Rao", email: "asha@example.com", mobile: "0987654321", address: "12 MG Road", pincode: "110001", city: "Delhi" },
    });
    expect(client.getQueryData(queryKeys.cart)).toEqual({ items: [], totalQuantity: 0, subtotal: 0 });
    expect(client.getQueryData(queryKeys.order("41"))).toMatchObject({ id: 41 });
  });

  it("puts the server's field errors under the fields", async () => {
    servePreview();
    server.use(
      http.post("*/api/orders", () =>
        HttpResponse.json(
          { status: 400, code: "VALIDATION_FAILED", detail: "Check the highlighted fields.", errors: [{ field: "shipping.pincode", message: "must be a 6-digit pincode" }] },
          { status: 400 },
        ),
      ),
    );
    renderWithClient(<CheckoutView />);
    await screen.findByRole("region", { name: "Shipping info" });
    await fillShipping();
    await userEvent.click(placeOrderButton());
    expect(await screen.findByText("must be a 6-digit pincode")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});

// TC-ORD-26 (F5-AC5)
describe("stock problems at checkout", () => {
  it("lists the short lines with a way back to the cart", async () => {
    servePreview();
    server.use(
      http.post("*/api/orders", () =>
        HttpResponse.json(
          {
            status: 409,
            code: "INSUFFICIENT_STOCK",
            detail: "Some items in your cart are no longer available in the requested quantity.",
            lines: [
              { productId: 7, name: "boAt Airdopes 141", requested: 3, available: 1 },
              { productId: 8, name: "Old pods", requested: 1, available: 0 },
            ],
          },
          { status: 409 },
        ),
      ),
    );
    renderWithClient(<CheckoutView />);
    await screen.findByRole("region", { name: "Shipping info" });
    await fillShipping();
    await userEvent.click(placeOrderButton());
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("boAt Airdopes 141: you asked for 3, only 1 left");
    expect(alert).toHaveTextContent("Old pods: you asked for 1, none are left");
    expect(within(alert).getByRole("link", { name: "Review cart" })).toHaveAttribute("href", "/cart");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("asks for the cart again, so the cart page and badge are not stale (#33)", async () => {
    servePreview();
    let cartCalls = 0;
    server.use(
      http.get("*/api/cart", () => {
        cartCalls += 1;
        return HttpResponse.json({ items: [], itemCount: 0, subtotal: 0 });
      }),
      http.post("*/api/orders", () =>
        HttpResponse.json({ status: 409, code: "PRODUCT_UNAVAILABLE", detail: "A product is no longer sold." }, { status: 409 }),
      ),
    );
    const { client } = renderWithClient(<CheckoutView />);
    client.setQueryData(["cart"], { items: [], itemCount: 0, subtotal: 0 });
    await screen.findByRole("region", { name: "Shipping info" });
    await fillShipping();
    const before = cartCalls;
    await userEvent.click(placeOrderButton());
    await screen.findByRole("alert");
    await waitFor(() => expect(client.getQueryState(["cart"])?.isInvalidated || cartCalls > before).toBe(true));
  });
});
