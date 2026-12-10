# ShopFlick v2: Architecture

This is the target architecture. Each decision links to an ADR in [adr/](adr/). v1's architecture is in [existing-system/SYSTEM_DESIGN.md](existing-system/SYSTEM_DESIGN.md).

## 1. Context

```mermaid
flowchart LR
  Shopper((Shopper / Guest)) -- HTTPS --> FE
  Admin((Admin)) -- HTTPS --> FE
  subgraph Host["Docker host (docker compose)"]
    FE["frontend<br/>Next.js 16 (Node 26)<br/>:3000"]
    BE["backend<br/>Spring Boot 4.2 (Java 21)<br/>:8080 (internal only)"]
    VOL[("volume: shopflick-data<br/>/data/db  (H2 file)<br/>/data/images")]
    FE -- "rewrite /api/* → http://backend:8080/api/*" --> BE
    BE --> VOL
  end
  BE -. "MailGateway (logs)" .-> LOG[(stdout logs)]
```

- The browser talks **only to the frontend origin**. Next.js rewrites `/api/*` (including `/api/images/*`) to the backend. The auth cookie is first-party and no CORS is configured ([ADR-0002](adr/0002-auth-cookie-same-origin.md)).
- The backend port is not published in `docker compose`, only on the internal network. In dev it is reachable at `localhost:8080` for Swagger and the H2 console.
- There are no external services. Email is logged (Q3), and images are stored on the volume ([ADR-0005](adr/0005-local-image-storage.md)).

## 2. Repository layout ([ADR-0001](adr/0001-monorepo.md))

```text
shopflick-clonev2/
├── AGENTS.md  CLAUDE.md  README.md  CONTRIBUTING.md
├── .env.example                  # placeholders only
├── docker-compose.yml
├── .github/                      # CI workflow, issue + PR templates
├── docs/                         # this documentation set, ADRs, existing-system/
├── backend/
│   ├── Dockerfile  mvnw  pom.xml
│   └── src/
│       ├── main/java/com/shopflick/
│       │   ├── ShopflickApplication.java
│       │   ├── common/           # ApiException, ErrorCode, GlobalExceptionHandler, PageResponse, RequestIdFilter, Clock config
│       │   ├── config/           # SecurityConfig, JwtConfig, OpenApiConfig, AppProperties
│       │   ├── auth/             # AuthController, AuthService, User, UserRepository, JwtService, LoginAttemptService,
│       │   │                     # PasswordResetService, PasswordResetToken, AdminBootstrap, SessionCookies
│       │   ├── catalog/          # CatalogController, CatalogService, Product, Category, repositories, ProductSearchSpec, CatalogSeeder
│       │   ├── media/            # ImageController, ImageService, ImageStorage, FileSystemImageStorage, Image, ImageTypeSniffer
│       │   ├── cart/             # CartController, CartService, CartItem, CartItemRepository
│       │   ├── wishlist/         # WishlistController, WishlistService, WishlistItem, WishlistItemRepository (F13)
│       │   ├── order/            # CheckoutController, OrderController, OrderService, Order, OrderItem, OrderStatus,
│       │   │                     # OrderStatusPolicy, OrderStatusHistory, OrderNumberGenerator, PricingPolicy
│       │   ├── admin/            # AdminUserController, AdminProductController, AdminOrderController (delegate to feature services)
│       │   ├── analytics/        # AnalyticsController, AnalyticsService, AnalyticsRange, BucketFiller
│       │   └── mail/             # MailGateway, LoggingMailGateway, templates
│       ├── main/resources/
│       │   ├── application.yml  application-dev.yml  application-prod.yml
│       │   ├── db/migration/V1__…sql
│       │   └── seed/             # demo catalogue (Q7)
│       └── test/java/com/shopflick/…   # mirrors main; support/IntegrationTest, ArchitectureTest
└── frontend/
    ├── Dockerfile  package.json  next.config.ts  proxy.ts
    ├── src/
    │   ├── app/                  # routes (see UI_DESIGN.md §2)
    │   ├── components/           # layout/, home/, product/, cart/, order/, admin/, ui/
    │   ├── content/marketing.ts  # static copy (Q8)
    │   ├── lib/                  # api.ts, queries.ts, types.ts, format.ts, order-status.ts, schemas.ts
    │   └── test/                 # msw handlers, render utils, navigation mocks
    └── e2e/                      # Playwright specs
```

## 3. Backend design

### 3.1 Layering

```mermaid
flowchart TB
  C["@RestController<br/>(DTO records in/out, @Valid)"] --> S["@Service<br/>(@Transactional, business rules, ownership)"]
  S --> R["Spring Data repositories"]
  R --> DB[(H2)]
  S --> P["Policies (pure Java)<br/>PricingPolicy · OrderStatusPolicy · BucketFiller"]
  S --> G["Ports<br/>ImageStorage · MailGateway · Clock"]
```

Rules ([Principles §2.2](GOVERNING_PRINCIPLES.md#2-architecture-boundaries)), checked by `ArchitectureTest` (ArchUnit):
- Controllers depend only on services and DTOs. Services never depend on controllers.
- `@Entity` types are not referenced from `..controller..` or `..dto..` classes, and no controller method returns an entity.
- Repositories are used only by services in the same feature, or through that feature's service. `admin` controllers call feature services, never repositories.
- Pure policies (`PricingPolicy`, `OrderStatusPolicy`, `BucketFiller`) have no Spring dependencies, so unit tests are trivial.
- `Clock` is injected wherever "now" matters, so tests control time.

### 3.2 Security ([ADR-0002](adr/0002-auth-cookie-same-origin.md))

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js (proxy.ts + rewrite)
  participant F as Spring Security filter chain
  participant S as Service
  B->>N: GET /api/cart (Cookie: SHOPFLICK_SESSION, XSRF-TOKEN)
  N->>F: forward to backend:8080/api/cart (cookies, X-Forwarded-*)
  F->>F: RequestIdFilter → CookieBearerTokenResolver → JwtDecoder (HS256, exp)
  F->>F: SessionUserConverter: load user by sub; reject if missing or iat < password_changed_at
  F->>F: authorize: /api/admin/** needs ROLE_ADMIN; public list; else authenticated
  alt state-changing method
    F->>F: CSRF: header X-XSRF-TOKEN must match cookie XSRF-TOKEN
  end
  F->>S: CartService.get(currentUser)
  S-->>B: 200 JSON
```

| Concern | Decision |
|---|---|
| Public endpoints | `POST /api/auth/register`, `/login`, `/logout`, `/password-reset/**`; `GET /api/auth/me` (returns 401 when signed out); `GET /api/categories`, `/api/products/**`, `/api/images/**`; `GET /actuator/health`, `/actuator/info` |
| Authenticated | `/api/cart/**`, `/api/checkout/**`, `/api/orders/**` |
| Admin | `/api/admin/**` → `hasRole('ADMIN')` |
| Entry points | 401 and 403 are written as problem JSON (`UNAUTHENTICATED`, `FORBIDDEN`) |
| Session | Stateless (`SessionCreationPolicy.STATELESS`). The JWT is the session |
| CSRF | `CookieCsrfTokenRepository.withHttpOnlyFalse()`. The frontend `api.ts` copies `XSRF-TOKEN` into `X-XSRF-TOKEN` on non-GET requests. `login` and `register` are also protected (the token is fetched by `GET /api/auth/csrf` on first load) |
| Login lockout | `LoginAttemptService`: Caffeine cache keyed by lower-cased email, max 10,000 keys, 15 min TTL |
| Password hashing | `BCryptPasswordEncoder(10)` |
| Headers | `Content-Security-Policy` (set by Next for pages), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` |

### 3.3 Checkout transaction ([ADR-0006](adr/0006-transactional-checkout.md))

```mermaid
sequenceDiagram
  autonumber
  participant UI as /booking
  participant OC as OrderController
  participant OS as OrderService (@Transactional)
  participant DB as H2
  UI->>OC: POST /api/orders {shipping} + cookies + X-XSRF-TOKEN
  OC->>OC: @Valid ShippingRequest
  OC->>OS: placeOrder(user, shipping)
  OS->>DB: SELECT id FROM users WHERE id=? FOR UPDATE   (serialises this user's checkouts)
  OS->>DB: SELECT cart_items + products WHERE user_id=?
  alt cart empty
    OS-->>UI: 409 CART_EMPTY
  end
  OS->>OS: any archived → 409 PRODUCT_UNAVAILABLE
  loop each line (ordered by product_id to avoid deadlocks)
    OS->>DB: UPDATE products SET stock = stock - :q, version = version + 1 WHERE id=:p AND stock >= :q
    Note over OS: 0 rows updated → record shortage
  end
  alt any shortage
    OS->>OS: throw InsufficientStockException(lines) → rollback
    OS-->>UI: 409 INSUFFICIENT_STOCK {lines[]}
  end
  OS->>OS: PricingPolicy: subtotal, fee, total; deliveryDate = today(IST) + N
  OS->>DB: INSERT orders (number from sequence), order_items (snapshots), order_status_history(PENDING)
  OS->>DB: DELETE FROM cart_items WHERE user_id=?
  OS-->>OC: OrderDto
  OC-->>UI: 201 Location: /api/orders/{id}
  OS-)OS: after commit: MailGateway.orderConfirmation (logged)
```

Why this design:
- **Atomic decrement**: two buyers racing for the last unit cannot both succeed. The second update matches 0 rows.
- **User row lock**: two tabs checking out the same cart produce one order (F5-AC14). The second waits for the lock, then finds the cart empty.
- **Ordered updates** (by `product_id`): two buyers whose carts overlap lock products in the same order, so they cannot deadlock.
- **Mail after commit** (`@TransactionalEventListener(phase = AFTER_COMMIT)`): a rolled-back order never produces a confirmation.

### 3.4 Order lifecycle ([ADR-0004](adr/0004-orders-with-price-snapshot.md))

```mermaid
stateDiagram-v2
  [*] --> PENDING: checkout
  PENDING --> SHIPPED: admin
  PENDING --> IN_TRANSIT: admin (skip)
  PENDING --> DELIVERED: admin (skip)
  SHIPPED --> IN_TRANSIT: admin
  SHIPPED --> DELIVERED: admin (skip)
  IN_TRANSIT --> DELIVERED: admin
  PENDING --> CANCELLED: shopper or admin (restock)
  SHIPPED --> CANCELLED: admin (restock)
  DELIVERED --> [*]
  CANCELLED --> [*]
```

`OrderStatusPolicy.canTransition(from, to, actorRole)` is pure Java and is unit-tested for all 25 pairs × 2 roles. Every transition writes a row to `order_status_history`. The `orders.version` column (optimistic locking) makes two concurrent admin edits produce one success and one `409 CONCURRENT_UPDATE`.

### 3.5 Analytics ([ADR-0008](adr/0008-server-side-analytics.md))

`AnalyticsService` runs one `GROUP BY` query per view over `orders` / `order_items`, filtered by `created_at` within the range and `status <> 'CANCELLED'`. Buckets are computed in Asia/Kolkata with H2 date functions on `created_at` shifted by the zone offset, wrapped in a repository method so the SQL stays portable. `BucketFiller` then adds zero-value buckets so charts have no gaps. Indexes: `orders(created_at)`, `orders(status, created_at)`, `order_items(order_id)`.

### 3.6 Errors

| Exception | Status | `code` |
|---|---|---|
| `MethodArgumentNotValidException`, `ConstraintViolationException`, malformed JSON | 400 | `VALIDATION_FAILED` (+ `errors[]`) |
| Unauthenticated | 401 | `UNAUTHENTICATED` |
| Wrong email or password at sign-in | 401 | `BAD_CREDENTIALS` (one message for both cases) |
| `AccessDeniedException` | 403 | `FORBIDDEN` |
| `ApiException.notFound` (including someone else's resource) | 404 | `NOT_FOUND` |
| `ApiException.conflict` | 409 | `EMAIL_TAKEN`, `CART_ITEM_EXISTS`, `WISHLIST_FULL`, `OUT_OF_STOCK`, `INSUFFICIENT_STOCK`, `CART_EMPTY`, `PRODUCT_UNAVAILABLE`, `ORDER_NOT_CANCELLABLE`, `INVALID_STATUS_TRANSITION`, `SELF_ROLE_CHANGE`, `LAST_ADMIN`, `CONCURRENT_UPDATE` |
| `MaxUploadSizeExceededException` | 413 | `FILE_TOO_LARGE` |
| Unsupported image type | 415 | `UNSUPPORTED_MEDIA_TYPE` |
| Login lockout | 429 | `TOO_MANY_ATTEMPTS` (+ `Retry-After`) |
| `DataIntegrityViolationException` on a unique key (race) | 409 | mapped by constraint name (e.g. `uk_users_email` → `EMAIL_TAKEN`) |
| `uk_wishlist_items_user_product` on a wishlist save (race) | 204 | none: `WishlistService.save` runs without an outer transaction, catches the failed insert and answers the idempotent `204` (F13-AC2) |
| Other framework errors (no route, wrong method, wrong media type) | 404 / 405 / 406 / 415 | `NOT_FOUND`, `METHOD_NOT_ALLOWED`, `NOT_ACCEPTABLE`, `UNSUPPORTED_MEDIA_TYPE`; any other 4xx → `BAD_REQUEST` |
| `DataIntegrityViolationException` with an unknown constraint | 409 | `CONFLICT` |
| Anything else | 500 | `INTERNAL_ERROR` (no stack trace in the body; logged with `requestId`) |

## 4. Frontend design ([ADR-0007](adr/0007-frontend-data-fetching.md))

| Concern | Decision |
|---|---|
| Rendering | Server components for layout shells and static content. Client components fetch data with TanStack Query through `/api` |
| API client | `lib/api.ts`: `fetch` with `credentials: 'same-origin'`, adds `X-XSRF-TOKEN`, parses problem JSON into `ApiError {status, code, detail, errors}` |
| Query keys | `queryKeys` factory in `lib/queries.ts`: `session`, `categories`, `products(params)`, `product(id)`, `cart`, `checkoutPreview`, `wishlist(page)`, `wishlistIds`, `orders(tab)`, `order(id)`, `admin.*` |
| Invalidation | Mutations invalidate exactly the stale views: add-to-cart → `cart`, `checkoutPreview`; place order → `cart`, `orders`, `products`, `product(id)`; cancel → `orders`, `order(id)`, `products`; admin product save → `products`, `product(id)`, `categories`; wishlist save / remove → `wishlist`, `wishlistIds`; move to cart → `wishlist`, `wishlistIds`, `cart`, `checkoutPreview` |
| Session | `useSession()` = `useQuery(queryKeys.session)`. Logout and sign-in call `queryClient.clear()` (F1-AC12: whose data) |
| Route guard | `proxy.ts` sends requests without the session cookie on `/cart`, `/wishlist`, `/booking`, `/history/*` and `/admin-panel/*` to `/login?next=…`. The admin layout also checks `role === 'ADMIN'` from `useSession()` and renders "No access" otherwise. The server remains the authority |
| Forms | React Hook Form + Zod. `schemas.ts` mirrors the server's Bean Validation. Server field errors are mapped onto the form |
| Errors | Every page uses `<QueryState>`, which renders loading (skeleton), empty and error (retry) states consistently |
| Images | `next/image` with `/api/images/{id}` (same origin, no remote patterns needed). Width-based `sizes` |

## 5. API style

REST under `/api` with JSON bodies. Lists return `PageResponse<T> {items, page, size, totalItems, totalPages}`. Errors use RFC 9457. The full contract is in [API_SPEC.md](API_SPEC.md).

## 6. Data

H2 2.x in file mode, using its default mode and portable SQL. Flyway migrations V1–V8 (V9 only if Q13 = yes). Hibernate `validate`. See [DATABASE_DESIGN.md](DATABASE_DESIGN.md) and [ADR-0003](adr/0003-h2-with-flyway.md).

## 7. Deployment

```mermaid
flowchart LR
  subgraph compose["docker-compose.yml"]
    fe["frontend<br/>image: shopflick-clonev2-frontend<br/>node:26-alpine, next standalone<br/>ports: 3000:3000<br/>env: BACKEND_URL=http://backend:8080"]
    be["backend<br/>image: shopflick-clonev2-backend<br/>eclipse-temurin:21-jre-alpine, non-root<br/>expose: 8080<br/>healthcheck: /actuator/health"]
    v[("shopflick-data")]
    fe -->|depends_on: service_healthy| be
    be --- v
  end
```

| Item | Decision |
|---|---|
| Backend image | Multi-stage: `eclipse-temurin:21-jdk` builds with `./mvnw -DskipTests package`; runtime `eclipse-temurin:21-jre-alpine`; non-root user; layered jar; `JAVA_OPTS=-XX:MaxRAMPercentage=75` |
| Frontend image | Multi-stage: `node:26-alpine` `npm ci && npm run build` with `output: 'standalone'`; runtime copies `.next/standalone` + `.next/static` + `public`; non-root |
| Config | `.env` (from `.env.example`) feeds both services. Docker uses the `prod` profile with `SHOPFLICK_COOKIE_SECURE=false` for plain `http://localhost`, documented as the one local exception |
| Persistence | Named volume `shopflick-data` mounted at `/data` |
| Health | Backend healthcheck through `wget` on `/actuator/health`. The frontend starts after the backend is healthy |
| Backup | `docker compose stop backend && docker run --rm -v shopflick-data:/data -v $PWD:/backup alpine tar czf /backup/shopflick-data.tgz /data` ([DEVELOPER_GUIDE.md §8](DEVELOPER_GUIDE.md#8-operations)) |

## 8. Cross-cutting

| Concern | Approach |
|---|---|
| Time | `Clock` bean (UTC). Business dates use `ZoneId.of("Asia/Kolkata")` from `AppProperties` |
| Money | `BigDecimal`, scale 2, `RoundingMode.HALF_UP`, in `PricingPolicy` only |
| Logging | Logback; JSON encoder in `prod`; MDC `requestId`, `userId`. No bodies on `/api/auth/**` |
| Metrics | Actuator `health`, `info`, `metrics` (the last one admin-only) |
| Accessibility | [UI_DESIGN.md §6](UI_DESIGN.md#6-accessibility) |
