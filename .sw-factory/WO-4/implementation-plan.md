<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-4

**Work Order:** WO-4 — feat: phase 3 - catalogue and storefront

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #4 and PR #14. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #4 as written

**PRD reference:** F2, F3 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-01…P-11 (except P-06), P-29…P-56, P-96, P-103 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-3-catalogue-and-storefront-issue-4-f2-f3)  
**Blocked by:** #2, Q7, Q8, Q9, Q10, Q11

#### Goal
The shop looks and behaves like v1 for browsing (home, category browser, search, product page), on phones too, with a demo catalogue.

#### Acceptance criteria
- [ ] **F2-AC1** `GET /api/categories` returns the 13 categories in display order, each with `slug`, `label`, `productCount` and `imageUrl` (the first image of the newest active product, or `null`). One SQL query, not N+1
- [ ] **F2-AC2** The 13 categories (airpodes, camera, earphones, mobiles, mouse, printers, processor, refrigerator, speakers, trimmers, televisions, watches, shoes) are seeded by migration. A product's category must be one of them (`400` otherwise)
- [ ] **F2-AC3** `/product-category?category=a&category=b` shows products of any selected category. Ticking a box updates the URL, and reloading keeps the selection
- [ ] **F2-AC4** At 360–1023 px the filters open in a drawer and the results still render. At ≥ 1024 px they show in a sidebar
- [ ] **F2-AC5** Sort options are price low→high, price high→low and newest (the default). Sorting happens on the server and stays in the URL (`sort=`) when filters change
- [ ] **F2-AC6** The page shows "N results", where N is the total across all pages
- [ ] **F2-AC7** Lists are paginated: 24 per page by default, 100 at most, with a "Load more" button. `page`/`size` out of range → `400`
- [ ] **F2-AC8** `GET /api/products?q=` matches name OR category (slug or label), case-insensitive substring. `%`, `_` and `\` in `q` are matched literally. An empty `q` returns every active product
- [ ] **F2-AC9** Typing in the header search box updates `/search?q=<url-encoded>` 300 ms after the last keystroke. Clearing it goes to `/search`. Filters and sort on the page are kept
- [ ] **F2-AC10** Empty results show "No products found" with a link back to the shop. A failed request shows an error with a Retry button
- [ ] **F2-AC11** A product card shows the first image, brand, name, selling price, MRP struck through (when higher than the selling price), and **Add to Cart**, or **Not Available** when stock is 0
- [ ] **F2-AC12** `/product/[id]` shows a gallery (thumbnails; hover or click switches; 150 % hover zoom on pointer devices; tap opens a lightbox on touch devices), brand, name, category, MRP and selling price
- [ ] **F2-AC13** The product's own description is shown as plain text with line breaks kept (no HTML rendering)
- [ ] **F2-AC14** With stock 0 the product page shows **Not Available**, and Add to Cart / Buy are disabled
- [ ] **F2-AC15** A static "Delivery options" block is shown (text from [UI_DESIGN.md §5](UI_DESIGN.md#5-page-patterns))
- [ ] **F2-AC16** "Recommended products" lists up to 10 active products of the same category, without the current one. Each link opens `/product/<id>`
- [ ] **F2-AC17** In the `dev` profile (or with `SHOPFLICK_SEED_DEMO=true`), a demo catalogue with images is seeded once. A second start adds nothing
- [ ] **F2-AC18** Archived products do not appear in lists, search, categories or recommendations. Their product page returns 404 to non-admins
- [ ] **F2-AC19** An unknown or malformed product id → `404` from the API and the 404 page in the UI
- [ ] **F3-AC1** A black fixed header with the hexagon "S" logo and "SHOPFLICK" wordmark in `#E6990B`, nav HOME / ORDERS / CART / SHOES, search box, cart badge, Login or Logout. Fonts are loaded with `next/font`
- [ ] **F3-AC2** SHOES opens `/product-category?category=shoes`
- [ ] **F3-AC3** ADMIN shows only for admins and opens `/admin-panel`
- [ ] **F3-AC4** Below 768 px the nav is a menu button that opens a keyboard-accessible drawer
- [ ] **F3-AC5** The footer keeps v1's brand text and columns. Every link goes to a real page or is removed. Icons render
- [ ] **F3-AC6** Toasts appear top-centre for success and error feedback, and are announced to screen readers
- [ ] **F3-AC7** Unknown URLs show a branded 404 page with a link home
- [ ] **F3-AC8** The home banner rotates v1's 5 banner images every 12 s, has previous/next buttons, pauses on hover/focus, and does not auto-rotate under `prefers-reduced-motion`
- [ ] **F3-AC9** The "Shop by category" strip shows each category with ≥ 1 active product, scrolls horizontally with buttons, and links to `/product-category?category=<slug>`
- [ ] **F3-AC10** The promo blocks and "Happy Customers" section render with the copy decided in [OPEN_QUESTIONS Q8](OPEN_QUESTIONS.md) (default: v1 copy)
- [ ] **F3-AC11** "Top Shoes" shows the first 6 active shoes as cards with Add to Cart
- [ ] **F3-AC12** "What's Trending" shows a horizontal scroller of shoes
- [ ] **F3-AC13** Sections animate in on scroll, and do not animate under `prefers-reduced-motion`
- [ ] **F3-AC14** Every amount is formatted with `formatINR` (`en-IN`, INR, 2 decimals, e.g. `₹1,299.00`)
- [ ] **F3-AC15** Every v1 URL works ([UI_DESIGN.md §2](UI_DESIGN.md#2-route-map))

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T3.01 | DB | `V2`–`V4` categories, images, products |
| T3.02 | BE | Catalogue entities, search service |
| T3.03 | BE | Catalogue controller C1–C4 |
| T3.04 | BE | Image storage + `GET /api/images/{id}` |
| T3.05 | BE | Demo catalogue seeder + seed picker |
| T3.06 | FE | Header, footer, search box, fonts, formatters |
| T3.07 | FE | Home page sections |
| T3.08 | FE | Product card, product browser, shop/search pages |
| T3.09 | FE | Product page |
| T3.10 | FE | v1 route compatibility, 404 |
| T3.11 | QA | TC-CAT, TC-UI, E2E browse, axe, e2e CI job |

**Risks:** stale filters when typing a search (URL is the single source of truth; test). Search returning to the results after a product is opened (navigation uses `push`, the search box does not re-navigate on mount; test). Regex/LIKE injection (escape; test `%`, `_`, `\`, `(`). Large images (`next/image` `sizes`; seed images ≤ 300 KB each).

**Exit:** F2-AC1…19 and F3-AC1…15 pass (F3-AC1 cart badge and F2-AC11 Add to Cart complete in Phase 4). The e2e job is green.

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #4

### Comment by saras1122 on 2026-12-09

##### Plan (station 3): Phase 3, catalogue and storefront

Sharpened from [IMPLEMENTATION_PLAN Phase 3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-3-catalogue-and-storefront-issue-4-f2-f3). Branch: `feat/4-catalog` from `main` (`bb2e2f5`, after #13). Open questions use the approved defaults: **Q7** commit a curated subset of v1's photos, loaded in dev / with `SHOPFLICK_SEED_DEMO=true`; **Q8** v1 copy; **Q9** Josefin Sans + system body font; **Q10** no star rating; **Q11** static delivery text.

###### Database (T3.01)
- `V2__categories.sql` (13 rows, v1 order, `mouse` lower-cased), `V3__images.sql`, `V4__products.sql` (`products`, `product_images`): exactly as in [DATABASE_DESIGN §2](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/DATABASE_DESIGN.md#2-migrations).

###### Backend
**`catalog` (T3.02, T3.03)**
- Entities `Category` (read-only), `Product` (images as an ordered `@ElementCollection` of image ids, `@OrderColumn position`); repositories; DTO records `CategoryDto`, `CategoryRef`, `ProductSummaryDto`, `ProductDetailDto` (API_SPEC §1.3). Entities are mapped to DTOs in the service.
- Pure classes without Spring: `LikeEscaper` (escapes `\`, `%`, `_`), `ProductSort` (`newest` | `price_asc` | `price_desc`, ties broken by `id DESC`).
- `ProductQuery` (validated: `q` ≤ 100, `page` ≥ 0, `size` 1–100, default 24, known sort). An unknown category slug → 400 `VALIDATION_FAILED` on `category`.
- `CatalogService`
  - `categories()`: one native aggregate query (count of active products plus the newest active product's first image, ordered by `sort_order`).
  - `search(ProductQuery)`: a JPA Specification (archived = false; category IN; `LOWER(name|slug|label) LIKE … ESCAPE '\'`), paged. The first images for the page come from one extra batch query, so there is no N+1.
  - `product(id, viewer)`: an archived product is a 404 unless the viewer is ADMIN.
  - `recommendations(id, limit, viewer)`: same category, not itself, active, newest first, `limit` 1–20 (default 10).
- `CatalogController` C1–C4. A malformed id (`abc`) → 404 `NOT_FOUND`. `SecurityConfig` permits `GET /api/categories`, `/api/products/**`, `/api/images/**`.

**`media` (T3.04)**
- `Image` entity + repository.
- `ImageStorage` port + `FileSystemImageStorage`: root `shopflick.images.dir` (`SHOPFLICK_IMAGE_DIR`, default `./data/images`); keys are server-generated (`<2-char prefix>/<uuid>.<ext>`); the resolved path must stay under the root.
- `ImageService.store(bytes, uploader)`: detects JPEG/PNG/WebP from the magic bytes, not from the name; ≤ 5 MB. Reused by I1 in Phase 6.
- `ImageController` C5: `Cache-Control: public, max-age=31536000, immutable`, `ETag "<id>"`, `If-None-Match` → 304; an unknown or malformed id, or a missing file → 404.

**Seeder (T3.05)**
- `AppProperties` gains `images.dir` and `seed.demo` (`SHOPFLICK_SEED_DEMO`; `true` in `application-dev.yml`, `false` by default).
- `CatalogSeeder` (`ApplicationRunner`, only when `seed.demo`): if any product exists, it does nothing; otherwise it loads `classpath:seed/catalog.json` and `seed/images/*` through `ImageService` and saves the products in one transaction.
- `tools/pick-seed.mjs` (Node 22, no dependencies): `node tools/pick-seed.mjs <v1>/frontend/src/assest/products` selects about 5 products per category, at most 4 images each, only files ≤ 300 KB, about 8 MB in total. Brand is the first word of the name. Prices and stock are deterministic, made up from a hash of the name, and the description says "Demo listing". Shoe files carry no product names, so the script holds a small name map for them. Its output is committed.

###### Frontend
- **Dependency:** `lucide-react` (icons named in UI_DESIGN §3/§4). `sonner` is already installed.
- **`lib`:**
  - `format.ts` (`formatINR` via `Intl` `en-IN`/INR/2 dp; `formatDate`);
  - `browse-params.ts` (pure parse/serialise of `category[]`, `sort`, `q`; the URL is the single source of truth);
  - `use-in-view.ts` + `use-reduced-motion.ts`;
  - catalogue calls in `api.ts`; hooks plus `queryKeys.categories/products/product/recommendations` in `queries.ts`.
- **Layout (T3.06):**
  - `SiteHeader`: fixed, black, 64 px, hexagon "S" logo and SHOPFLICK in `#E6990B`. Nav: HOME, ORDERS → `/history`, CART → `/cart`, SHOES → `/product-category?category=shoes`; ADMIN only for admins.
  - `SearchBox`: debounced 300 ms, `router.push`, never navigates on mount; empty → `/search`; keeps `category` and `sort`.
  - `MobileNav`: a drawer below 768 px that traps focus and closes on Esc or route change.
  - `SiteFooter`: v1 brand text and columns, only real links, lucide icons.
  - `Toaster` top-centre. Josefin Sans via `next/font/google`. Tokens in `globals.css` `@theme` (UI_DESIGN §1).
- **Home (T3.07):**
  - `BannerCarousel`: v1's 5 banners copied to `public/banners`; 12 s; prev/next/dots; pauses on hover or focus; no auto-advance under reduced motion; `aria-roledescription="carousel"`.
  - `CategoryStrip` (hides empty categories, scroll buttons), `PromoBlock` ×2, "Top Shoes" (6), "What's Trending" `ProductScroller`, `Testimonials`.
  - Copy in `content/marketing.ts`. Sections fade in with `useInView`, which is off under reduced motion.
- **Browse (T3.08):**
  - `ProductCard` (`grid` / `scroller`): image, brand, name, `formatINR` price, MRP struck through only when higher, **Not Available** at stock 0.
  - **Add to Cart** is rendered but disabled with the title "Available soon" (wired in Phase 4).
  - `ProductBrowser`: filters in a sidebar at ≥ lg and a drawer below it; sort select; "N results"; 2/3/4/5-column grid; **Load more** (`useInfiniteQuery`); all states through `QueryState`.
  - Pages `/product-category` and `/search` are client views inside `<Suspense>` (Cache Components).
- **Product (T3.09):**
  - `/product/[id]`: `ProductGallery` with thumbnails; `ImageZoom` 150 % only for `(hover: hover) and (pointer: fine)`; `Lightbox` on touch (Esc closes, focus returns).
  - Info: brand pill, name, category, price and MRP. **Not Available** with Add to Cart / Buy disabled at stock 0 (Buy also stays disabled with "Available soon" until Phase 4/5).
  - `DeliveryOptions` (static text). Description as plain text (`whitespace-pre-line`; never HTML). Recommendations scroller linking `/product/<id>`. A 404 from the API renders the shared `NotFoundView`.
- **Routes (T3.10):** a branded `not-found`.
  - Public v1 paths render.
  - Guarded v1 paths (`/cart`, `/booking`, `/history/*`, `/admin-panel/*`) already send guests to `/login?next=`. Their signed-in pages and redirects (`/history` → `/history/shipped`, `/admin-panel` → `/admin-panel/all-users`) ship with the phases that build them (4–7). `/forgot-password` ships in Phase 8. TC-UI-14 covers today's paths, and each later phase extends it.
- **Images:** `next/image` with `sizes`. Whether `/api/images/*` goes through the Next optimizer (it has to reach the backend through the rewrite in the standalone server) or uses `unoptimized`, given the server already sends immutable caching, is decided from the Next 16 image docs. The choice is recorded in the PR.

###### Tests (T3.11)
- **Backend:**
  - TC-CAT-01…17 (TC-CAT-02 counts SQL statements with Hibernate statistics, which the test profile turns on);
  - TC-CAT-18 `LikeEscaper`;
  - security tests: every C endpoint is public; `/api/admin/**` is untouched;
  - `FileSystemImageStorage` path-escape test.
- **Frontend:** TC-CAT-19…23 and TC-UI-01…13 (Vitest + RTL + MSW, fake timers for the carousel and debounce).
- **E2E:**
  - `e2e/browse.spec.ts` (TC-CAT-24, TC-UI-06, TC-UI-14) at **360 and 1280 px** (two Playwright projects);
  - axe on home, shop and product (zero serious or critical issues).
- **CI:** a separate `e2e` job (stack up + the full Playwright suite). `docker` keeps the build, smoke test and volume check. **`e2e` is added to the required checks on `main`.**

###### Docs
TASK_TRACKER (Phase 2 ✅, Phase 3 rows), the TEST_CASES Impl column, DEVELOPER_GUIDE (`tools/pick-seed.mjs`), and screenshots at 360 and 1280 px in the PR.

###### Risks
1. Stale filters while typing a search: the URL is the only state; tested.
2. Back from a product returns to the results with `q`: `push` navigation; the search box does not navigate on mount; tested in e2e.
3. LIKE injection: escaping; tested with `%`, `_`, `\` and `(`.
4. Image weight: seed files ≤ 300 KB, `sizes` on every image.
5. Cache Components: every `useSearchParams` view sits inside `<Suspense>`; the e2e uses visible-only locators (the previous route stays mounted but hidden).
6. Repo size: the seed is about 8 MB of committed photos (Q7 accepted).

###### Out of scope
- Cart behaviour and the cart badge count (Phase 4).
- Buy / checkout (Phase 5).
- Admin product CRUD and image upload I1 (Phase 6).
- The orphan image cleanup job (T6.07).
- Star ratings (Q10).

### Comment by saras1122 on 2026-12-09

**Plan update (before the frontend build)**

1. **Home section order** follows v1's `Home.js` exactly: banner → Shop by category → promo 1 → promo 2 → Top Shoes → What's Trending → Happy Customers. UI_DESIGN §5 listed the promos apart while also saying "order as in v1". The doc is corrected in this PR.
2. **Home images** (v1's 5 banners, 2 promo images, 2 testimonial images) go in `frontend/src/assets/home/` as static imports, not `public/banners`. That way `next/image` gets their sizes and optimises them at build time.
3. **Product images** (`/api/images/*`) use `next/image` with `unoptimized`. The backend already serves them with `Cache-Control: immutable`, and the seed files are ≤ 300 KB. Running them through the optimizer would add a second cache, which would fetch through the `/api` rewrite.
4. **Footer:** all of v1's footer links pointed to `/`, and its social icons went nowhere. Per F3-AC5, the dead columns are replaced by real links (Shop: Home, All products, Shoes; Account: Cart, Orders, Sign in). The brand text "ShopFlick · Choose your favourite Item" stays.
5. **Delivery options:** v1's text is kept (Express Delivery available · FREE DELIVERY · 15 DAYS FREE RETURN & EXCHANGE*). The line "Select to see availability to your location" is dropped because nothing stood behind it.
