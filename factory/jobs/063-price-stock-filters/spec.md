# 063-price-stock-filters: Price and stock filters
Issue: #63   PRD section: F14 (new; F13 is taken by 059-wishlist)

## Problem
On `/product-category` and `/search`, shoppers can narrow results only by category, text and sort. They cannot hide products outside their budget or products they cannot buy. This job adds a min/max price range and an "In stock only" switch. The server applies them to the existing paginated C2 query, and the page keeps them in the URL next to `category`, `sort` and `q`.

## Acceptance criteria
| ID | Criterion |
|---|---|
| F14-AC1 | `GET /api/products?minPrice=&maxPrice=` returns only active products whose `selling_price` is within the bounds, inclusive. Either bound can be left out. Bounds are rupees, `0 ≤ x ≤ 9999999999.99`, at most 2 decimals |
| F14-AC2 | `inStock=true` returns only products with `stock > 0`. `false` or a missing value applies no stock filter |
| F14-AC3 | The new filters are AND-ed with `category` (OR within) and `q`. `sort`, `page`/`size` and `totalItems` ("N results", F2-AC6) apply to the filtered set |
| F14-AC4 | A negative or non-numeric bound, more than 2 decimals, a value over the max, `minPrice > maxPrice` or a non-boolean `inStock` returns `400` VALIDATION_FAILED with the field name (`minPrice`, `maxPrice`, `inStock`) |
| F14-AC5 | The filter panel (sidebar ≥ 1024 px, drawer below) has a **Price** fieldset with "Min (₹)" and "Max (₹)" inputs and an **Apply** button (Enter also applies), and an **In stock only** checkbox that applies at once. Min > max or a bad number shows an inline error and is not applied |
| F14-AC6 | Filters are kept in the URL as `minPrice`, `maxPrice` and `inStock=true`. Reload, Back and shared links show the same results. Changing category, sort or the header search (F2-AC9) keeps them. Default values are left out of the URL |
| F14-AC7 | The active price range is shown with `formatINR` (e.g. "₹500.00 – ₹2,000.00"). When any filter is set, a **Clear filters** button resets price and stock and keeps category, sort and `q`. The empty state ("No products found") also offers **Clear filters** |
| F14-AC8 | Bad values typed into the URL (`minPrice=abc`, negative, min > max, `inStock=yes`) are dropped by `readBrowse`, so the page never sends a request that returns `400` |
| F14-AC9 | All v1 URLs and the existing C2 parameters behave exactly as before when the new parameters are absent |

## API
Only **C2 `GET /api/products`** changes. It stays public (already on the permit list, so the deny-by-default config is unchanged, and there is no user data, so there is no 401/404 case). New optional query params:

| Param | Type | Rule |
|---|---|---|
| `minPrice` | `BigDecimal` | `@DecimalMin("0")`, `@Digits(integer = 10, fraction = 2)` |
| `maxPrice` | `BigDecimal` | same; `CatalogService` throws `ApiException.invalid("maxPrice", "must be at least minPrice")` when min > max |
| `inStock` | `boolean` | default `false` |

Response: unchanged `200 PageResponse<ProductSummaryDto>`. Errors: `400` (above, plus the existing ones). The type-mismatch path (`abc`) must give problem JSON with `errors[].field`, not a bare 400. `ProductQuery` gains `BigDecimal minPrice, BigDecimal maxPrice, boolean inStock`. `CatalogService.matching(...)` adds `cb.greaterThanOrEqualTo/lessThanOrEqualTo(root.get("sellingPrice"), …)` and `cb.greaterThan(root.get("stock"), 0)`. Prices are compared as `BigDecimal`, never `double`. Update API_SPEC §3 C2 and its search-semantics note.

## Data
None. `ix_products_price (archived, selling_price)` from V4 already serves the price range. No migration.

## UI
- **Routes:** `/product-category` and `/search` (the same `ProductBrowser`). No new routes.
- **`lib/browse-params.ts`:** `BrowseState` gains `minPrice: string | null`, `maxPrice: string | null`, `inStock: boolean` (decimal strings, so no float rounding). `readBrowse` validates with the same rule as the server (`^\d{1,10}(\.\d{1,2})?$`, min ≤ max) and drops bad values. `browseSearch` and `productsApiSearch` write them. `SearchBox`'s fallback state gets the new defaults. The query key already includes the whole state.
- **`components/catalog/BrowseFilters.tsx`:** a new `PriceFilter` component (React Hook Form + Zod) with two labelled `<input inputMode="decimal">` fields, an error linked by `aria-describedby`, and an Apply submit button. Add an "In stock only" checkbox and the formatted range plus **Clear filters**. `ProductBrowser` adds `onPrice`, `onToggleInStock` and `onClearFilters` through the existing optimistic `update()`.
- **States:** the existing skeleton, error with Retry, and the "N results" live region are reused. The empty state adds **Clear filters** when price/stock filters are active.
- **Keyboard:** Tab order is Sort, Category, Price min, max, Apply, In stock, Clear. Enter submits the price form. Focus rings are visible. The drawer behaves as before.
- **360 px:** filters live in the drawer, with the min and max inputs side by side (each at least 44 px tall) and Apply full width. **1280 px:** they sit in the 15 rem sidebar under Category.

## Tests
- **Backend MockMvc (`CatalogIntegrationTest`):** TC-CAT-25 `minPrice`/`maxPrice` inclusive bounds, one-sided bounds, and a decimal edge such as `499.99` vs `500.00`. TC-CAT-26 `inStock=true` excludes stock 0, and `false` includes it. TC-CAT-27 combined with `category`, `q` and `sort=price_asc`, and `totalItems` counts the filtered set. TC-CAT-28 → `400` with the field name for each of `minPrice=-1`, `abc`, `1.234`, `10000000000`, min > max, and `inStock=yes`. TC-CAT-29 still public: a guest gets `200`, and archived products stay excluded with filters on.
- **Unit:** TC-CAT-30 `ProductQuery` normalisation and the min ≤ max check (`CatalogRulesTest`).
- **Vitest:** TC-CAT-31 `browse-params.test.ts` round-trips the new params, drops invalid URL values, and leaves defaults out. TC-CAT-32 `ProductBrowser.test.tsx` (MSW): Apply writes the URL and the request params; the min > max inline error sends no request; In stock toggles; Clear filters keeps category and sort; the range is shown with `formatINR`; the empty state has Clear filters. TC-CAT-33 `SearchBox.test.tsx` keeps `minPrice`/`inStock`.
- Update TEST_CASES (Impl column), PRD F14, UI_DESIGN §5 ("Shop / search" row) and TASK_TRACKER.

## Risks
- **Security:** read-only public endpoint. Bean Validation bounds the inputs, and JPA Criteria binds them, so there is no SQL injection. Bad input must never produce a `500`.
- **Money:** `BigDecimal` from end to end. The client sends filter bounds, not prices to trust. Display only through `formatINR`.
- **Stock:** `inStock` is a snapshot. Checkout still enforces stock (F5-AC7), so a product can sell out after it is listed.
- **Performance:** there is a price index. The stock predicate has no index, which is fine at 1,000 products (p95 < 200 ms). No N+1 is added.
- **Accessibility:** labelled inputs, errors announced, and the result count stays `aria-live`.
- **Migration:** none.

## Out of scope
A price slider or histogram, a brand filter, MRP/discount filters, facet counts per range, saved filters, and adding price filters to the admin product list (P1).

## Conflicts
None. Filtering is listed as a guest ability (PRD §4), and nothing here touches the PRD §3 non-goals.
