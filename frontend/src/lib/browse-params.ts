import type { ProductSort } from "./types";

/**
 * The shop and search pages keep their whole state in the URL (`category` repeated, `sort`, `q`),
 * so reloads, links and Back all show the same results (F2-AC3, F2-AC5, F2-AC9). These functions
 * are the only place that reads or writes those parameters.
 */
export type BrowseState = { categories: string[]; sort: ProductSort; q: string };

export const DEFAULT_SORT: ProductSort = "newest";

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
  return { categories, sort: isSort(sort) ? sort : DEFAULT_SORT, q: (params.get("q") ?? "").trim() };
}

/** The query string for a browse page. `q` is written only for /search. */
export function browseSearch(state: BrowseState, withQuery: boolean): string {
  const params = new URLSearchParams();
  if (withQuery && state.q) params.set("q", state.q);
  for (const c of state.categories) params.append("category", c);
  if (state.sort !== DEFAULT_SORT) params.set("sort", state.sort);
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
  params.set("page", String(page));
  params.set("size", String(size));
  return `?${params}`;
}
