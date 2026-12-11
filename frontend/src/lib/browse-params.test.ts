import { describe, expect, it } from "vitest";
import {
  browseSearch,
  categoryHref,
  comparePrices,
  DEFAULT_BROWSE,
  hasPriceOrStockFilter,
  productsApiSearch,
  readBrowse,
  searchHref,
} from "./browse-params";

const NO_FILTERS = { minPrice: null, maxPrice: null, inStock: false };

describe("browse params", () => {
  it("reads repeated and comma-separated categories, sort and q", () => {
    const state = readBrowse(new URLSearchParams("category=shoes&category=watches,shoes&sort=price_desc&q=%20air%20"));
    expect(state).toEqual({ categories: ["shoes", "watches"], sort: "price_desc", q: "air", ...NO_FILTERS });
  });

  it("falls back to newest for an unknown sort and drops empty categories", () => {
    expect(readBrowse(new URLSearchParams("sort=cheapest&category="))).toEqual(DEFAULT_BROWSE);
  });

  it("writes only what differs from the defaults, q only for search", () => {
    const state = { categories: ["shoes", "watches"], sort: "price_asc" as const, q: "a&b", ...NO_FILTERS };
    expect(browseSearch(state, true)).toBe("?q=a%26b&category=shoes&category=watches&sort=price_asc");
    expect(browseSearch(state, false)).toBe("?category=shoes&category=watches&sort=price_asc");
    expect(browseSearch(DEFAULT_BROWSE, true)).toBe("");
    expect(searchHref({ ...DEFAULT_BROWSE, q: "x y" })).toBe("/search?q=x+y");
    expect(categoryHref("shoes")).toBe("/product-category?category=shoes");
  });

  it("always sends sort and paging to the API", () => {
    expect(productsApiSearch({ ...DEFAULT_BROWSE, categories: ["shoes"] }, 2, 24)).toBe(
      "?category=shoes&sort=newest&page=2&size=24",
    );
  });

  // TC-CAT-31 (F14-AC6, F14-AC8)
  it("round-trips price and stock filters through the page URL and the API query", () => {
    const state = readBrowse(new URLSearchParams("category=shoes&sort=price_asc&minPrice=499.99&maxPrice=%202000%20&inStock=true"));
    expect(state).toEqual({ categories: ["shoes"], sort: "price_asc", q: "", minPrice: "499.99", maxPrice: "2000", inStock: true });
    const search = browseSearch(state, false);
    expect(search).toBe("?category=shoes&sort=price_asc&minPrice=499.99&maxPrice=2000&inStock=true");
    expect(readBrowse(new URLSearchParams(search))).toEqual(state);
    expect(productsApiSearch(state, 0, 24)).toBe(
      "?category=shoes&sort=price_asc&minPrice=499.99&maxPrice=2000&inStock=true&page=0&size=24",
    );
    expect(searchHref({ ...state, q: "air" })).toBe(
      "/search?q=air&category=shoes&sort=price_asc&minPrice=499.99&maxPrice=2000&inStock=true",
    );
  });

  it("keeps one-sided ranges and leaves defaults out", () => {
    expect(readBrowse(new URLSearchParams("minPrice=0"))).toMatchObject({ minPrice: "0", maxPrice: null });
    expect(browseSearch({ ...DEFAULT_BROWSE, maxPrice: "9999999999.99" }, true)).toBe("?maxPrice=9999999999.99");
    expect(browseSearch({ ...DEFAULT_BROWSE, inStock: false }, true)).toBe("");
    expect(productsApiSearch(DEFAULT_BROWSE, 0, 24)).toBe("?sort=newest&page=0&size=24");
  });

  it.each([
    ["minPrice=abc", { minPrice: null }],
    ["minPrice=-1", { minPrice: null }],
    ["maxPrice=1.234", { maxPrice: null }],
    ["maxPrice=10000000000", { maxPrice: null }],
    ["maxPrice=1e3", { maxPrice: null }],
    ["minPrice=", { minPrice: null }],
    ["minPrice=2000&maxPrice=1999.99", { minPrice: null, maxPrice: null }],
    ["inStock=yes", { inStock: false }],
    ["inStock=1", { inStock: false }],
  ])("drops the invalid URL value %s", (query, expected) => {
    const state = readBrowse(new URLSearchParams(query));
    expect(state).toMatchObject(expected);
    expect(productsApiSearch(state, 0, 24)).toBe("?sort=newest&page=0&size=24");
  });

  it("compares prices exactly and knows when a price or stock filter is set", () => {
    expect(comparePrices("500", "500.00")).toBe(0);
    expect(comparePrices("499.99", "500")).toBe(-1);
    expect(comparePrices("1000.1", "1000.09")).toBe(1);
    expect(comparePrices("9999999999.99", "9999999999.98")).toBe(1);
    expect(readBrowse(new URLSearchParams("minPrice=500&maxPrice=500.00"))).toMatchObject({ minPrice: "500", maxPrice: "500.00" });
    expect(hasPriceOrStockFilter(DEFAULT_BROWSE)).toBe(false);
    expect(hasPriceOrStockFilter({ ...DEFAULT_BROWSE, categories: ["shoes"], q: "x", sort: "price_asc" })).toBe(false);
    expect(hasPriceOrStockFilter({ ...DEFAULT_BROWSE, maxPrice: "1" })).toBe(true);
    expect(hasPriceOrStockFilter({ ...DEFAULT_BROWSE, inStock: true })).toBe(true);
  });
});
