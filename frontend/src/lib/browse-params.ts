import type { ProductSort } from "./types";

/**
 * The shop and search pages keep their whole state in the URL (`category` repeated, `sort`, `q`,
 * `minPrice`, `maxPrice`, `inStock`), so reloads, links and Back all show the same results
 * (F2-AC3, F2-AC5, F2-AC9, F14-AC6). These functions are the only place that reads or writes those
 * parameters. Price bounds stay decimal strings (rupees), so nothing is rounded through a float.
 */
export type BrowseState = {
  categories: string[];
  sort: ProductSort;
  q: string;
  minPrice: string | null;
  maxPrice: string | null;
  inStock: boolean;
};

export const DEFAULT_SORT: ProductSort = "newest";

/** No filters, newest first: the state of a bare `/product-category` or `/search`. */
export const DEFAULT_BROWSE: BrowseState = {
  categories: [],
  sort: DEFAULT_SORT,
  q: "",
  minPrice: null,
  maxPrice: null,
  inStock: false,
};

/** The server's bound for a price filter (C2): 0 to 9,999,999,999.99, at most 2 decimals (F14-AC1). */
export const PRICE_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export function isPrice(value: string): boolean {
  return PRICE_PATTERN.test(value);
}

/** Compares two valid price strings exactly, in paise. */
export function comparePrices(a: string, b: string): number {
  const paise = (value: string) => {
    const [whole = "0", fraction = ""] = value.split(".");
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  };
  const diff = paise(a) - paise(b);
  return diff === 0n ? 0 : diff < 0n ? -1 : 1;
}

/** True when a price or stock filter is set (F14-AC7). Category, sort and `q` do not count. */
export function hasPriceOrStockFilter(state: BrowseState): boolean {
  return state.minPrice !== null || state.maxPrice !== null || state.inStock;
}

export const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

type ParamsLike = { get(name: string): string | null; getAll(name: string): string[] };

function isSort(value: string | null): value is ProductSort {
  return SORT_OPTIONS.some((o) => o.value === value);
}

export function readBrowse(params: ParamsLike): BrowseState {
  const categories = [...new Set(params.getAll("category").flatMap((c) => c.split(",")).map((c) => c.trim()))]
    .filter(Boolean);
  const sort = params.get("sort");
  let minPrice = readPrice(params.get("minPrice"));
  let maxPrice = readPrice(params.get("maxPrice"));
  if (minPrice !== null && maxPrice !== null && comparePrices(minPrice, maxPrice) > 0) {
    minPrice = null;
    maxPrice = null;
  }
  return {
    categories,
    sort: isSort(sort) ? sort : DEFAULT_SORT,
    q: (params.get("q") ?? "").trim(),
    minPrice,
    maxPrice,
    inStock: params.get("inStock") === "true",
  };
}

/** A bound the server would reject (F14-AC4) is dropped, so the page never asks for a 400 (F14-AC8). */
function readPrice(value: string | null): string | null {
  const text = value?.trim() ?? "";
  return isPrice(text) ? text : null;
}

function appendFilters(params: URLSearchParams, state: BrowseState) {
  if (state.minPrice !== null) params.set("minPrice", state.minPrice);
  if (state.maxPrice !== null) params.set("maxPrice", state.maxPrice);
  if (state.inStock) params.set("inStock", "true");
}

/** The query string for a browse page. `q` is written only for /search. */
export function browseSearch(state: BrowseState, withQuery: boolean): string {
  const params = new URLSearchParams();
  if (withQuery && state.q) params.set("q", state.q);
  for (const c of state.categories) params.append("category", c);
  if (state.sort !== DEFAULT_SORT) params.set("sort", state.sort);
  appendFilters(params, state);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function searchHref(state: BrowseState): string {
  return `/search${browseSearch(state, true)}`;
}

export function categoryHref(slug: string): string {
  return `/product-category?category=${encodeURIComponent(slug)}`;
}

/** The API query for one page of results (C2). */
export function productsApiSearch(state: BrowseState, page: number, size: number): string {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  for (const c of state.categories) params.append("category", c);
  params.set("sort", state.sort);
  appendFilters(params, state);
  params.set("page", String(page));
  params.set("size", String(size));
  return `?${params}`;
}
