import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { summary } from "@/test/fixtures";
import { ProductCard } from "./ProductCard";

// TC-CAT-19 (F2-AC11)
describe("ProductCard", () => {
  it("shows brand, name, category, price and the struck-through MRP", () => {
    render(<ProductCard product={summary({ id: 7, name: "boAt Airdopes 141", brand: "boAt", sellingPrice: 1299, mrp: 4490 })} />);
    expect(screen.getByText("boAt")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "boAt Airdopes 141" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "boAt Airdopes 141" })).toHaveAttribute("href", "/product/7");
    expect(screen.getByText("₹1,299.00")).toBeInTheDocument();
    expect(screen.getByText("₹4,490.00").tagName).toBe("S");
    expect(screen.getByText("Airpodes")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Add to Cart" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "Available soon");
  });

  it("hides the MRP when it is not higher than the price", () => {
    render(<ProductCard product={summary({ sellingPrice: 999, mrp: 999 })} />);
    expect(screen.getAllByText("₹999.00")).toHaveLength(1);
    expect(screen.queryByText("MRP")).not.toBeInTheDocument();
  });

  it("shows Not Available instead of Add to Cart at stock 0", () => {
    render(<ProductCard product={summary({ stock: 0, inStock: false })} />);
    expect(screen.getByText("Not Available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add to Cart" })).not.toBeInTheDocument();
  });

  it("shows a placeholder when there is no image, and a fixed width in scrollers", () => {
    const { container } = render(<ProductCard product={summary({ imageUrl: null })} variant="scroller" />);
    expect(container.querySelector("article")).toHaveClass("w-56");
    expect(container.querySelector("img")).toBeNull();
  });
});
