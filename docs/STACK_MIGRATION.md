# ShopFlick v2: Stack Analysis and Component Mapping

This document analyses the target stack and decides how each v1 component is rebuilt on it. The [parity matrix](FEATURE_PARITY_MATRIX.md) covers behaviour. This document covers mechanism.

## 1. Target stack

Versions were checked against npm and Maven Central on 2026-12-09. Patch versions may move forward during the build. Phase 1 pins them in `pom.xml` and `package-lock.json`.

| Layer | Choice | Version | Why |
|---|---|---|---|
| Language (backend) | Java | **21 LTS** (Temurin 21.0.13 installed locally) | Required. Records, sealed types, pattern matching, virtual threads |
| Backend framework | Spring Boot | **4.2.0** (Spring Framework 7, Spring Security 7, Hibernate 7, Jackson 3) | Required ("Spring Boot v4"). Latest release on Maven Central |
| Build | Maven wrapper | 3.9.x | Reproducible builds with no Maven installed (none is installed locally) |
| Persistence | Spring Data JPA + Hibernate 7 | via Boot BOM | Relational model, transactions, optimistic locking |
| Database | H2 | via Boot BOM | Required. File mode for dev/Docker, in-memory for tests |
| Migrations | Flyway | via Boot BOM (`spring-boot-starter-flyway`) | Versioned, reviewable schema. Hibernate only validates |
| Security | Spring Security 7 + OAuth2 Resource Server (Nimbus JOSE) | via Boot BOM | Proven JWT validation instead of hand-written code; the token is read from a cookie |
| Validation | Jakarta Bean Validation (Hibernate Validator) | via Boot BOM | Validation at the boundary (Principles 3.7) |
| API docs | springdoc-openapi | **3.2.1** | OpenAPI 3.1 + Swagger UI for Boot 4 |
| Observability | Spring Boot Actuator, Micrometer | via Boot BOM | Health, info, metrics |
| Backend tests | JUnit Jupiter 6, Mockito, AssertJ, MockMvc (`MockMvcTester`), ArchUnit **1.5.1**, JaCoCo **0.8.16** | — | Unit, slice, integration and architecture tests, plus a coverage gate |
| Frontend framework | Next.js (App Router) | **16.5.1** | Required ("React, Next.js"). Routing, layouts, `/api` rewrites, image optimisation |
| UI library | React | **19.3.1** | Comes with Next 16 |
| Language (frontend) | TypeScript | 5.x, `strict` | Type safety across API DTOs |
| Styling | Tailwind CSS | **4.3.x** | v1 already used Tailwind, so class-level styling ports directly |
| Server state | TanStack Query | **5.108.x** | Caching, invalidation and retries, replacing ad-hoc `fetch` + `useState` |
| Forms | React Hook Form + Zod | latest 7.x / 4.x | Schema validation that mirrors the server DTOs |
| Charts | Recharts | 3.x | v1 used Recharts, so pie and bar charts carry over |
| Toasts | Sonner | 2.x | Accessible toasts, replacing `react-toastify` |
| Icons | lucide-react | latest | Tree-shakeable. Replaces `react-icons` and the never-loaded Font Awesome |
| Frontend tests | Vitest **5.1.x**, React Testing Library 16, MSW 2, Playwright **1.65.x**, `@axe-core/playwright` | — | Component, unit, end-to-end and accessibility tests |
| Runtime (frontend) | Node.js | 26 LTS | Matches the local toolchain (v26.14.0) |
| Containers | Docker, Docker Compose v2 | — | Required. Same images locally and in CI |
| CI | GitHub Actions | — | Quality gates for the software factory |

## 2. Backend component mapping

| v1 component (Express) | v2 component (Spring Boot) | Notes |
|---|---|---|
| `index.js` (bootstrap, `cors`, `express.json`, `cookie-parser`) | `ShopflickApplication` + `SecurityConfig` + Jackson auto-config | No CORS: the frontend proxies `/api` (ADR-0002). Fails fast if the DB is down (v1 started without it) |
| `config/db.js` (`mongoose.connect`) | `spring.datasource.*` + Flyway | Profiles: `dev` (file), `test` (mem), `prod` (file at `/data`) |
| `routes/index.js` (23 routes) | `@RestController`s in each feature package (`auth`, `catalog`, `cart`, `order`, `admin`, `analytics`, `media`) | REST paths ([API_SPEC.md](API_SPEC.md)). The full map is in API_SPEC §9 |
| `middleware/authToken.js` | `SecurityFilterChain` + `oauth2ResourceServer().jwt()` + `CookieBearerTokenResolver` + `SessionUserConverter` | Invalid or expired token → 401 (v1 let it through). The user is loaded on each request, so role changes and password resets take effect at once |
| `helpers/permission.js` (async, never awaited) | `authorizeHttpRequests`: `/api/admin/**` → `hasRole('ADMIN')` | Enforced on the server; no helper to forget |
| `controller/*.js` (logic + DB in one function) | Controller → Service → Repository | Principles §2.2 |
| `models/*.js` (Mongoose) | JPA entities + Flyway SQL | [DATABASE_DESIGN.md](DATABASE_DESIGN.md) |
| `{message, data, success, error}` envelope | DTO records for success; RFC 9457 `ProblemDetail` for errors (`GlobalExceptionHandler`) | Status codes are meaningful |
| `bcryptjs` (sync, cost 10) | `BCryptPasswordEncoder(10)` | `$2a$` hashes are compatible (relevant only to F12) |
| `jsonwebtoken` (HS256, 8 h, `_id` + `email` claims) | Nimbus `NimbusJwtEncoder`/`Decoder`, HS256, 8 h, claims `sub` (user id), `iat`, `exp` | Secret ≥ 32 bytes from `SHOPFLICK_JWT_SECRET`. Start-up fails if it is missing or short |
| Cookie `token` (`Secure; SameSite=None`, no Max-Age) | Cookie `SHOPFLICK_SESSION` (`HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`, `Secure` outside dev) + CSRF cookie `XSRF-TOKEN` | ADR-0002 |
| `nodemailer` (commented out) | `MailGateway` interface + `LoggingMailGateway` | Q3 |
| Cloudinary unsigned upload from the browser | `POST /api/admin/images` → `ImageStorage` (`FileSystemImageStorage`) + `images` table; `GET /api/images/{id}` | ADR-0005 |
| Checkout loop in the browser + `/booking` + `/updateCoun` | `OrderService.placeOrder()` in one transaction, with an atomic stock decrement | ADR-0006 |
| Analytics computed in the browser from every order | `AnalyticsService` with SQL `GROUP BY` and bucket filling | ADR-0008 |
| `console.log` | SLF4J/Logback, JSON in `prod`, plain text in `dev`; MDC `requestId` | |
| None | Login lockout (`LoginAttemptService`, bounded Caffeine cache) | F1-AC10 |
| None | `AdminBootstrap` (`ApplicationRunner`) | F1-AC13 |
| None | `CatalogSeeder` (dev/demo) | F2-AC17 |

## 3. Frontend component mapping

v1 is a Create React App SPA with React Router 6 and Redux. v2 is a Next.js App Router app. Pages are server components where nothing is interactive (layout shells, static content), and client components where they fetch user-specific data or handle input.

| v1 | v2 | Notes |
|---|---|---|
| `src/index.js` (Redux `Provider` + `RouterProvider`) | `app/layout.tsx` + `app/providers.tsx` (QueryClientProvider, Toaster) | |
| `routes/index.js` (`createBrowserRouter`) | File-system routes under `app/` | Same paths as v1 ([UI_DESIGN.md §2](UI_DESIGN.md#2-route-map)) |
| `App.js` (layout + `fetchUserDetails` on mount) | `app/(shop)/layout.tsx` + `useSession()` (TanStack Query on `/api/auth/me`) | |
| Redux `user` slice + React Context | `useSession()` query; no global store | Principles 5.4 |
| `common/index.js` (`SummaryApi`) + raw `fetch` | `lib/api.ts` (typed client, CSRF header, problem-JSON parsing) + `lib/queries.ts` (hooks, `queryKeys`) | One place for API calls |
| `common/role.js` | `lib/types.ts` `Role` union | |
| `helpers/productCategory.js` (13 constants) | `GET /api/categories` | Server is the source of truth |
| `helpers/updateCategory.js` (4 statuses) | `OrderStatus` union + labels in `lib/order-status.ts` | |
| `helpers/dateAnalysis.js` (+ dummy data) | `AnalyticsRange` union; data from the API | Dummy data dropped |
| `helpers/displayCurrency.js` | `lib/format.ts` `formatINR` | Same `Intl` options |
| `helpers/addToCart.js` | `useAddToCart()` mutation (invalidates cart + badge) | Fixes the `TypeError` (P-47) |
| `helpers/uploadImage.js` (Cloudinary) | `useUploadImage()` → `/api/admin/images` | |
| `helpers/fetchCategoryWiseProduct.js` | `useProducts({category})` | |
| `components/Header.js`, `Footer.js` | `components/layout/Header.tsx`, `MobileNav.tsx`, `Footer.tsx`, `SearchBox.tsx`, `CartBadge.tsx` | |
| `BannerProduct`, `CategoryList`, `HomePage1/2`, `CategoryWiseProductDisplay`, `VerticalCardProduct`, `Customers` | `components/home/*` (`BannerCarousel`, `CategoryStrip`, `PromoBlock`, `ProductGrid`, `ProductScroller`, `Testimonials`) | |
| `VerticalCard`, `VerticalCardProduct`, `HorizontalCardProduct` (unused) | `components/product/ProductCard.tsx` (one card, two layouts) | Removes the duplication |
| `pages/ProductDetails.js` | `app/(shop)/product/[id]/page.tsx` + `ProductGallery`, `ImageZoom`, `Lightbox` | |
| `pages/CategoryProduct.js`, `SearchProduct.js` | `app/(shop)/product-category/page.tsx`, `search/page.tsx`, sharing `ProductBrowser` (filters, sort, results) | One component, two entry points |
| `pages/Cart.js` | `app/(shop)/cart/page.tsx` + `CartLine`, `CartSummary` | |
| `pages/OrderPage.js` | `app/(shop)/booking/page.tsx` + `CheckoutSummary`, `ShippingForm` | |
| `pages/HistoryOrders.js`, `SHipping.js`, `Delivered.js` | `app/(shop)/history/[tab]/page.tsx` + `OrderCard`, `OrderProgress`; `history/orders/[id]/page.tsx` | Two near-identical files become one |
| `pages/Login.js`, `SignUp.js`, `ForgetPassword.js` (empty) | `app/(auth)/login`, `sign-up`, `forgot-password`, `reset-password` | |
| `pages/AdminPanel.js` + sub-pages | `app/admin-panel/layout.tsx` (guard + sidebar) + one folder per v1 sub-path | |
| `AllUsers.js`, `ChangeUserRole.js` (empty) | `admin-panel/all-users/page.tsx` + `RoleChangeDialog` | |
| `AllProducts.js`, `AdminProductCard`, `UploadProduct`, `AdminEditProduct`, `DisplayImage` (empty) | `admin-panel/all-products/page.tsx` + `ProductForm` (create and edit), `ImagePicker`, `Lightbox` | Two duplicated forms become one |
| `ProductStatus.js`, `EditStatus.js` | `admin-panel/edit-productStatus/page.tsx` + `OrderTable`, `OrderStatusDialog` | |
| `Visits.js`, `AnalysisDelivery.js`, `Sales.js`, `Profit.js` (~90 % shared code) | One `AnalyticsView` component + 4 thin pages | |
| AOS (npm + CDN) | `useInView` hook + Tailwind animation classes | Reduced-motion aware |
| `moment` | `Intl.DateTimeFormat` (`lib/format.ts` `formatDate`) | No dependency |
| `react-toastify` | `sonner` | |
| Tailwind 3 config | Tailwind 4 `@theme` tokens in `app/globals.css` | Brand colours as tokens |

## 4. Data mapping (MongoDB → H2)

| v1 collection / field | v2 table / column | Change |
|---|---|---|
| `users._id` (ObjectId) | `users.id` BIGINT identity | Numeric surrogate key (F12 keeps `legacy_id`) |
| `users.email` (case-sensitive unique) | `users.email` VARCHAR(254) UNIQUE, lower-cased | P-14 |
| `users.password` | `users.password_hash` | Never serialised |
| `users.role` (free string) | `users.role` VARCHAR(16) CHECK IN ('GENERAL','ADMIN') | |
| — | `users.password_changed_at` | For F1-AC11 / F11-AC6 |
| `products.category` (free string) | `products.category_id` FK → `categories` | P-36 |
| `products.productImage[]` (URL strings) | `product_images(product_id, image_id, position)` → `images` | ADR-0005 |
| `products.price`, `sellingPrice` (Number) | `mrp`, `selling_price` DECIMAL(12,2) | `CHECK (selling_price <= mrp)` |
| `products.currentQuantity` (Number) | `stock` INT `CHECK (stock >= 0)` | |
| — | `products.archived` BOOLEAN | Q12 |
| `addtocarts` (`productId`/`userId` as strings) | `cart_items(user_id FK, product_id FK, quantity CHECK ≥ 1)`, UNIQUE(user_id, product_id) | P-62, F4-AC3 |
| `books` (one per line, shipping copied onto each) | `orders` (header with shipping and totals) + `order_items` (snapshot) + `order_status_history` | ADR-0004 |
| `books.mnumber`, `pincode` (Number) | `ship_phone` VARCHAR(10), `ship_pincode` VARCHAR(6) | P-71 |
| `books.status` (free string) | `orders.status` VARCHAR(16) CHECK IN (5 values) | |
| — | `password_reset_tokens` | F11 |
| `createdAt`/`updatedAt` (Mongoose timestamps) | `created_at`/`updated_at` TIMESTAMP WITH TIME ZONE (UTC) | |

Data migration is optional (Q13, F12). The importer would group `books` rows into orders using v1's own UI rule: same user and `createdAt` to the minute.

## 5. Configuration mapping

| v1 | v2 |
|---|---|
| `MONGODB_URI` | `SHOPFLICK_DB_URL` (default `jdbc:h2:file:./data/shopflick;LOCK_TIMEOUT=10000` in dev, `jdbc:h2:file:/data/db/shopflick;LOCK_TIMEOUT=10000` in Docker), `SHOPFLICK_DB_USER`, `SHOPFLICK_DB_PASSWORD` |
| `TOKEN_SECRET_KEY` | `SHOPFLICK_JWT_SECRET` (≥ 32 bytes, required outside `dev`/`test`) |
| `FRONTEND_URL` (CORS) | Not needed (same origin). `SHOPFLICK_APP_BASE_URL` builds the links in emails |
| `PORT` | `SERVER_PORT` (default 8080) |
| `REACT_APP_BACKEND_URL` | `BACKEND_URL`, read **by the Next.js server** for rewrites (never exposed to the browser) |
| `REACT_APP_CLOUD_NAME_CLOUDINARY` | `SHOPFLICK_IMAGE_DIR` (default `./data/images`, `/data/images` in Docker) |
| Hard-coded tax 100 / delivery date | `SHOPFLICK_ORDER_FLAT_FEE` (100), `SHOPFLICK_ORDER_DELIVERY_DAYS` (5) |
| — | `SHOPFLICK_ADMIN_EMAIL`, `SHOPFLICK_ADMIN_PASSWORD`, `SHOPFLICK_COOKIE_SECURE`, `SHOPFLICK_SEED_DEMO`, `SHOPFLICK_MAIL_LOG_BODY` |

The full table with defaults is in [DEVELOPER_GUIDE.md §4](DEVELOPER_GUIDE.md#4-configuration).

## 6. Known stack pitfalls

An earlier rebuild of ShopFlick on the same stack (`saras1122/shopflick-v2`) ran into these. They are planned for from the start:

**Spring Boot 4**
- Starters are modular: `spring-boot-starter-webmvc` (not `-web`), `spring-boot-h2console`, and test starters such as `spring-boot-starter-webmvc-test` and `spring-boot-starter-data-jpa-test`.
- `@AutoConfigureMockMvc` lives in `org.springframework.boot.webmvc.test.autoconfigure`.
- Jackson 3 uses the `tools.jackson.*` packages. Use `JsonMapper`, not `ObjectMapper`.
- Spring Security 7 has removed deprecated DSL methods. Use the lambda DSL only.

**Next.js 16**
- With Cache Components, a component that calls `useSearchParams`, `usePathname` or `useParams` must render inside `<Suspense>`, or the build fails.
- Do not read the time (`new Date()`) or random values while prerendering.
- `next typegen` generates `PageProps`/`LayoutProps`, so `npm run typecheck` runs it first.
- `middleware.ts` is now `proxy.ts`. The route guard for `/admin-panel`, `/cart`, `/booking` and `/history` lives there and checks only whether the cookie exists. Real authorization stays on the server.
- APIs differ from older training data. Read `node_modules/next/dist/docs/` before using an unfamiliar API.

**Windows development**
- `.gitattributes` forces LF line endings. `backend/mvnw` must keep its executable bit (`git update-index --chmod=+x backend/mvnw`).
- The H2 file lock: stop the backend before opening the same database file elsewhere. In dev, use the H2 console at `/h2-console`.

## 7. Risks of the stack choice

| Risk | Impact | Mitigation |
|---|---|---|
| H2 under concurrent writes | Lock timeouts at high write rates | One instance by design (Q15). Pessimistic lock scoped to one user row during checkout. Load test in Phase 9 |
| Spring Boot 4 / Next 16 are recent majors; docs and answers online are thinner | Slower development | §6 pitfalls; read the bundled Next docs; pin versions |
| Same-origin proxy adds a hop | A little latency | Rewrites run inside the Next server; measured in Phase 9 |
| Local image storage ties the backend to one disk | No horizontal scaling | `ImageStorage` interface; Cloudinary or S3 adapter later (Q6) |
