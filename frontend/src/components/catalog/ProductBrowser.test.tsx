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
