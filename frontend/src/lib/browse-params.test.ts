import { describe, expect, it } from "vitest";
import { browseSearch, categoryHref, productsApiSearch, readBrowse, searchHref } from "./browse-params";

describe("browse params", () => {
  it("reads repeated and comma-separated categories, sort and q", () => {
    const state = readBrowse(new URLSearchParams("category=shoes&category=watches,shoes&sort=price_desc&q=%20air%20"));
    expect(state).toEqual({ categories: ["shoes", "watches"], sort: "price_desc", q: "air" });
  });

  it("falls back to newest for an unknown sort and drops empty categories", () => {
    expect(readBrowse(new URLSearchParams("sort=cheapest&category="))).toEqual({ categories: [], sort: "newest", q: "" });
  });

  it("writes only what differs from the defaults, q only for search", () => {
    const state = { categories: ["shoes", "watches"], sort: "price_asc" as const, q: "a&b" };
    expect(browseSearch(state, true)).toBe("?q=a%26b&category=shoes&category=watches&sort=price_asc");
    expect(browseSearch(state, false)).toBe("?category=shoes&category=watches&sort=price_asc");
    expect(browseSearch({ categories: [], sort: "newest", q: "" }, true)).toBe("");
    expect(searchHref({ categories: [], sort: "newest", q: "x y" })).toBe("/search?q=x+y");
    expect(categoryHref("shoes")).toBe("/product-category?category=shoes");
  });

  it("always sends sort and paging to the API", () => {
    expect(productsApiSearch({ categories: ["shoes"], sort: "newest", q: "" }, 2, 24)).toBe(
      "?category=shoes&sort=newest&page=2&size=24",
    );
  });
});
