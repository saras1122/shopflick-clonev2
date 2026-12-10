import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { detail, mockMatchMedia, summary } from "@/test/fixtures";
import { navigationMock, resetNavigation } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { FINE_POINTER } from "@/lib/use-media-query";
import { ProductGallery } from "./ProductGallery";
import { discountPercent, ProductView } from "./ProductView";

vi.mock("next/navigation", () => navigationMock);

function serveProduct(product: ReturnType<typeof detail> | null, recommendations = [summary({ id: 99, name: "Similar pods" })]) {
  server.use(
    http.get("*/api/products/:id", () =>
      product ? HttpResponse.json(product) : HttpResponse.json({ status: 404, code: "NOT_FOUND", detail: "Product not found" }, { status: 404 }),
    ),
    http.get("*/api/products/:id/recommendations", () => HttpResponse.json(recommendations)),
  );
}

const images = [
  { id: "a", url: "/api/images/a" },
  { id: "b", url: "/api/images/b" },
  { id: "c", url: "/api/images/c" },
];

// TC-CAT-22 (F2-AC12, F2-AC13)
describe("ProductGallery", () => {
  it("switches the main image from thumbnails by click or hover", async () => {
    mockMatchMedia([FINE_POINTER]);
    const user = userEvent.setup();
    renderWithClient(<ProductGallery images={images} name="Pods" />);
    const main = () => screen.getByRole("img", { name: "Pods" });
    expect(main()).toHaveAttribute("src", "/api/images/a");
    await user.click(screen.getByRole("button", { name: "Show image 2 of 3" }));
    expect(main()).toHaveAttribute("src", "/api/images/b");
    expect(screen.getByRole("button", { name: "Show image 2 of 3" })).toHaveAttribute("aria-pressed", "true");
    await user.hover(screen.getByRole("button", { name: "Show image 3 of 3" }));
    expect(main()).toHaveAttribute("src", "/api/images/c");
  });

  it("zooms only with a fine pointer", () => {
    mockMatchMedia([FINE_POINTER]);
    renderWithClient(<ProductGallery images={images} name="Pods" />);
    const zoom = screen.getByTestId("image-zoom");
    fireEvent.mouseMove(zoom, { clientX: 10, clientY: 10 });
    expect(zoom).toHaveAttribute("data-zoomed", "true");
    fireEvent.mouseLeave(zoom);
    expect(zoom).toHaveAttribute("data-zoomed", "false");
    expect(screen.queryByRole("button", { name: "Open image of Pods" })).not.toBeInTheDocument();
  });

  it("opens a lightbox on touch devices; Esc closes it and returns focus", async () => {
    mockMatchMedia([]);
    const user = userEvent.setup();
    renderWithClient(<ProductGallery images={images} name="Pods" />);
    expect(screen.queryByTestId("image-zoom")).not.toBeInTheDocument();
    const opener = screen.getByRole("button", { name: "Open image of Pods" });
    await user.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Pods" });
    expect(within(dialog).getByRole("button", { name: "Close image" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Close image" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a placeholder without images and no thumbnails for one image", () => {
    renderWithClient(<ProductGallery images={[]} name="Pods" />);
    expect(screen.getByRole("img", { name: "Pods" }).tagName).toBe("DIV");
    renderWithClient(<ProductGallery images={images.slice(0, 1)} name="Solo" />);
    expect(screen.queryByRole("list", { name: "Product images" })).not.toBeInTheDocument();
  });
});

// TC-CAT-23 (F2-AC12…16, F2-AC19)
describe("ProductView", () => {
  beforeEach(() => resetNavigation("", "/product/7", { id: "7" }));

  it("shows the product, delivery options, the literal description and recommendations", async () => {
    serveProduct(detail({ id: 7, name: "boAt Airdopes 141", brand: "boAt", mrp: 4490, sellingPrice: 1299, description: "<b>x</b>\nsecond line" }));
    renderWithClient(<ProductView />);
    expect(await screen.findByRole("heading", { level: 1, name: "boAt Airdopes 141" })).toBeInTheDocument();
    expect(screen.getByText("₹1,299.00")).toBeInTheDocument();
    expect(screen.getByText("₹4,490.00").tagName).toBe("S");
    expect(screen.getByRole("link", { name: "Airpodes" })).toHaveAttribute("href", "/product-category?category=airpodes");

    const delivery = screen.getByRole("region", { name: "Delivery options" });
    expect(within(delivery).getByText("Express Delivery available")).toBeInTheDocument();
    expect(within(delivery).getByText("FREE DELIVERY")).toBeInTheDocument();
    expect(within(delivery).getByText("15 DAYS FREE RETURN & EXCHANGE*")).toBeInTheDocument();

    const description = within(screen.getByRole("region", { name: "Description" }));
    expect(description.getByText(/<b>x<\/b>/)).toHaveClass("whitespace-pre-line");
    expect(document.querySelector("b")).toBeNull();
    expect(screen.queryByText(/Van Heusen/)).not.toBeInTheDocument();

    const recommended = await screen.findByRole("link", { name: "Similar pods" });
    expect(recommended).toHaveAttribute("href", "/product/99");
    // In stock: the product page and every recommended card can add to the cart (Phase 4).
    for (const button of screen.getAllByRole("button", { name: "Add to Cart" })) expect(button).toBeEnabled();
    expect(screen.getByRole("button", { name: "Buy" })).toBeEnabled();
  });

  // #43: professional product page.
  it("shows a breadcrumb, the saving and an In stock badge", async () => {
    serveProduct(detail({ id: 7, name: "boAt Airdopes 141", mrp: 4490, sellingPrice: 1299 }));
    renderWithClient(<ProductView />);
    const crumbs = within(await screen.findByRole("navigation", { name: "Breadcrumb" }));
    expect(crumbs.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(crumbs.getByRole("link", { name: "Airpodes" })).toHaveAttribute("href", "/product-category?category=airpodes");
    expect(crumbs.getByText("boAt Airdopes 141")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("71% off")).toBeInTheDocument();
    expect(screen.getByText("In stock")).toBeInTheDocument();
  });

  it("shows no saving when the price is not below the MRP, and no In stock badge at stock 0", async () => {
    serveProduct(detail({ id: 7, mrp: 999, sellingPrice: 999, stock: 0, inStock: false }), []);
    renderWithClient(<ProductView />);
    expect(await screen.findByText("Not Available")).toBeInTheDocument();
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument();
    expect(screen.queryByText("In stock")).not.toBeInTheDocument();
  });

  it("rounds the saving to a whole percent", () => {
    expect(discountPercent(1299, 4490)).toBe(71);
    expect(discountPercent(999, 999)).toBe(0);
    expect(discountPercent(1000, 900)).toBe(0);
    expect(discountPercent(2879, 4799)).toBe(40);
  });

  it("offers no buying and shows Not Available at stock 0", async () => {
    serveProduct(detail({ id: 7, stock: 0, inStock: false, description: null }), []);
    renderWithClient(<ProductView />);
    expect(await screen.findByText("Not Available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add to Cart" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buy" })).not.toBeInTheDocument();
    expect(screen.getByText("No description provided.")).toBeInTheDocument();
    expect(await screen.findByText("No similar products yet.")).toBeInTheDocument();
  });

  it("shows the 404 view for an unknown product", async () => {
    serveProduct(null);
    renderWithClient(<ProductView />);
    expect(await screen.findByRole("heading", { name: "Product not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });

  it("shows other errors with Retry", async () => {
    server.use(http.get("*/api/products/:id", () => HttpResponse.json({ status: 500, detail: "Server is down" }, { status: 500 })));
    renderWithClient(<ProductView />);
    expect(await screen.findByText("Server is down")).toBeInTheDocument();
  });
});
