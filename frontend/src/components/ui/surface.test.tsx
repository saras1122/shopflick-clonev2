import { render, screen, within } from "@testing-library/react";
import { ShoppingCart } from "lucide-react";
import { describe, expect, it } from "vitest";
import { CheckoutSteps, EmptyState, PageHeader, riseDelay } from "./surface";

// #41: shared pieces of the shopper pages.
describe("surface", () => {
  it("staggers by position and caps the delay so long lists do not lag", () => {
    expect(riseDelay(0)).toEqual({ animationDelay: "0ms" });
    expect(riseDelay(2)).toEqual({ animationDelay: "140ms" });
    expect(riseDelay(50)).toEqual({ animationDelay: "560ms" });
    expect(riseDelay(3, 100)).toEqual({ animationDelay: "300ms" });
  });

  it.each([
    [0, ["1Cart", "2Checkout", "3Confirmation"]],
    [1, ["Cart (done)", "2Checkout", "3Confirmation"]],
    [2, ["Cart (done)", "Checkout (done)", "3Confirmation"]],
  ] as const)("marks step %i as current and earlier steps as done", (current, texts) => {
    render(<CheckoutSteps current={current} />);
    const steps = within(screen.getByRole("list", { name: "Checkout progress" })).getAllByRole("listitem");
    expect(steps.map((s) => s.textContent)).toEqual(texts);
    steps.forEach((step, i) => expect(step.getAttribute("aria-current")).toBe(i === current ? "step" : null));
  });

  it("renders the page title as the h1 with its back link, and an empty state with its action", () => {
    render(
      <>
        <PageHeader title="Cart" back={{ href: "/product-category", label: "Continue shopping" }} />
        <EmptyState icon={ShoppingCart} title="Your cart is empty">
          <a href="/product-category">Shop now</a>
        </EmptyState>
      </>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Cart" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute("href", "/product-category");
    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shop now" })).toBeInTheDocument();
  });

  it("lets the empty state's children carry the message when no title is given", () => {
    const { container } = render(
      <EmptyState icon={ShoppingCart}>
        <h1>No access</h1>
      </EmptyState>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "No access" })).toBeInTheDocument();
    expect(container.querySelectorAll("p")).toHaveLength(0);
  });
});
