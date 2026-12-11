import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { category, page, summary } from "@/test/fixtures";
import { navigationMock, resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { ProductBrowser } from "./ProductBrowser";

vi.mock("next/navigation", () => navigationMock);

const requests: URLSearchParams[] = [];

function serve(handler: (params: URLSearchParams) => Response | Promise<Response>) {
  server.use(
    http.get("*/api/categories", () => HttpResponse.json([category("airpodes", 3), category("shoes", 2), category("camera", 0)])),
    http.get("*/api/products", ({ request }) => {
      const params = new URL(request.url).searchParams;
      requests.push(params);
      return handler(params);
    }),
  );
}

// TC-CAT-20 (F2-AC3…10)
describe("ProductBrowser", () => {
  beforeEach(() => {
    requests.length = 0;
  });

  it("reads category, sort and q from the URL and shows the total", async () => {
    resetNavigation("q=air&category=shoes&category=airpodes&sort=price_asc", "/search");
    serve(() => HttpResponse.json(page([summary({ name: "Air one" })], { totalItems: 31, totalPages: 2 })));
    renderWithClient(<ProductBrowser mode="search" />);

    expect(await screen.findByText("31 results")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Results for “air”");
    const sent = requests[0]!;
    expect(sent.get("q")).toBe("air");
    expect(sent.getAll("category")).toEqual(["shoes", "airpodes"]);
    expect(sent.get("sort")).toBe("price_asc");
    expect(sent.get("size")).toBe("24");

    const filters = screen.getByRole("complementary", { name: "Filters" });
    expect(within(filters).getByRole("radio", { name: "Price: low to high" })).toBeChecked();
    expect(within(filters).getByRole("checkbox", { name: "Shoes" })).toBeChecked();
    expect(within(filters).getByRole("checkbox", { name: "Camera" })).not.toBeChecked();
  });

  it("writes filter and sort changes to the URL, keeping the sort", async () => {
    resetNavigation("category=shoes&sort=price_desc", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="category" />);
    const filters = screen.getByRole("complementary", { name: "Filters" });

    await user.click(await within(filters).findByRole("checkbox", { name: "Airpodes" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?category=shoes&category=airpodes&sort=price_desc", {
      scroll: false,
    });
    await user.click(within(filters).getByRole("checkbox", { name: "Shoes" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?sort=price_desc", { scroll: false });
    await user.click(within(filters).getByRole("radio", { name: "Newest" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?category=shoes", { scroll: false });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Shoes");
  });

  it("ignores q on the shop page", async () => {
    resetNavigation("q=air", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    renderWithClient(<ProductBrowser mode="category" />);
    await screen.findByText("1 result");
    expect(requests[0]!.get("q")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Shop");
  });

  it("appends the next page with Load more", async () => {
    resetNavigation("", "/search");
    serve((params) =>
      HttpResponse.json(
        params.get("page") === "0"
          ? page([summary({ name: "First" })], { totalItems: 2, totalPages: 2, size: 1 })
          : page([summary({ name: "Second" })], { page: 1, totalItems: 2, totalPages: 2, size: 1 }),
      ),
    );
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="search" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("All products");
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    expect(await screen.findByText("Second")).toBeInTheDocument();
    expect(screen.getByText("First")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("shows the empty state with a way back to the shop", async () => {
    resetNavigation("q=zzz", "/search");
    serve(() => HttpResponse.json(page([])));
    renderWithClient(<ProductBrowser mode="search" />);
    expect(await screen.findByText("No products found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the shop" })).toHaveAttribute("href", "/product-category");
    expect(screen.getByText("0 results")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("shows the error with Retry", async () => {
    resetNavigation("", "/search");
    let fail = true;
    serve(() =>
      fail
        ? HttpResponse.json({ status: 500, detail: "Something went wrong. Please try again." }, { status: 500 })
        : HttpResponse.json(page([summary({ name: "Back again" })])),
    );
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="search" />);
    const alert = await screen.findByRole("alert");
    fail = false;
    await user.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Back again")).toBeInTheDocument();
  });

  it("opens the filters in a drawer on small screens", async () => {
    resetNavigation("", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="category" />);
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const drawer = screen.getByRole("dialog", { name: "Filters" });
    await user.click(await within(drawer).findByRole("checkbox", { name: "Camera" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?category=camera", { scroll: false });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

// TC-CAT-32 (F14-AC5…8)
describe("ProductBrowser price and stock filters", () => {
  beforeEach(() => {
    requests.length = 0;
  });

  it("sends the URL's filters to the API and shows them in the panel", async () => {
    resetNavigation("category=shoes&minPrice=500&maxPrice=2000&inStock=true", "/product-category");
    serve(() => HttpResponse.json(page([summary()], { totalItems: 7 })));
    renderWithClient(<ProductBrowser mode="category" />);

    expect(await screen.findByText("7 results")).toBeInTheDocument();
    const sent = requests[0]!;
    expect(sent.get("minPrice")).toBe("500");
    expect(sent.get("maxPrice")).toBe("2000");
    expect(sent.get("inStock")).toBe("true");
    expect(sent.getAll("category")).toEqual(["shoes"]);

    const filters = screen.getByRole("complementary", { name: "Filters" });
    expect(within(filters).getByRole("group", { name: "Price" })).toBeInTheDocument();
    expect(within(filters).getByRole("textbox", { name: "Min (₹)" })).toHaveValue("500");
    expect(within(filters).getByRole("textbox", { name: "Max (₹)" })).toHaveValue("2000");
    expect(within(filters).getByRole("checkbox", { name: "In stock only" })).toBeChecked();
    expect(within(filters).getByText("₹500.00 – ₹2,000.00")).toBeInTheDocument();
  });

  it("applies the price range with the button or Enter, keeping category and sort", async () => {
    resetNavigation("category=shoes&sort=price_asc", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="category" />);
    const filters = screen.getByRole("complementary", { name: "Filters" });

    await user.type(within(filters).getByRole("textbox", { name: "Min (₹)" }), "499.99");
    await user.type(within(filters).getByRole("textbox", { name: "Max (₹)" }), " 2000 ");
    await user.click(within(filters).getByRole("button", { name: "Apply" }));
    await waitFor(() =>
      expect(router.push).toHaveBeenLastCalledWith(
        "/product-category?category=shoes&sort=price_asc&minPrice=499.99&maxPrice=2000",
        { scroll: false },
      ),
    );

    router.push.mockClear();
    const max = within(filters).getByRole("textbox", { name: "Max (₹)" });
    await user.clear(max);
    await user.type(max, "750{Enter}");
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
    expect(router.push.mock.calls[0]![0]).toContain("maxPrice=750");
  });

  it("shows an inline error for min > max or a bad number and applies nothing", async () => {
    resetNavigation("", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="category" />);
    await screen.findByText("1 result");
    const filters = screen.getByRole("complementary", { name: "Filters" });
    const min = within(filters).getByRole("textbox", { name: "Min (₹)" });
    const max = within(filters).getByRole("textbox", { name: "Max (₹)" });

    await user.type(min, "2000");
    await user.type(max, "500");
    await user.click(within(filters).getByRole("button", { name: "Apply" }));
    expect(await within(filters).findByText("Max price must be at least the min price")).toBeInTheDocument();
    expect(max).toHaveAttribute("aria-invalid", "true");
    expect(max).toHaveAccessibleDescription("Max price must be at least the min price");

    await user.clear(min);
    await user.type(min, "12.345");
    await user.clear(max);
    await user.click(within(filters).getByRole("button", { name: "Apply" }));
    expect(await within(filters).findByText("Enter a min price like 499 or 499.99")).toBeInTheDocument();
    expect(min).toHaveAccessibleDescription("Enter a min price like 499 or 499.99");

    expect(router.push).not.toHaveBeenCalled();
    expect(requests).toHaveLength(1);
  });

  it("toggles In stock only at once", async () => {
    resetNavigation("category=shoes", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    const user = userEvent.setup();
    const { unmount } = renderWithClient(<ProductBrowser mode="category" />);
    let filters = screen.getByRole("complementary", { name: "Filters" });
    await user.click(within(filters).getByRole("checkbox", { name: "In stock only" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?category=shoes&inStock=true", { scroll: false });
    unmount();

    resetNavigation("category=shoes&inStock=true", "/product-category");
    renderWithClient(<ProductBrowser mode="category" />);
    filters = screen.getByRole("complementary", { name: "Filters" });
    await user.click(within(filters).getByRole("checkbox", { name: "In stock only" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?category=shoes", { scroll: false });
  });

  it("clears price and stock but keeps category, sort and q", async () => {
    resetNavigation("q=air&category=shoes&sort=price_desc&minPrice=500&inStock=true", "/search");
    serve(() => HttpResponse.json(page([summary()])));
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="search" />);
    const filters = screen.getByRole("complementary", { name: "Filters" });
    expect(within(filters).getByText("₹500.00 and above")).toBeInTheDocument();

    await user.click(within(filters).getByRole("button", { name: "Clear filters" }));
    expect(router.push).toHaveBeenLastCalledWith("/search?q=air&category=shoes&sort=price_desc", { scroll: false });
  });

  it("shows the range with formatINR when only a max is set", async () => {
    resetNavigation("maxPrice=1500.5", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    renderWithClient(<ProductBrowser mode="category" />);
    const filters = screen.getByRole("complementary", { name: "Filters" });
    expect(within(filters).getByText("Up to ₹1,500.50")).toBeInTheDocument();
  });

  it("offers Clear filters in the empty state", async () => {
    resetNavigation("category=shoes&minPrice=99999", "/product-category");
    serve(() => HttpResponse.json(page([])));
    const user = userEvent.setup();
    renderWithClient(<ProductBrowser mode="category" />);
    const results = screen.getByRole("region", { name: "Results" });
    expect(await within(results).findByText("No products found")).toBeInTheDocument();
    await user.click(within(results).getByRole("button", { name: "Clear filters" }));
    expect(router.push).toHaveBeenLastCalledWith("/product-category?category=shoes", { scroll: false });
  });

  it("never sends invalid URL values to the API", async () => {
    resetNavigation("minPrice=abc&maxPrice=-5&inStock=yes", "/product-category");
    serve(() => HttpResponse.json(page([summary()])));
    renderWithClient(<ProductBrowser mode="category" />);
    await screen.findByText("1 result");
    const sent = requests[0]!;
    expect(sent.has("minPrice")).toBe(false);
    expect(sent.has("maxPrice")).toBe(false);
    expect(sent.has("inStock")).toBe(false);
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });
});
