# ShopFlick v2: Implementation Plan

| Item | Value |
|---|---|
| Status | **Approved by the owner on 2026-12-09** (open questions: defaults accepted) |
| Scope | Rebuild ShopFlick v1 (MERN) on Java 21 / Spring Boot 4.2 / H2 / Next.js 16 / Docker with full feature parity |
| Inputs | [PRD.md](PRD.md) · [FEATURE_PARITY_MATRIX.md](FEATURE_PARITY_MATRIX.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [API_SPEC.md](API_SPEC.md) · [DATABASE_DESIGN.md](DATABASE_DESIGN.md) · [UI_DESIGN.md](UI_DESIGN.md) · [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |
| Tracking | [TASK_TRACKER.md](TASK_TRACKER.md) (task status) · GitHub issues #1–#10 (one per phase) |
| Process | [SOFTWARE_FACTORY.md](SOFTWARE_FACTORY.md): each phase = one issue → plan approved → branch → PR → CI → squash merge |

## 1. Overview

```mermaid
flowchart LR
  P0["Phase 0<br/>Analysis & plan<br/>#1"] --> P1["Phase 1<br/>Foundation<br/>#2"]
  P1 --> P2["Phase 2<br/>Accounts<br/>#3"]
  P1 --> P3["Phase 3<br/>Catalogue & storefront<br/>#4"]
  P2 --> P4["Phase 4<br/>Cart<br/>#5"]
  P3 --> P4
  P4 --> P5["Phase 5<br/>Checkout & orders<br/>#6"]
  P2 --> P6["Phase 6<br/>Admin users & products<br/>#7"]
  P3 --> P6
  P5 --> P7["Phase 7<br/>Admin orders & analytics<br/>#8"]
  P6 --> P7
  P2 --> P8["Phase 8<br/>Password reset<br/>#9"]
  P5 --> P8
  P7 --> P9["Phase 9<br/>Hardening & release<br/>#10"]
  P8 --> P9
```

| Phase | Issue | PRD features | Parity rows | Estimate (dev-days) | Blocked by |
|---|---|---|---|---|---|
| 0. Analysis and plan | #1 | — | all (documented) | done | — |
| 1. Foundation | #2 | F0 | P-97…P-101 | 3 | Approval, Q15, Q17 |
| 2. Accounts and sessions | #3 | F1 | P-06, P-12…P-28 | 3 | Phase 1, Q4 |
| 3. Catalogue and storefront | #4 | F2, F3 | P-01…P-11, P-29…P-56, P-96, P-103 | 5 | Phase 1, Q7–Q11 |
| 4. Cart | #5 | F4 | P-57…P-66 | 2.5 | Phases 2, 3 |
| 5. Checkout and orders | #6 | F5, F6 | P-67…P-87 | 5 | Phase 4, Q1, Q2, Q3, Q5 |
| 6. Admin: users and products | #7 | F7, F8 | P-88…P-92 | 4.5 | Phases 2, 3, Q6, Q12 |
| 7. Admin: orders and analytics | #8 | F9, F10 | P-93…P-95 | 4 | Phases 5, 6 |
| 8. Password reset | #9 | F11 | P-25 | 2 | Phases 2, 5 (MailGateway), Q3 |
| 9. Hardening and release | #10 | NFRs, F12 (optional) | all (verified) | 4 (+3 if F12) | Phases 7, 8, Q13, Q16 |
| **Total** | | | | **33 (+3)** | |

Phases 2 and 3 can run in parallel after Phase 1, and so can Phases 6 and 5. Estimates are for one developer working with an AI agent, including tests and review.

### Task ID and tag conventions

`T<phase>.<nn>`. Tags: **BE** backend, **FE** frontend, **DB** schema/migration, **INF** infrastructure/CI, **QA** testing, **DOC** documentation. Every task lists the acceptance criteria it satisfies and the test cases that prove it ([TEST_CASES.md](TEST_CASES.md)).

### Rules that apply to every phase

1. Copy the phase plan into its issue, sharpen it, answer the six risk questions ([SOFTWARE_FACTORY §3](SOFTWARE_FACTORY.md#3-plan-the-issue-and-implementation-planmd)), and wait for approval.
2. Backend first within a feature (migration → entity → service + unit tests → controller + MockMvc tests), then the frontend against the real API, with MSW only in component tests.
3. A phase is done when its exit criteria hold, CI is green, [TASK_TRACKER.md](TASK_TRACKER.md) is updated, and `v2.0.0-alpha/beta/rc` is tagged where the [PRD release plan](PRD.md#8-release-plan) says so.

---

## Phase 0: Analysis and plan (issue #1)

**Goal:** understand v1 completely and plan v2, with no implementation code.

| Task | Tag | Description | Output | Status |
|---|---|---|---|---|
| T0.01 | DOC | Re-verify the existing-system docs against v1 source; record additions | [existing-system/README.md](existing-system/README.md) | done |
| T0.02 | DOC | Parity matrix: every v1 behaviour → v2 decision | [FEATURE_PARITY_MATRIX.md](FEATURE_PARITY_MATRIX.md) | done |
| T0.03 | DOC | PRD with acceptance criteria; governing principles; software factory | PRD, GOVERNING_PRINCIPLES, SOFTWARE_FACTORY | done |
| T0.04 | DOC | Stack analysis, architecture, API, database, UI, ADRs | STACK_MIGRATION, ARCHITECTURE, API_SPEC, DATABASE_DESIGN, UI_DESIGN, adr/ | done |
| T0.05 | DOC | Plan, tracker, test strategy and cases, developer guide, open questions | this file and siblings | done |
| T0.06 | INF | GitHub repo, labels, milestones, issue/PR templates, `main` protection | `saras1122/shopflick-clonev2` | done |
| T0.07 | INF | One issue per phase (#2–#10) with goal, acceptance criteria and plan | GitHub issues | done |
| T0.08 | — | **Owner approves this plan and answers Q1–Q17** | Approved 2026-12-09, defaults accepted | done |

**Exit:** PR for #1 merged after approval. Open questions answered or defaults accepted.

---

## Phase 1: Foundation (issue #2, F0)

**Goal:** both apps build, run in Docker, and are guarded by CI. Errors, security and architecture rules are in place before any feature.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T1.01 | BE | Spring Boot 4.2 project: `pom.xml` (webmvc, data-jpa, flyway, security, validation, actuator, h2console, h2, springdoc 3.2.1; test starters; JaCoCo 0.8.16; ArchUnit 1.5.1; the oauth2 resource-server starter is added in T2.03, where it is first used), Maven wrapper, `ShopflickApplication`, profiles `dev`/`test`/`prod`, `AppProperties` (`@ConfigurationProperties` + `@Validated`; fails start-up on a missing or short JWT secret outside dev/test) | — | F0-AC1 |
| T1.02 | BE | `common`: `ApiException`, `ErrorCode`, `GlobalExceptionHandler` (RFC 9457 with `code` + `requestId` + `errors[]`), `PageResponse`, 404 problem for unknown `/api/**`, constraint-name → error-code mapping | T1.01 | F0-AC4 |
| T1.03 | BE | `RequestIdFilter` (MDC, response header), Logback config (text in dev, JSON in prod), no bodies logged | T1.01 | F0-AC9 |
| T1.04 | BE | `SecurityConfig` skeleton: stateless, deny-by-default, problem-JSON 401/403 entry points, `CookieCsrfTokenRepository`, `GET /api/auth/csrf`, security headers | T1.02 | F0-AC7 |
| T1.05 | BE | Actuator `health` (with DB) and `info` public; springdoc and H2 console in `dev` only; `Clock` bean (UTC) | T1.01 | F0-AC3, F0-AC6 |
| T1.06 | DB | H2 + Flyway configuration per profile (`dev` file `./data`, `test` mem, `prod` `/data/db`), `ddl-auto=validate`, empty migration folder | T1.01 | F0-AC1 |
| T1.07 | QA | `support/IntegrationTest` base (MockMvcTester, table cleanup, user/cookie helpers), `ArchitectureTest` (ArchUnit rules from ARCHITECTURE §3.1), JaCoCo gate (80 % lines; 90 % for `*Service`) | T1.02 | F0-AC8 |
| T1.08 | FE | Next.js 16.5 app: TypeScript strict, Tailwind 4 with design tokens, ESLint, `output: 'standalone'`, `rewrites` `/api/:path*` → `${BACKEND_URL}/api/:path*`, Vitest + RTL + MSW + coverage thresholds, Playwright config, `npm run check` | — | F0-AC1 |
| T1.09 | FE | `lib/api.ts` (CSRF header, problem parsing → `ApiError`), `app/providers.tsx` (QueryClient with sane retry: no retry on 4xx), `Toaster`, root layout shell, `not-found.tsx`, `QueryState` component | T1.08 | F0-AC4, F3-AC7 |
| T1.10 | INF | `backend/Dockerfile`, `frontend/Dockerfile` (multi-stage, non-root), `docker-compose.yml` (volume, healthcheck, depends_on healthy), `.env.example`, `.dockerignore`s | T1.05, T1.08 | F0-AC5 |
| T1.11 | INF | `.github/workflows/ci.yml` (backend, frontend, docker jobs; caching; artefacts for coverage); then make the three jobs required checks on `main` | T1.07, T1.08, T1.10 | F0-AC2 |
| T1.12 | DOC | Execute [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md) step by step on a clean clone (Windows + Docker) and fix anything wrong; README quick start | T1.10 | F0-AC5 |

**Tests:** TC-F0-01…11 (problem JSON shape, request id, 401 deny-by-default, health, OpenAPI dev-only, ArchUnit, CSRF required on POST, Docker smoke).

**Risks:** Boot 4 starter names and Jackson 3 packages ([STACK_MIGRATION §6](STACK_MIGRATION.md#6-known-stack-pitfalls)). H2 file locking on Windows (document it). Next 16 Suspense rules (catch them with a build in CI from day one).

**Exit:** F0-AC1…9 pass. `docker compose up` shows the placeholder home page; the backend container is healthy (`/actuator/health` UP); and `curl -i localhost:3000/api/auth/csrf` returns 204 through the `/api` rewrite. CI is required on `main`.

---

## Phase 2: Accounts and sessions (issue #3, F1)

**Goal:** people can sign up, sign in, stay signed in for 8 hours and sign out safely. The first admin exists.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T2.01 | DB | `V1__users.sql` | T1.06 | F1-AC3 |
| T2.02 | BE | `User` entity, `UserRepository`, `AuthService.register` (trim/lower-case email, BCrypt(10), role GENERAL, duplicate → 409 incl. race via `uk_users_email`), `RegisterRequest` with `@PasswordsMatch` class-level constraint | T2.01 | F1-AC1…6 |
| T2.03 | BE | Add `spring-boot-starter-security-oauth2-resource-server`. `JwtService` (Nimbus HS256 encode/decode, `sub`, `iat`, `exp` = 8 h), `SessionCookies` (set/clear with identical attributes), `CookieBearerTokenResolver`, `SessionUserConverter` (loads user; rejects missing user or `iat` < `password_changed_at`) | T2.02 | F1-AC8, F1-AC11 |
| T2.04 | BE | `AuthController`: register, login, logout, me. `UserDto` only (no hash) | T2.03 | F1-AC1, F1-AC8, F1-AC9, F1-AC12, F1-AC14 |
| T2.05 | BE | `LoginAttemptService` (Caffeine, bounded, 5 failures / 15 min, `Retry-After`) | T2.04 | F1-AC10 |
| T2.06 | BE | `AdminBootstrap` (`ApplicationRunner`, idempotent, password from env, never logged) | T2.02 | F1-AC13 |
| T2.07 | FE | `useSession`, `useLogin`, `useRegister`, `useLogout` (all call `queryClient.clear()` on success); header Login/Logout | T1.09, T2.04 | F1-AC9, F1-AC12 |
| T2.08 | FE | `/login` (show/hide toggle, safe `next`, "Forgot password?" link), `/sign-up` (4 fields, toggles, Zod schema mirroring server, server field errors mapped), toasts | T2.07 | F1-AC1, F1-AC2, F1-AC4, F1-AC7, F1-AC8, F1-AC15 |
| T2.09 | FE | `proxy.ts`: cookie-presence guard for `/cart`, `/booking`, `/history/*`, `/admin-panel/*` → `/login?next=` | T2.07 | F5-AC16 (guard), F7-AC2 (guest part) |
| T2.10 | QA | Tests TC-AUTH-01…22; E2E `auth.spec.ts` (sign up → sign in → reload keeps session → logout) | all | F1-* |

**Risks (answered in the plan):** two sign-ups at once (unique constraint → 409, test with two threads). Open redirect in `next` (allow only `^/(?!/)`). Previous user's cache after switching accounts (`queryClient.clear()`, E2E test). Bounded lockout map (Caffeine `maximumSize`). Password over 72 bytes (validated as ≤ 72 **bytes**, not chars; test with Hindi text).

**Exit:** F1-AC1…15 pass. `v2.0.0-alpha.1` tagged (Phases 1–2).

---

## Phase 3: Catalogue and storefront (issue #4, F2, F3)

**Goal:** the shop looks and behaves like v1 for browsing: home page, category browser, search and product pages, on phones too, with a demo catalogue.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T3.01 | DB | `V2__categories.sql` (13 seeded), `V3__images.sql`, `V4__products.sql` | T1.06 | F2-AC2 |
| T3.02 | BE | `Category`, `Product`, `ProductImage`, `Image` entities; repositories; `CatalogService.search(ProductQuery)` with a JPA Specification (category IN, escaped LIKE on name/slug/label, archived = false, sort newest/price, paging bounds) | T3.01 | F2-AC5…8, F2-AC18 |
| T3.03 | BE | `CatalogController`: C1 (single aggregate query), C2, C3 (404 for archived to non-admins), C4 (same category, exclude self, limit) | T3.02 | F2-AC1, F2-AC12…16, F2-AC19 |
| T3.04 | BE | `media`: `ImageStorage` port, `FileSystemImageStorage` (server-generated keys, sub-folders by prefix), `GET /api/images/{id}` with `Cache-Control` + `ETag` | T3.01 | F8-AC5 |
| T3.05 | BE | `CatalogSeeder` (dev / `SHOPFLICK_SEED_DEMO`): idempotent; loads `seed/catalog.json` + images. `tools/pick-seed.mjs` selects the curated subset from v1's `assest/products` (per Q7) | T3.03, T3.04 | F2-AC17 |
| T3.06 | FE | Layout: `Header` (logo, nav with SHOES fix and admin-only ADMIN, `SearchBox` debounced + encoded, mobile drawer), `Footer`, fonts via `next/font`, `formatINR`, `formatDate` | T2.07 | F3-AC1…6, F3-AC14, F2-AC9 |
| T3.07 | FE | Home: `BannerCarousel` (v1's 5 banners copied to `public/banners`), `CategoryStrip`, `PromoBlock` ×2, "Top Shoes" grid (6), "What's Trending" scroller, `Testimonials`; `content/marketing.ts`; `useInView` animations | T3.06, T3.03 | F3-AC8…13 |
| T3.08 | FE | `ProductCard`; `ProductBrowser` (URL state for `category[]`, `sort`, `q`; filters sidebar ≥ lg / drawer < lg; "N results"; Load more); pages `/product-category`, `/search` | T3.06 | F2-AC3…11 |
| T3.09 | FE | `/product/[id]`: `ProductGallery`, `ImageZoom` (pointer: fine), `Lightbox`, info, Not Available state, delivery block, description (plain text), recommendations; 404 for unknown | T3.08 | F2-AC12…16, F2-AC19 |
| T3.10 | FE | v1 route compatibility check (all [UI_DESIGN §2](UI_DESIGN.md#2-route-map) paths resolve), `not-found` page | T3.09 | F3-AC7, F3-AC15 |
| T3.11 | QA | Tests TC-CAT-01…24, TC-UI-01…14; E2E `browse.spec.ts` at 360 and 1280 px; axe on home, shop, product; **turn on the `e2e` CI job (required)** | all | F2-*, F3-* |

Add to Cart buttons render here but are wired in Phase 4. Until then they are disabled with the title "Available soon", so no half-working UI ships.

**Risks:** stale filters when typing a search (URL is the single source of truth; test). Search returning to the results after a product is opened (navigation uses `push`, the search box does not re-navigate on mount; test). Regex/LIKE injection (escape; test `%`, `_`, `\`, `(`). Large images (`next/image` `sizes`; seed images ≤ 300 KB each).

**Exit:** F2-AC1…19 and F3-AC1…15 pass (F3-AC1 cart badge and F2-AC11 Add to Cart complete in Phase 4). The e2e job is green.

---

## Phase 4: Cart (issue #5, F4)

**Goal:** signed-in shoppers keep a server-side cart that respects stock, from every card and the product page.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T4.01 | DB | `V5__cart.sql` | T2.01, T3.01 | F4-AC3 |
| T4.02 | BE | `CartService`: add (product exists and active → 404; stock 0 → 409 OUT_OF_STOCK; duplicate → 409, race via constraint), update (1–99, ≤ stock → 409 INSUFFICIENT_STOCK with available), remove, `CartDto` with server totals and availability; ownership → 404 | T4.01 | F4-AC3, F4-AC5…9, F4-AC13, F4-AC14 |
| T4.03 | BE | `CartController` K1–K4 | T4.02 | F4-AC* |
| T4.04 | FE | `useAddToCart` (toasts; 401 → "Please log in" with link; 409 exists → "Already in your cart"); wire every `ProductCard` and the product page Add / Buy | T4.03, T3.09 | F4-AC1…4 |
| T4.05 | FE | `/cart`: `CartLine` (stepper with bounds, remove, warnings), `CartSummary` (**Proceed to checkout**), loading/empty/error | T4.03 | F4-AC5…11, F4-AC14 |
| T4.06 | FE | `CartBadge` in header (from `useCart`; hidden for guests; cleared on logout) | T4.04 | F4-AC12, F3-AC1 |
| T4.07 | QA | Tests TC-CART-01…20; E2E `cart.spec.ts` | all | F4-* |

**Risks:** double-click on Add (button disabled while pending + unique constraint). Quantity typed past stock in two tabs (server check). Another user's line id (404 test). Badge stale after an order (invalidate `cart` on order mutations; Phase 5 test).

**Exit:** F4-AC1…14 pass. `v2.0.0-alpha.2` tagged (Phases 3–4).

---

## Phase 5: Checkout and orders (issue #6, F5, F6)

**Goal:** one transactional checkout that produces a real order with price snapshots, then order history with tabs, detail and cancel.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T5.01 | DB | `V6__orders.sql` (sequence, orders, items, history, constraints, indexes) | T4.01 | F5-AC12 |
| T5.02 | BE | Pure policies: `PricingPolicy` (subtotal, flat fee from config, total; BigDecimal HALF_UP), `DeliveryEstimator` (IST date + N days), `OrderNumberGenerator` (`SF-<yyyy>-<000001>` from sequence), `OrderStatusPolicy` (transition table, actor) | T5.01 | F5-AC1, F5-AC2, F5-AC12, F6-AC6, F9-AC5 |
| T5.03 | BE | `OrderService.placeOrder`: user row `FOR UPDATE`; load cart; empty → 409; archived → 409; atomic decrements ordered by product id; shortages → 409 with lines (rollback); snapshot items; delete only this user's cart; history row; `OrderPlacedEvent` | T5.02 | F5-AC5…12, F5-AC14, F5-AC15 |
| T5.04 | BE | `GET /api/checkout/preview` (O1) using the same `PricingPolicy` | T5.02 | F5-AC1…3 |
| T5.05 | BE | `OrderController` O2–O5; `cancel` (PENDING only for shoppers; restock in the same transaction; history row) | T5.03 | F5-AC8…10, F6-AC1…8 |
| T5.06 | BE | `MailGateway` port, `LoggingMailGateway` (`MAIL` logger), `OrderConfirmationListener` (`@TransactionalEventListener(AFTER_COMMIT)`) | T5.03 | F5-AC13 |
| T5.07 | FE | `/booking`: `CheckoutSummary` (from preview), store contact block, `ShippingForm` (Zod mirrors server), submit → navigate `/history/orders/<id>?placed=1`; 409 shortage alert with "Review cart"; empty cart → redirect `/cart` | T5.04, T5.05 | F5-AC1…5, F5-AC10, F5-AC11 |
| T5.08 | FE | `/history` → `/history/shipped`; `[tab]` page (shipped/delivered/cancelled) with `OrderCard` (2 items, +N more, totals, `OrderProgress`), Load more | T5.05 | F6-AC1…5, F6-AC8 |
| T5.09 | FE | `/history/orders/[id]`: detail, `OrderTimeline`, Cancel with `ConfirmDialog`, `?placed=1` banner; invalidations after order/cancel: `cart`, `orders`, `products`, `product(id)` | T5.08 | F5-AC10, F6-AC6, F6-AC7 |
| T5.10 | QA | Tests TC-ORD-U-01…12 and TC-ORD-01…31, incl. **concurrency**: 2 parallel checkouts of one cart → 1 order; 2 buyers for the last unit → 1 order + 1 409; overlapping carts → no deadlock. E2E `checkout.spec.ts` (order → history → cancel → stock restored) | all | F5-*, F6-* |

**Risks:** double checkout (user lock + test). Deadlocks (ordered updates + test). Stale stock on the product page after ordering (invalidate + E2E). Partial failure after decrementing (single transaction; test that an injected failure rolls back stock). Mail sent for a rolled-back order (AFTER_COMMIT; test).

**Exit:** F5-AC1…16 and F6-AC1…8 pass. v1 defects P-72…P-82 demonstrably fixed (named tests).

---

## Phase 6: Admin: users and products (issue #7, F7, F8)

**Goal:** a protected admin panel where admins manage users' roles and the catalogue, including image uploads.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T6.01 | BE | `AdminUserController` U1–U2 via `UserAdminService` (search, paging; self-change and last-admin rules; role takes effect next request) | T2.03 | F7-AC1, F7-AC4…6 |
| T6.02 | BE | Image upload I1: multipart limits (5 MB, 1 file), `ImageTypeSniffer` (magic bytes for JPEG/PNG/WebP), store via `ImageStorage`, `images` row with `uploaded_by` | T3.04 | F8-AC4 |
| T6.03 | BE | `AdminProductController` P1–P6 via `ProductAdminService` (whitelisted `ProductRequest`, image ids exist, 1–8, ordered; optimistic lock → 409; archive/unarchive) | T3.02, T6.02 | F8-AC1…3, F8-AC9, F8-AC10 |
| T6.04 | FE | `app/admin-panel/layout.tsx`: role check ("No access" page for shoppers), sidebar (name, ADMIN, links), drawer < lg, redirect root → `all-users`, deep links | T2.09 | F7-AC2, F7-AC3 |
| T6.05 | FE | `all-users`: `DataTable` (Sr., Name, Email, Role, Created date, Action), search, pagination, `RoleChangeDialog` | T6.01, T6.04 | F7-AC4…6 |
| T6.06 | FE | `all-products`: grid (image, name, price, stock, Archived badge, Edit), search/category/archived filters, pagination; `ProductForm` (create/edit) with `ImagePicker` (multi-select keeps all files; ≤ 8; per-file errors; remove; first = thumbnail), `Lightbox` preview, archive toggle; invalidations | T6.03, T6.04 | F8-AC1…3, F8-AC6…10 |
| T6.07 | BE | `OrphanImageCleanup` `@Scheduled` daily: delete images unused by products and order items and older than 24 h (file + row) | T6.02 | — (hygiene) |
| T6.08 | QA | Tests TC-ADM-U-01…10, TC-ADM-P-01…18, TC-IMG-01…10; E2E `admin-products.spec.ts` (create product with 2 images → visible in shop → archive → hidden) | all | F7-*, F8-* |

**Risks:** choosing several files at once kept only the last one in an earlier rebuild (functional state update; test). Over 8 images silently dropped (message names the skipped files; test). A shopper calling admin APIs (403 test on every endpoint, generated from the route list). A fake image with a `.jpg` name (sniffing test). Two admins editing one product (optimistic lock test).

**Exit:** F7-AC1…6 and F8-AC1…10 pass.

---

## Phase 7: Admin: orders and analytics (issue #8, F9, F10)

**Goal:** admins manage the order lifecycle and see real analytics for every range.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T7.01 | BE | `AdminOrderController` R1–R3 via `OrderAdminService` (filter by status, search number/email, detail with history, `OrderStatusPolicy` for ADMIN, restock on cancel, optimistic lock) | T5.03 | F9-AC1…6 |
| T7.02 | BE | `AnalyticsService` + `AnalyticsRepository` (4 `GROUP BY` queries, IST buckets) + `BucketFiller` (zero-fill; top-10 + Other); N1–N4 | T5.01 | F10-AC1…6 |
| T7.03 | BE | Dev-only `DemoOrderGenerator` (`--shopflick.demo.orders=10000`) to populate analytics and run the performance check | T7.02 | F10-AC8 |
| T7.04 | FE | `edit-productStatus`: `DataTable` (number, date, customer, city, pincode, items, total, status), status filter, search, detail drawer, `OrderStatusDialog` (only allowed targets offered), refresh after save; step back a page if the last row leaves a filtered page | T7.01, T6.04 | F9-AC1…5 |
| T7.05 | FE | `AnalyticsView` (range radios, Recharts pie + bar, data table, empty state) + 4 thin pages at v1 paths | T7.02, T6.04 | F10-AC1…7 |
| T7.06 | QA | Tests TC-ADM-O-01…14, TC-ANL-01…16; perf check with 10k orders (p95 < 500 ms); E2E `admin-orders.spec.ts` (ship → deliver → shopper sees Delivered tab) | all | F9-*, F10-* |

**Risks:** time-zone bucket edges (tests at 23:59 / 00:01 IST). Price changes rewriting history (snapshot test). An emptied last page after a status change (step back; test). Two admins changing one order (409 test).

**Exit:** F9-AC1…6 and F10-AC1…8 pass. `v2.0.0-beta.1` tagged (Phases 5–7).

---

## Phase 8: Password reset (issue #9, F11)

**Goal:** the "Forgot password?" link works end to end, safely.

| Task | Tag | Description | Depends | AC |
|---|---|---|---|---|
| T8.01 | DB | `V7__password_reset.sql` | T2.01 | F11-AC2 |
| T8.02 | BE | `PasswordResetService`: request (always 202; rate limit 3/h per email; invalidate older tokens; 32 random bytes → base64url; store SHA-256 hex; 30 min expiry; mail link), confirm (hash lookup, unexpired, unused; update hash + `password_changed_at`; mark used); A6–A7 | T8.01, T5.06 | F11-AC1…7 |
| T8.03 | BE | Daily purge of tokens older than 7 days | T8.02 | — |
| T8.04 | FE | `/forgot-password` (email form, same confirmation for every email), `/reset-password?token=` (new password + confirm, invalid-token state with "Request a new link"); login link | T8.02 | F11-AC1, F11-AC3, F11-AC4, F11-AC8 |
| T8.05 | QA | Tests TC-PWD-01…14; E2E `password-reset.spec.ts` using the test profile's `CapturingMailGateway` (exposed only under profile `e2e`) | all | F11-* |

**Risks:** token in logs (only the `MAIL` logger, per Q3). Timing differences revealing whether an email exists (async mail dispatch; accepted residual risk, documented). Old sessions surviving a reset (`password_changed_at` test).

**Exit:** F11-AC1…8 pass.

---

## Phase 9: Hardening and release (issue #10)

**Goal:** prove parity and the non-functional requirements, then release `v2.0.0`.

| Task | Tag | Description | Depends | AC / NFR |
|---|---|---|---|---|
| T9.01 | QA | **Parity sweep:** for each Keep/Fix/Complete/Replace/New row of the matrix, link the passing test(s) in a "Verified by" column; fix any gaps | all phases | G1 |
| T9.02 | QA | Accessibility: axe on all pages (0 serious/critical), manual keyboard and NVDA pass on the key flows, contrast check of tokens | all | NFR Accessibility |
| T9.03 | QA | Security review: OWASP ASVS L1 checklist, authorization matrix test (every endpoint × guest/shopper/admin, generated), dependency scanning (Dependabot + `npm audit` + OWASP dependency-check in CI), CodeQL workflow, headers check | all | G2, NFR Security |
| T9.04 | QA | Performance: k6 script in `tools/perf/` (catalogue, cart, checkout, analytics) against Docker with 1k products / 10k orders; Lighthouse on the home page | T7.03 | NFR Performance |
| T9.05 | INF | Backup/restore drill following DEVELOPER_GUIDE §8; image tagging on release (`v2.0.0`) in CI | all | NFR Reliability |
| T9.06 | DOC | Final docs: README, DEVELOPER_GUIDE verified, `CHANGES_FROM_V1.md` (user-facing summary of the matrix), API_SPEC vs OpenAPI diff clean, ADR statuses | all | DoD |
| T9.07 | BE | **Optional (Q13 = yes):** v1 data importer (F12): `V9__legacy_ids.sql` (V8 went to the wishlist, F13), `LegacyImportCommand` reading `mongoexport` JSON, grouping books into orders, image download, report, idempotent | T7.01 | F12-AC1…5 |
| T9.08 | — | Owner acceptance: walk through the [acceptance checklist](TEST_CASES.md#10-release-acceptance-checklist); tag `v2.0.0` | all | G1–G5 |

**Exit:** every PRD acceptance criterion has a passing test, NFR targets are met (or deviations accepted in writing), and `v2.0.0` is tagged with images built.

---

## 2. Cross-phase dependency table

| Task | Needs | Why |
|---|---|---|
| Any BE feature | T1.02, T1.04, T1.07 | Error format, security skeleton, test base |
| T2.03 session | T2.01 users | Tokens load users |
| T3.05 seed | T3.04 storage | Seed writes images |
| T4.02 cart | T2.03, T3.02 | Needs the user and products |
| T5.03 checkout | T4.02 | Reads the cart |
| T5.06 mail | — | Reused by T8.02 |
| T6.03 product admin | T6.02 upload, T3.02 | Images then products |
| T7.01 admin orders | T5.02 policy, T5.03 | Same lifecycle rules |
| T7.02 analytics | T5.01 | Reads orders |
| T8.02 reset | T5.06 mail, T2.03 | Link delivery, session invalidation |
| e2e CI gate | T3.11 | First user-visible flows |

## 3. Testing requirements (summary)

The full strategy is in [TEST_STRATEGY.md](TEST_STRATEGY.md), and every case is in [TEST_CASES.md](TEST_CASES.md).

| Level | Tooling | Required for |
|---|---|---|
| Unit (backend) | JUnit 6 + Mockito + AssertJ | Every service rule and pure policy |
| Web/integration (backend) | MockMvcTester + H2 in-memory + Flyway | Every endpoint: success, validation, 401/403/404, conflicts |
| Architecture | ArchUnit | Layering and DTO rules (Principles 2.2) |
| Concurrency | JUnit + `ExecutorService` against H2 | Checkout, cart add, sign-up, status update |
| Component (frontend) | Vitest + RTL + MSW | Every component with states; forms with validation |
| E2E | Playwright (Chromium; WebKit for release) against Docker Compose | Each phase's user journeys at 360 + 1280 px |
| Accessibility | `@axe-core/playwright` | Key pages from Phase 3 |
| Performance | k6, Lighthouse | Phase 9 |
| Coverage gates | JaCoCo, Vitest coverage | Backend ≥ 80 % lines (services ≥ 90 %), frontend ≥ 70 % (`lib`, `components`) |

## 4. Risk register

| # | Risk | Likelihood | Impact | Mitigation | Owner phase |
|---|---|---|---|---|---|
| R1 | Answers to Q1/Q2 arrive late and change the order model | Medium | High | Defaults documented; Phase 5 blocked explicitly; order tables isolated in V6 | 0, 5 |
| R2 | Spring Boot 4 / Next 16 API surprises | Medium | Medium | Known pitfalls list; build both in CI from Phase 1; read bundled Next docs | 1 |
| R3 | H2 locking under concurrent checkouts | Low | Medium | Per-user lock, short transactions, concurrency tests, load test | 5, 9 |
| R4 | Scope creep from "enhancements" | Medium | Medium | Parity matrix is the scope; anything else → PRD change issue | all |
| R5 | Branded seed images in a public repo | Low | Low | Q7; placeholder-image fallback | 3 |
| R6 | Stale UI after mutations | Medium | Medium | Invalidation table in ARCHITECTURE §4; E2E checks for badge, stock, lists | 4–7 |
| R7 | Credentials from v1 (public repo) still in use | High (already public) | High | Owner rotates them (see existing-system README); v2 never reuses them | 0 |
| R8 | Docker unavailable on a dev machine | Low | Low | DEVELOPER_GUIDE local (non-Docker) path | 1 |

## 5. Approval

This plan is approved when the owner comments **"Plan approved"** on issue #1 (with any answers to the open questions), and the PR for #1 is merged. Phase 1 starts after that, from issue #2.
