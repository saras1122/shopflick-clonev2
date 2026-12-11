# Build: 063-price-stock-filters

Issue #63 · PRD F14 · branch `factory/063-price-stock-filters` (base `chore/57-factory-loop`) · first build, round 1

## What was built

- **C2 `GET /api/products`** takes three new optional query params: `minPrice`, `maxPrice` (`BigDecimal`, `@DecimalMin("0")`, `@Digits(integer = 10, fraction = 2)`) and `inStock`. `ProductQuery` gains `BigDecimal minPrice, BigDecimal maxPrice, boolean inStock` and a pure `hasValidPriceRange()` check that compares values, not scales. `CatalogService.search` throws `ApiException.invalid("maxPrice", "must be at least minPrice")` when min > max. `matching(...)` adds `sellingPrice >= min`, `sellingPrice <= max` and `stock > 0` predicates through JPA Criteria, so the values are bound parameters compared as `BigDecimal`. The filters are AND-ed with category (OR within) and `q`, and sort, paging and `totalItems` apply to the filtered set. The endpoint stays public, and the security config is unchanged. No migration was needed: `ix_products_price` already exists.
- **Frontend `lib/browse-params.ts`:** `BrowseState` gains `minPrice`, `maxPrice` (decimal strings) and `inStock`. New exports: `DEFAULT_BROWSE`, `PRICE_PATTERN` (`^\d{1,10}(\.\d{1,2})?$`, the server's rule), `isPrice`, `comparePrices` (exact, in paise through `BigInt`) and `hasPriceOrStockFilter`. `readBrowse` drops invalid values. `browseSearch` and `productsApiSearch` write the filters, and leave out the defaults.
- **`lib/schemas.ts`:** `priceFilterSchema` (Zod). Each field must be empty or match `PRICE_PATTERN`, and max must be ≥ min (the error goes on `max`).
- **`components/catalog/PriceFilter.tsx` (new):** a React Hook Form + Zod form inside a **Price** fieldset. It has "Min (₹)" / "Max (₹)" `inputMode="decimal"` inputs side by side (`min-h-11`, so each is at least 44 px tall), inline errors linked with `aria-describedby` / `aria-invalid`, and a full-width **Apply** submit (Enter works too). The inputs follow the URL through RHF `values`.
- **`components/catalog/BrowseFilters.tsx`:** renders `PriceFilter` under Category, then an **Availability** fieldset with the **In stock only** checkbox. When any price or stock filter is set, it also shows the `formatINR` range ("₹500.00 – ₹2,000.00", "₹500.00 and above", "Up to ₹1,500.50") and a **Clear filters** button, which moves focus to the Min input because the button itself disappears. The DOM and tab order is Sort, Category, Min, Max, Apply, In stock, Clear.
- **`components/catalog/ProductBrowser.tsx`:** adds `onPrice`, `onToggleInStock` and `onClearFilters` through the existing optimistic `update()`. When price or stock filters are active, the empty state offers **Clear filters**, and "Back to the shop" becomes a secondary link.
- **`SearchBox`** falls back to `DEFAULT_BROWSE` and keeps the new params, because it uses `readBrowse` + `searchHref`. **`ShoeSections`** uses `{ ...DEFAULT_BROWSE, categories: ["shoes"] }`.
- **Docs:** PRD §F14 (new, with a note that F13 is reserved for the wishlist), API_SPEC §3 C2 row and search-semantics note, UI_DESIGN §5 "Shop / search" row, TEST_CASES TC-CAT-25…33 with **Impl** filled (summary counts updated: Catalogue 33, total 247), and TASK_TRACKER change log and "Last updated". DATABASE_DESIGN was not changed (no schema change).

## Files changed

Backend
- `backend/src/main/java/com/shopflick/catalog/CatalogController.java`
- `backend/src/main/java/com/shopflick/catalog/CatalogService.java`
- `backend/src/main/java/com/shopflick/catalog/ProductQuery.java`
- `backend/src/test/java/com/shopflick/catalog/CatalogIntegrationTest.java`
- `backend/src/test/java/com/shopflick/catalog/CatalogRulesTest.java`

Frontend
- `frontend/src/lib/browse-params.ts`, `frontend/src/lib/browse-params.test.ts`
- `frontend/src/lib/schemas.ts`, `frontend/src/lib/schemas.test.ts`
- `frontend/src/components/catalog/PriceFilter.tsx` (new)
- `frontend/src/components/catalog/BrowseFilters.tsx`
- `frontend/src/components/catalog/ProductBrowser.tsx`, `frontend/src/components/catalog/ProductBrowser.test.tsx`
- `frontend/src/components/layout/SearchBox.tsx`, `frontend/src/components/layout/SearchBox.test.tsx`
- `frontend/src/components/home/ShoeSections.tsx`

Docs
- `docs/PRD.md`, `docs/API_SPEC.md`, `docs/UI_DESIGN.md`, `docs/TEST_CASES.md`, `docs/TASK_TRACKER.md`

## Commits

| Commit | Message |
|---|---|
| `04e729d` | feat(catalog): price range and in-stock filters on GET /api/products (#63) |
| `d311623` | feat(catalog): price range and in-stock filters on the shop and search pages (#63) |
| `e1f8070` | docs: PRD F14, API_SPEC C2, UI_DESIGN, TEST_CASES and tracker for price and stock filters (#63) |
| `8573f78` | refactor(catalog): drop the test-only ProductQuery constructor (#63) |

## Acceptance criteria → tests

| AC | Proven by |
|---|---|
| F14-AC1 inclusive bounds, either optional, 0…9999999999.99 | TC-CAT-25 `CatalogIntegrationTest.priceBoundsAreInclusiveAndEitherCanBeLeftOut` (499.99 vs 500.00, `500` = `500.00`, `1250.5` = `1250.50`, the full range, empty values); TC-CAT-29 `filtersStayPublicAndArchivedProductsStayHidden` |
| F14-AC2 `inStock` | TC-CAT-26 `inStockOnlyHidesSoldOutProducts` (`true` excludes stock 0; `false` and absent include it) |
| F14-AC3 AND with category/q; sort, paging, totalItems on the filtered set | TC-CAT-27 `priceAndStockAreCombinedWithCategoryTextAndSort` (`size=1` → `totalItems` 2, `totalPages` 2; `price_asc` and `price_desc`) |
| F14-AC4 400 with the field name | TC-CAT-28 `badPriceOrStockFiltersAre400WithTheField` (12 cases: `-1`, `-0.01`, `abc`, `NaN`, `1.234`, `10000000000` on both bounds; `inStock` = `yes`, `1`, `TRUE`; `abc` goes through the type-mismatch handler and returns problem JSON with `errors[0].field`) and `minAboveMaxIs400OnMaxPrice`; TC-CAT-30 `CatalogRulesTest.priceRangeIsCheckedByValueAndEitherBoundIsOptional` |
| F14-AC5 Price fieldset, Apply/Enter, In stock applies at once, inline errors | TC-CAT-32 `ProductBrowser.test.tsx`: "applies the price range with the button or Enter…", "shows an inline error for min > max or a bad number and applies nothing" (checks `aria-invalid` and the accessible description, no `router.push`, no extra request), "toggles In stock only at once"; TC-CAT-31 `schemas.test.ts` `priceFilterSchema` |
| F14-AC6 URL state, kept by category/sort/header search, defaults left out | TC-CAT-31 `browse-params.test.ts` (round trip, one-sided, defaults left out); TC-CAT-32 (Apply keeps `category` and `sort`; the In stock toggle keeps `category`); TC-CAT-33 `SearchBox.test.tsx` "keeps the price and stock filters" |
| F14-AC7 `formatINR` range, Clear filters, empty state | TC-CAT-32: "sends the URL's filters to the API and shows them in the panel" ("₹500.00 – ₹2,000.00"), "clears price and stock but keeps category, sort and q" ("₹500.00 and above"), "shows the range with formatINR when only a max is set" ("Up to ₹1,500.50"), "offers Clear filters in the empty state"; the existing empty-state test now also asserts there is no Clear filters button when no filter is set |
| F14-AC8 bad URL values dropped | TC-CAT-31 `it.each` "drops the invalid URL value …" (9 cases, each also checks that the API query has no filter); TC-CAT-32 "never sends invalid URL values to the API" |
| F14-AC9 old behaviour unchanged without the params | Every existing `CatalogIntegrationTest` C2 test (TC-CAT-03…12) and every existing `ProductBrowser` / `SearchBox` / `browse-params` / `Home` test passes unchanged in behaviour. The `browse-params` test literals only gained the new default fields. `productsApiSearch(DEFAULT_BROWSE…)` is still `?sort=newest&page=0&size=24` |

## Commands run

| Command | Result |
|---|---|
| `cd backend && ./mvnw -q -o test -Dtest='CatalogIntegrationTest,CatalogRulesTest' -Djacoco.skip=true` (after the backend change, and again after the refactor) | PASS: 50 + 5 tests, 0 failures |
| `cd /E/shopflick-rebuildv2/frontend && npx vitest run src/lib/browse-params.test.ts src/components/catalog/ProductBrowser.test.tsx src/components/layout/SearchBox.test.tsx` | PASS: 3 files, 39 tests |
| `npx vitest run src/lib/schemas.test.ts src/components/home/Home.test.tsx` | PASS: 2 files, 23 tests |
| `npm run lint` | PASS |
| `npx tsc --noEmit` | 2 errors, both in the stale generated `.next/dev/types/validator.ts` (it points at `src/app/wishlist/page.js` from another branch's dev server), and none in the sources. The same check with a temporary tsconfig that includes `src/**` and `e2e/**` and leaves out `.next` passed with exit 0; I deleted that temporary file. CI builds from a clean checkout, so it has no stale `.next`. |
| `node tools/check-parity.mjs` | PASS (the new rows cite only F14, and no matrix row changed) |

I did not run `npm install`, e2e, `npm run build` or the full `./mvnw verify`, because CI is the full gate. No servers were started. No `frontend/AGENTS.md` was created.

## Deviations from the spec (with reasons)

1. **`inStock` is bound as a `String` with `@Pattern("(true|false)?")`, not as a `boolean`.** Spring's `StringToBooleanConverter` also accepts `yes`, `on`, `1` and so on, so a `boolean` parameter would turn `inStock=yes` into `true`, but F14-AC4 requires a `400`. The API contract (the values `true`/`false`, default `false`) is unchanged, and the controller passes `"true".equals(inStock)` to `ProductQuery`. An empty `inStock=` counts as absent.
2. **`PriceFilter` is in its own file** (`components/catalog/PriceFilter.tsx`) instead of inside `BrowseFilters.tsx`. Its behaviour is as the spec describes, and keeping the form in its own file makes `BrowseFilters` easier to read.
3. **`readBrowse` drops both bounds when min > max**, because neither bound can be trusted on its own. Each invalid single value is dropped by itself.
4. The panel adds an **Availability** legend around the In stock checkbox, so it sits in a named group like Sort, Category and Price.

## Known gaps

- No Playwright or axe run for the new controls at 360 / 1280 px. The layout classes follow the spec (two columns, `min-h-11`, full-width Apply, inside the existing drawer and 15 rem sidebar), but no e2e case was named in the spec, and TC-CAT-24 is unchanged.
- The tab order is guaranteed only by DOM order. No test tabs through the panel.
- The active range and Clear filters appear only in the filter panel (sidebar, or drawer below 1024 px), as the spec describes. On mobile the shopper has to open the drawer to see the active range. The empty state still offers Clear filters.
- `inStock` is a snapshot (as the spec's risk note says). Checkout still enforces stock (F5-AC7).
