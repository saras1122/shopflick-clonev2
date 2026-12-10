import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { summary } from "@/test/fixtures";
import { navigationMock } from "@/test/navigation";
import { renderWithClient } from "@/test/utils";
import { ProductCard } from "./ProductCard";

vi.mock("next/navigation", () => navigationMock);

// TC-CAT-19 (F2-AC11)
describe("ProductCard", () => {
  it("shows brand, name, category, price and the struck-through MRP", () => {
    renderWithClient(<ProductCard product={summary({ id: 7, name: "boAt Airdopes 141", brand: "boAt", sellingPrice: 1299, mrp: 4490 })} />);
    expect(screen.getByText("boAt")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "boAt Airdopes 141" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "boAt Airdopes 141" })).toHaveAttribute("href", "/product/7");
    expect(screen.getByText("₹1,299.00")).toBeInTheDocument();
    expect(screen.getByText("₹4,490.00").tagName).toBe("S");
    expect(screen.getByText("Airpodes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to Cart" })).toBeEnabled();
  });

  it("hides the MRP when it is not higher than the price", () => {
    renderWithClient(<ProductCard product={summary({ sellingPrice: 999, mrp: 999 })} />);
    expect(screen.getAllByText("₹999.00")).toHaveLength(1);
    expect(screen.queryByText("MRP")).not.toBeInTheDocument();
  });

  it("shows Not Available instead of Add to Cart at stock 0", () => {
    renderWithClient(<ProductCard product={summary({ stock: 0, inStock: false })} />);
    expect(screen.getByText("Not Available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add to Cart" })).not.toBeInTheDocument();
  });

  it("shows a placeholder when there is no image, and a fixed width in scrollers", () => {
    const { container } = renderWithClient(<ProductCard product={summary({ imageUrl: null })} variant="scroller" />);
    expect(container.querySelector("article")).toHaveClass("w-56");
    expect(container.querySelector("img")).toBeNull();
  });

  // #37: v1's home page cards.
  it("shows the showcase card as v1's Top Shoes card: By brand, violet price and button", () => {
    renderWithClient(<ProductCard product={summary({ brand: "boAt", sellingPrice: 1299, mrp: 4490 })} variant="showcase" />);
    expect(screen.getByText("boAt").parentElement).toHaveTextContent("By boAt");
    expect(screen.getByText("₹1,299.00")).toHaveClass("text-offer");
    expect(screen.getByText("₹4,490.00").tagName).toBe("S");
    expect(screen.getByRole("button", { name: "Add to Cart" })).toHaveClass("bg-offer");
    expect(screen.queryByText("Airpodes")).not.toBeInTheDocument();
  });

  it("shows the trending card with its category and Not Available at stock 0", () => {
    const { container } = renderWithClient(
      <ProductCard product={summary({ stock: 0, inStock: false })} variant="trending" />,
    );
    expect(container.querySelector("article")).toHaveClass("w-[280px]");
    expect(screen.getByText("Airpodes")).toBeInTheDocument();
    expect(screen.getByText("Not Available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add to Cart" })).not.toBeInTheDocument();
  });
});
