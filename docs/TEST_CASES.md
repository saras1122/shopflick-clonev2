# ShopFlick v2: Test Case Catalogue

Every PRD acceptance criterion maps to at least one case below. Every case names the level it runs at and the criteria it proves. When a case is implemented, its test class or spec is written in the **Impl** column, so the [parity sweep](IMPLEMENTATION_PLAN.md#phase-9-hardening-and-release-issue-10) can link it.

**Levels:** **U** unit · **I** backend integration (MockMvcTester + H2) · **K** concurrency (integration) · **C** frontend component/unit (Vitest + RTL + MSW) · **E** end-to-end (Playwright, 360 and 1280 px) · **A** accessibility (axe) · **P** performance.

**Regression tag ⟲**: the case would fail on v1's behaviour. It guards a fixed v1 defect.

| Area | IDs | Count | Phase |
|---|---|---|---|
| Foundation | TC-F0-01…12 | 12 | 1 |
| Auth | TC-AUTH-01…22 | 22 | 2 |
| Catalogue | TC-CAT-01…24 | 24 | 3 |
| Storefront UI | TC-UI-01…14 | 14 | 3 |
| Cart | TC-CART-01…20 | 20 | 4 |
| Orders (unit) | TC-ORD-U-01…12 | 12 | 5 |
| Orders | TC-ORD-01…31 | 31 | 5 |
| Admin users | TC-ADM-U-01…10 | 10 | 6 |
| Admin products | TC-ADM-P-01…18 | 18 | 6 |
| Images | TC-IMG-01…10 | 10 | 6 |
| Admin orders | TC-ADM-O-01…14 | 14 | 7 |
| Analytics | TC-ANL-01…16 | 16 | 7 |
| Password reset | TC-PWD-01…14 | 14 | 8 |
| Wishlist (F13, #59) | TC-WSH-1…17 | 17 | post-release |
| Security (cross-cutting) | TC-SEC-01…10 | 10 | 1→9 |
| Accessibility | TC-A11Y-01…06 | 6 | 3→9 |
| Performance | TC-PERF-01…05 | 5 | 9 |
| Data migration (only if Q13 = yes) | TC-MIG-* | written with T9.07 | 9 |
| **Total** | | **255** | |

---

## 1. Foundation (Phase 1)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-F0-01 | I | Signed in: `GET /api/does-not-exist` → 404 `application/problem+json` with `code=NOT_FOUND`, `requestId` | F0-AC4, ARCHITECTURE §5 | `ErrorHandlingIntegrationTest` |
| TC-F0-02 | I | Malformed JSON body → 400 `VALIDATION_FAILED`, no stack trace | F0-AC4, ARCHITECTURE §5 | `ErrorHandlingIntegrationTest` |
| TC-F0-03 | I | Incoming `X-Request-Id` is echoed; when absent, one is generated; it appears in the captured log line | F0-AC9 | `RequestIdIntegrationTest` |
| TC-F0-04 | I | `GET /actuator/health` → 200 `{"status":"UP"}` (guest sees no details) | F0-AC3 | `ActuatorIntegrationTest` |
| TC-F0-05 | I | A non-public test endpoint → 401 problem JSON for a guest (deny-by-default) | F0-AC7 | `SecurityIntegrationTest` |
| TC-F0-06 | I | `POST` without `X-XSRF-TOKEN` → 403 `FORBIDDEN` | F0-AC7 | `SecurityIntegrationTest` |
| TC-F0-06b | I | Signed in with a real session cookie: `POST` without `X-XSRF-TOKEN` or with a forged one → 403; with the cookie's token → 200 (#15) | F0-AC7 | `SecurityIntegrationTest.signedInRequestsStillNeedTheCsrfToken` |
| TC-F0-07 | I | `dev`: `/v3/api-docs` 200; `prod`: not available | F0-AC6 | `DevProfileIntegrationTest`, `ProdProfileIntegrationTest` |
| TC-F0-08 | U | ArchUnit rules pass; a deliberately bad fixture (controller returning an entity) is detected | F0-AC8 | `ArchitectureTest` |
| TC-F0-09 | I | `prod` profile fails to start without `SHOPFLICK_JWT_SECRET` or with one shorter than 32 bytes | F0-AC1, Principles 3.4 | `StartupValidationTest` |
| TC-F0-10 | E | `docker compose up`: `/` → 200, `/api/auth/csrf` through the frontend origin → 204; data survives `down`/`up` | F0-AC5 | `e2e/smoke.spec.ts` + CI `docker` job |
| TC-F0-11 | — | Gate check: a throw-away PR with a failing test shows the `backend` job red and GitHub blocks the merge; `main` rejects a direct push | F0-AC2, TEST_STRATEGY | branch protection (manual check after merge) |
| TC-F0-12 | I | Flyway applies every migration to an empty H2 database and Hibernate validates the mapped schema against it | F0-AC1, ADR-0003 | `MigrationIntegrationTest` |

## 2. Accounts and sessions (Phase 2)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-AUTH-01 | I | Register valid → 201 `UserDto` (no password fields), no session cookie set | F1-AC1, F1-AC14 | `AuthIntegrationTest` |
| TC-AUTH-02 | I ⟲ | Confirm ≠ password → 400 with `errors[confirmPassword]` | F1-AC2 | `AuthIntegrationTest` |
| TC-AUTH-03 | I | Field table: blank / 101-char name, bad email, 7-char password, 73-byte password (25 Hindi chars) → 400 per field | F1-AC1, F1-AC5 | `AuthIntegrationTest` |
| TC-AUTH-04 | I ⟲ | `"  Asha@Example.COM "` is stored as `asha@example.com`; sign-in with `ASHA@example.com` works | F1-AC3 | `AuthIntegrationTest` |
| TC-AUTH-05 | I ⟲ | Duplicate email in different case → 409 `EMAIL_TAKEN` (v1 said `"error"`) | F1-AC4 | `AuthIntegrationTest` |
| TC-AUTH-06 | K | Two simultaneous registrations with one email → exactly one 201 and one 409, no 500 | F1-AC4 | `AuthIntegrationTest` |
| TC-AUTH-07 | I | Body `role: "ADMIN"` → user saved as `GENERAL` | F1-AC6 | `AuthIntegrationTest` |
| TC-AUTH-08 | I | Login → 200; cookie `HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`; `Secure` in `prod`, not in `dev` | F1-AC8 | `AuthIntegrationTest` |
| TC-AUTH-09 | I ⟲ | Wrong password and unknown email → both 401 with identical bodies (ignoring `requestId`) | F1-AC8 | `AuthIntegrationTest` |
| TC-AUTH-10 | I | `/me` with a valid cookie → 200 user; without one → 401 | F1-AC9 | `AuthIntegrationTest` |
| TC-AUTH-11 | I ⟲ | Token 8 h + 1 s old (`MutableClock`) → 401 on `/api/cart` and `/me` (v1 let it through) | F1-AC11 | `AuthIntegrationTest` |
| TC-AUTH-12 | I ⟲ | Tampered signature, `alg: none`, garbage cookie → 401, never 500 | F1-AC11 | `AuthIntegrationTest` |
| TC-AUTH-13 | I | Token of a deleted user → 401 | F1-AC11 | `AuthIntegrationTest` |
| TC-AUTH-14 | I | Token issued before `password_changed_at` → 401 | F1-AC11 | `AuthIntegrationTest` |
| TC-AUTH-15 | I | 5 failures → 6th returns 429 + `Retry-After`; allowed again after 15 min; a success resets the count | F1-AC10 | `AuthIntegrationTest` |
| TC-AUTH-16 | U | `LoginAttemptService` stays within its maximum size; entries expire | F1-AC10 | `LoginAttemptServiceTest` |
| TC-AUTH-17 | I ⟲ | Logout → 204 and `Set-Cookie` with `Max-Age=0` and the same Path/SameSite/HttpOnly/Secure; afterwards `/me` → 401 | F1-AC12 | `AuthIntegrationTest` |
| TC-AUTH-18 | I | `AdminBootstrap`: creates the admin when the env vars are set; a second run changes nothing; nothing when unset; an existing user with that email is left unchanged (warning logged) | F1-AC13 | `AdminBootstrapIntegrationTest` |
| TC-AUTH-19 | I ⟲ | No auth or user response contains `password`, `$2a$` or a JWT pattern (reflection over DTO records + response scan) | F1-AC14 | `NoSecretsIntegrationTest` |
| TC-AUTH-20 | C | `safeNext`: `/cart` kept; `//evil.com`, `https://evil.com`, `/\evil`, empty → `/` | F1-AC15 | `safe-next.test.ts` |
| TC-AUTH-21 | C | Login form: show/hide, field errors, 401 and 429 messages, redirect to `next`. Sign-up form: client-side mismatch, server 409 under email, success toast → `/login` | F1-AC1, F1-AC2, F1-AC4, F1-AC7, F1-AC8 | `LoginForm.test.tsx`, `SignUpForm.test.tsx` |
| TC-AUTH-22 | E | Sign up → sign in → reload keeps the session → logout → Login shown → sign in as another user: no cart/orders from the first user | F1-AC7, F1-AC9, F1-AC12 | `e2e/auth.spec.ts` |

## 3. Catalogue (Phase 3)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-CAT-01 | I | `/api/categories` → 13 in v1 order; `productCount` counts active products only; `imageUrl` from the newest active product; `null` when none | F2-AC1, F2-AC2 | `CatalogIntegrationTest` |
| TC-CAT-02 | I ⟲ | Categories endpoint issues exactly one SQL statement (Hibernate statistics; v1 was N+1) | F2-AC1 | `CatalogIntegrationTest` |
| TC-CAT-03 | I | Default list: active only, newest first, `size` 24, `PageResponse` fields | F2-AC5, F2-AC7 | `CatalogIntegrationTest` |
| TC-CAT-04 | I | One and several `category` params (OR) | F2-AC3 | `CatalogIntegrationTest` |
| TC-CAT-05 | I | `price_asc`, `price_desc`, `newest`; ties ordered by id desc | F2-AC5 | `CatalogIntegrationTest` |
| TC-CAT-06 | I | `q` matches a name substring, case-insensitive | F2-AC8 | `CatalogIntegrationTest` |
| TC-CAT-07 | I | `q` matches the category slug and label | F2-AC8 | `CatalogIntegrationTest` |
| TC-CAT-08 | I ⟲ | `q` = `%`, `_`, `\` matched literally; `(` gives no error (v1 regex crashed) | F2-AC8 | `CatalogIntegrationTest` |
| TC-CAT-09 | I | Empty `q` → all active products | F2-AC8 | `CatalogIntegrationTest` |
| TC-CAT-10 | I | `q` and `category` are AND-ed | F2-AC8 | `CatalogIntegrationTest` |
| TC-CAT-11 | I | `size=101`, `page=-1`, unknown `sort`, unknown category slug → 400 | F2-AC5, F2-AC7 | `CatalogIntegrationTest` |
| TC-CAT-12 | I | Archived products are excluded from list, search, category counts and recommendations | F2-AC18 | `CatalogIntegrationTest` |
| TC-CAT-13 | I | `/api/products/{id}`: active → detail with ordered images and description; archived → 404 for guest and shopper | F2-AC12, F2-AC18 | `CatalogIntegrationTest` |
| TC-CAT-14 | I | Unknown id → 404; malformed id `abc` → 404 (not 400/500) | F2-AC19 | `CatalogIntegrationTest` |
| TC-CAT-15 | I ⟲ | Recommendations: same category, never the product itself, ≤ limit, active only | F2-AC16 | `CatalogIntegrationTest` |
| TC-CAT-16 | I | `/api/images/{id}`: bytes, content type, `Cache-Control … immutable`, `ETag`; `If-None-Match` → 304; unknown → 404 | F8-AC5 | `ImageIntegrationTest`, `ImageFormatTest` |
| TC-CAT-17 | I | Seeder: `dev` seeds the demo catalogue; a restart adds nothing; `prod` without the flag seeds nothing | F2-AC17 | `CatalogSeederIntegrationTest` |
| TC-CAT-18 | U | `LikeEscaper` escapes `%`, `_`, `\` | F2-AC8 | `CatalogRulesTest` |
| TC-CAT-19 | C | `ProductCard`: brand, name, `formatINR` price; MRP struck through only when higher; **Not Available** at stock 0 | F2-AC11 | `ProductCard.test.tsx` |
| TC-CAT-20 | C ⟲ | `ProductBrowser`: URL state (`category[]`, `sort`, `q`) read and written; "N results"; Load more appends; empty and error/retry states; filter drawer below lg; sort kept after a filter change | F2-AC3…7, F2-AC10 | `ProductBrowser.test.tsx` |
| TC-CAT-21 | C ⟲ | `SearchBox`: debounced 300 ms; `a&b` → `q=a%26b`; clearing → `/search`; keeps `category`/`sort` | F2-AC9 | `SearchBox.test.tsx` |
| TC-CAT-22 | C ⟲ | `ProductGallery`: thumbnail switches the image; zoom only with a fine pointer; lightbox on touch, Esc closes; description `"<b>x</b>"` renders literally; real description, not v1's hard-coded text | F2-AC12, F2-AC13 | `ProductView.test.tsx` (gallery) |
| TC-CAT-23 | C ⟲ | Product page: at stock 0 buttons are disabled and **Not Available** shows; delivery block text; recommended links are `/product/<id>` | F2-AC14…16 | `ProductView.test.tsx` |
| TC-CAT-24 | E | Browse journey: home → category tile → add a second category → sort price ↑ → product → recommended product → search "air" → product → Back returns to the results with `q` intact | F2-AC3…16 | `e2e/browse.spec.ts` |

## 4. Storefront UI (Phase 3)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-UI-01 | C ⟲ | Header: HOME, ORDERS, CART, SHOES; SHOES → `/product-category?category=shoes` (v1 went to the admin panel) | F3-AC1, F3-AC2 | `SiteLayout.test.tsx` |
| TC-UI-02 | C ⟲ | ADMIN link rendered only for an ADMIN session | F3-AC3 | `SiteLayout.test.tsx` |
| TC-UI-03 | C | Mobile nav: opens drawer, traps focus, Esc closes, route change closes | F3-AC4 | `SiteLayout.test.tsx` |
| TC-UI-04 | C | Footer links all resolve to existing routes; icons render | F3-AC5 | `SiteLayout.test.tsx` |
| TC-UI-05 | C | Toaster announces through `aria-live` | F3-AC6 | `SiteLayout.test.tsx` |
| TC-UI-06 | E | Unknown URL → 404 page with a link home | F3-AC7 | `e2e/browse.spec.ts`, `NotFoundView.test.tsx` |
| TC-UI-07 | C | `BannerCarousel`: 5 slides, advances every 12 s (fake timers), prev/next, keeps rotating on hover, pauses on focus, no auto-advance under reduced motion | F3-AC8 | `Home.test.tsx` |
| TC-UI-08 | C | `CategoryStrip`: categories with 0 products hidden; scroll buttons; correct links | F3-AC9 | `Home.test.tsx` |
| TC-UI-09 | C | Promo blocks and testimonials render from `content/marketing.ts` | F3-AC10 | `Home.test.tsx` |
| TC-UI-10 | C | "Top Shoes" shows at most 6 shoe cards | F3-AC11 | `Home.test.tsx` |
| TC-UI-11 | C | "What's Trending" scroller renders shoes | F3-AC12 | `Home.test.tsx` |
| TC-UI-12 | C | `useInView` animations are off under `prefers-reduced-motion` | F3-AC13 | `Home.test.tsx` |
| TC-UI-13 | U | `formatINR(1299)` → `₹1,299.00`; `formatINR(1234567.5)` → `₹12,34,567.50`; `formatINR(0)` → `₹0.00` | F3-AC14 | `format.test.ts` |
| TC-UI-14 | E | Every v1 path in [UI_DESIGN §2](UI_DESIGN.md#2-route-map) renders or redirects as specified (guests on guarded paths → login) | F3-AC15 | `e2e/browse.spec.ts` (public paths + guest redirects; signed-in pages extend it in Phases 4–8) |

## 5. Cart (Phase 4)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-CART-01 | I | Add → 201 `CartDto`, quantity 1, totals | F4-AC1 | `CartIntegrationTest.addReturnsTheCartWithServerTotals` |
| TC-CART-02 | I | Add as guest → 401 | F4-AC4 | `CartIntegrationTest.guestsAreUnauthenticated` |
| TC-CART-03 | I | Add a duplicate → 409 `CART_ITEM_EXISTS` | F4-AC3 | `CartIntegrationTest.aDuplicateIsAConflict` |
| TC-CART-04 | K | Two simultaneous adds of one product → one line; one 201 and one 409 | F4-AC3 | `CartIntegrationTest.simultaneousAddsMakeOneLine` |
| TC-CART-05 | I | Stock 0 → 409 `OUT_OF_STOCK`; archived → 404; unknown → 404 | F4-AC13 | `CartIntegrationTest.outOfStockArchivedAndUnknownProductsCannotBeAdded` |
| TC-CART-06 | I | `PATCH` within stock → 200 with updated totals | F4-AC5 | `CartIntegrationTest.quantityWithinStockUpdatesTotals` |
| TC-CART-07 | I ⟲ | `PATCH` above stock → 409 `INSUFFICIENT_STOCK` with the available count (v1 only checked in the browser) | F4-AC5 | `CartIntegrationTest.quantityAboveStockIsRefusedWithTheAvailableCount` |
| TC-CART-08 | I | `PATCH` 0, 100 or missing → 400 | F4-AC6 | `CartIntegrationTest.quantityOutsideOneToNinetyNineIs400` |
| TC-CART-09 | I | `DELETE` own line → 204; again → 404 | F4-AC7 | `CartIntegrationTest.removeOwnLineThenItIsGone` |
| TC-CART-10 | I ⟲ | Another user's line: `PATCH` and `DELETE` → 404, and the line is unchanged | F4-AC8 | `CartIntegrationTest.anotherUsersLineIsNotFoundAndUnchanged` |
| TC-CART-11 | I | `GET /api/cart`: `totalQuantity`; `subtotal` = Σ unit × qty; `lineTotal` per line | F4-AC9 | `CartIntegrationTest.quantityWithinStockUpdatesTotals` |
| TC-CART-12 | I | Stock dropped below a line's quantity → `available=false` + `availableStock`; archived → `available=false` | F4-AC14 | `CartIntegrationTest.linesShowWhenStockFellOrTheProductWasArchived` |
| TC-CART-13 | U | `CartService` rules with mocked repositories (product checks, quantity bounds, ownership) | F4-AC3…8 | `CartRulesTest` |
| TC-CART-14 | C ⟲ | `useAddToCart`: success toast + cart invalidated, no thrown error (v1 `TypeError`); 401 toast with a login link carrying `next`; 409 "Already in your cart" | F4-AC1, F4-AC3, F4-AC4 | `CartActions.test.tsx` (Add to Cart) |
| TC-CART-15 | C ⟲ | **Buy**: success → `/cart`; 409 exists → `/cart` without an error toast; other errors → toast, no navigation | F4-AC2 | `CartActions.test.tsx` (Buy) |
| TC-CART-16 | C | Stepper: − disabled at 1, + disabled at stock, both disabled while pending; warnings shown | F4-AC5, F4-AC6, F4-AC14 | `CartView.test.tsx` (cart line stepper) |
| TC-CART-17 | C ⟲ | Summary button reads **Proceed to checkout**; disabled when the cart is empty or a line is unavailable | F4-AC10 | `CartView.test.tsx` (cart summary) |
| TC-CART-18 | C ⟲ | Cart page: skeleton while loading (v1 never showed it), empty state, error + retry | F4-AC11 | `CartView.test.tsx` (cart page states) |
| TC-CART-19 | C | `CartBadge`: total quantity; hidden at 0 and for guests; updates after a mutation | F4-AC12 | `CartBadge.test.tsx` |
| TC-CART-20 | E | Guest adds → toast + login link → login returns to the page → add 2 products → + to the stock limit → − → remove → badge follows → logout hides the badge | F4-AC1…12 | `e2e/cart.spec.ts` |

## 6. Checkout and orders (Phase 5)

### 6.1 Unit

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-ORD-U-01 | U | `PricingPolicy`: subtotal = Σ unit × qty, scale 2, HALF_UP | F5-AC1 | `OrderRulesTest.subtotalIsTheSumOfLineTotalsAtScaleTwo` |
| TC-ORD-U-02 | U | Fee from config (100; 0 allowed) and its label | F5-AC1 | `OrderRulesTest.feeComesFromConfigurationAndMayBeZero` |
| TC-ORD-U-03 | U | Total = subtotal + fee | F5-AC1 | `OrderRulesTest.feeComesFromConfigurationAndMayBeZero` |
| TC-ORD-U-04 | U | Large prices × quantities do not overflow | F5-AC12 | `OrderRulesTest.largeAmountsDoNotOverflow` |
| TC-ORD-U-05 | U | Money comparisons use `compareTo` (`1299` equals `1299.00`) | F5-AC12 | `OrderRulesTest.moneyIsComparedByValue` |
| TC-ORD-U-06 | U | `DeliveryEstimator`: `2026-12-09T18:29Z` (23:59 IST) + 5 → `2026-12-14`; `18:31Z` (00:01 IST) → `2026-12-15` | F5-AC2 | `OrderRulesTest.deliveryDateUsesTheIndianDate` |
| TC-ORD-U-07 | U | `OrderNumberGenerator`: `SF-2026-000001`; year from the IST date | F5-AC12 | `OrderRulesTest.orderNumbersCarryTheIndianYearAndSixDigits` |
| TC-ORD-U-08 | U | `OrderStatusPolicy` (shopper): only PENDING → CANCELLED | F6-AC6 | `OrderRulesTest.shoppersCanOnlyCancelPendingOrders` |
| TC-ORD-U-09 | U | `OrderStatusPolicy` (admin): forward moves including skips allowed; backward moves rejected | F9-AC5 | `OrderRulesTest.adminsMoveForwardWithSkipsAndCancelUntilShipped` |
| TC-ORD-U-10 | U | All 25 status pairs × 2 actors as a table; DELIVERED and CANCELLED are final | F9-AC5 | `OrderRulesTest.adminsMoveForward…`, `finalStatesAndTheSystemActorAllowNothing` |
| TC-ORD-U-11 | U | `placeOrder` with mocks: the shortage list includes **every** short line, not just the first | F5-AC5 | `OrderRulesTest.theShortageListNamesEveryShortLine` |
| TC-ORD-U-12 | U | `OrderConfirmationListener` calls `MailGateway` with the order number and total | F5-AC13 | `OrderRulesTest.theConfirmationCarriesTheNumberAndTotal` |

### 6.2 Integration, concurrency, component, E2E

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-ORD-01 | I ⟲ | Preview: items, itemCount, subtotal, fee 100 labelled "Tax", total, `estimatedDelivery` (not a fixed date), store contact | F5-AC1…3 | `OrderIntegrationTest.previewPricesTheCartOnTheServer` |
| TC-ORD-02 | I | Place order → 201 + `Location`; status PENDING; number format; item snapshots | F5-AC9, F5-AC10, F5-AC12 | `OrderIntegrationTest.placingAnOrderSnapshotsItAndStartsPending` |
| TC-ORD-03 | I | Shipping table: mobile with 9 digits or letters, pincode `012345` or 5 digits, bad email, blank fields, 501-char address → 400 per field | F5-AC4 | `OrderIntegrationTest.badShippingFieldsAreNamed`, `anOverlongAddressAndAMissingShippingAreRefused` |
| TC-ORD-04 | I ⟲ | Pincode `110001` and mobile `0987654321` are stored as exact strings (v1 stored numbers) | F5-AC4 | `OrderIntegrationTest.mobileAndPincodeAreStoredAsExactStrings` |
| TC-ORD-05 | I ⟲ | **Only the buyer's cart is emptied**: user B's cart is intact (v1 deleted every cart) | F5-AC6 | `OrderIntegrationTest.onlyTheBuyersCartIsEmptied` |
| TC-ORD-06 | I | Stock is decremented by each line's quantity | F5-AC7 | `OrderIntegrationTest.placingAnOrderSnapshotsItAndStartsPending` |
| TC-ORD-07 | I ⟲ | Stock 1, quantity 1 → stock 0 (v1 never reached 0) | F5-AC7 | `OrderIntegrationTest.theLastUnitCanBeBought` |
| TC-ORD-08 | I ⟲ | Any short line → 409 `INSUFFICIENT_STOCK` with `lines`; no stock changed, no order created, cart intact (v1 ordered partially) | F5-AC5 | `OrderIntegrationTest.anyShortLineRefusesTheWholeOrder` |
| TC-ORD-09 | I ⟲ | Empty cart → 409 `CART_EMPTY` (v1 reported success) | F5-AC11 | `OrderIntegrationTest.anEmptyCartIsAConflict` |
| TC-ORD-10 | I | A line with an archived product → 409 `PRODUCT_UNAVAILABLE` | F5-AC15 | `OrderIntegrationTest.anArchivedProductBlocksCheckout` |
| TC-ORD-11 | I ⟲ | `userId`, prices and `status` in the body are ignored: the order belongs to the session user, with server prices | F5-AC8 | `OrderIntegrationTest.theBodyCannotChooseTheUserPricesOrStatus` |
| TC-ORD-12 | I | O1–O5 as a guest → 401 | F5-AC16 | `OrderIntegrationTest.guestsAreUnauthenticatedEverywhere` |
| TC-ORD-13 | K | Two simultaneous checkouts by one user → 1 order; the other gets 409 `CART_EMPTY`; stock decremented once | F5-AC14 | `OrderConcurrencyTest.oneShopperCheckingOutTwiceGetsOneOrder` |
| TC-ORD-14 | K ⟲ | Two users race for the last unit → one 201, one 409; stock is 0, never negative | F5-AC7 | `OrderConcurrencyTest.twoShoppersRacingForTheLastUnit` |
| TC-ORD-15 | K | Overlapping carts (A: p1, p2; B: p2, p1) checked out in parallel, 20 rounds → no deadlock or timeout | F5-AC7 | `OrderConcurrencyTest.overlappingCartsNeverDeadlock` |
| TC-ORD-16 | I | Failure injected after the decrement → rollback, stock unchanged, no order | F5-AC7 | `OrderRollbackIntegrationTest.aFailureAfterTakingStockRollsEverythingBack` |
| TC-ORD-17 | I | Mail is not sent for a rolled-back order, and sent exactly once after a commit | F5-AC13 | `OrderRollbackIntegrationTest` (both tests) |
| TC-ORD-18 | I | `GET /api/orders?tab=` `open`, `delivered` or `cancelled` filters correctly; newest first; size 10 | F6-AC1, F6-AC2, F6-AC8 | `OrderIntegrationTest.tabsFilterAndListNewestFirstTenAtATime`, `listParametersAreValidated`, `ordersPreviewTheirFirstTwoItems` |
| TC-ORD-19 | I | `GET /api/orders/{id}`: own → detail with history; someone else's → 404 | F6-AC7 | `OrderIntegrationTest.ownOrdersHaveDetailsOthersAreNotFound` |
| TC-ORD-20 | I ⟲ | Changing a product's price after ordering does not change the order's amounts | F6-AC5 | `OrderIntegrationTest.laterPriceChangesDoNotTouchPlacedOrders` |
| TC-ORD-21 | I | Cancel PENDING → 200 CANCELLED; stock restored; history row with actor SHOPPER | F6-AC6 | `OrderIntegrationTest.cancellingAPendingOrderRestoresStock` |
| TC-ORD-22 | I | Cancel SHIPPED, DELIVERED or CANCELLED → 409 `ORDER_NOT_CANCELLABLE` | F6-AC6 | `OrderIntegrationTest.onlyPendingOrdersCanBeCancelled` |
| TC-ORD-23 | I | Cancel someone else's order → 404 | F6-AC6 | `OrderIntegrationTest.someoneElsesOrderCannotBeCancelled` |
| TC-ORD-24 | C ⟲ | `ShippingForm`: client validation mirrors the server; server field errors mapped; submit disabled while pending; button reads **Place order** | F5-AC4 | `Checkout.test.tsx` (shipping form) |
| TC-ORD-25 | C | `CheckoutSummary` shows the preview amounts, fee label and formatted "Delivered by" date | F5-AC1, F5-AC2 | `Checkout.test.tsx` (checkout summary) |
| TC-ORD-26 | C | A 409 shortage shows an alert listing the lines, with a "Review cart" link | F5-AC5 | `Checkout.test.tsx` (stock problems) |
| TC-ORD-27 | C ⟲ | `OrderCard`: first 2 items, "+N more", totals, real order number (not "841"), progress for open orders, Cancelled badge | F6-AC3, F6-AC4 | `Orders.test.tsx` (OrderCard) |
| TC-ORD-28 | C | Order detail: timeline; Cancel shown only when cancellable; confirm dialog; `?placed=1` banner | F5-AC10, F6-AC6, F6-AC7 | `Orders.test.tsx` (order detail) |
| TC-ORD-29 | C | History: `/history` redirects to `/history/shipped`; tab links; Load more | F6-AC1, F6-AC2, F6-AC8 | `Orders.test.tsx` (order history) |
| TC-ORD-30 | E | Add 2 items → `/booking` → invalid pincode error → fix → Place order → confirmation with number → product page shows the lower stock → badge empty → On Shipping lists the order → cancel → Cancelled tab → stock restored | F5-AC1…14, F6-AC1…7 | `e2e/orders.spec.ts` |
| TC-ORD-31 | E | Guest opens `/booking` → `/login?next=/booking` → after sign-in, back on `/booking` | F5-AC16 | `e2e/orders.spec.ts` |

## 7. Administration (Phases 6–7)

### 7.1 Users

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-ADM-U-01 | I ⟲ | `GET /api/admin/users`: guest 401, shopper 403, admin 200 (v1: any cookie) | F7-AC1 | `AdminSecurityIntegrationTest` (every `/api/admin/**` route, from the mappings) |
| TC-ADM-U-02 | I | 20 per page, newest first; search by name and by email | F7-AC6 | `AdminUserIntegrationTest.listsTwentyNewestFirst`, `searchesNameAndEmailIgnoringCase` |
| TC-ADM-U-03 | I ⟲ | No password hash in the response | F1-AC14 | `AdminUserIntegrationTest.neverReturnsPasswordHashes` |
| TC-ADM-U-04 | I | GENERAL → ADMIN → 200; that user's next request already has admin access | F7-AC5 | `AdminUserIntegrationTest.aPromotionAppliesOnTheNextRequest` |
| TC-ADM-U-05 | I | Changing your own role → 409 `SELF_ROLE_CHANGE` | F7-AC5 | `AdminUserIntegrationTest.adminsCannotChangeTheirOwnRole`, `RoleChangePolicyTest` |
| TC-ADM-U-06 | I | Demoting the last admin → 409 `LAST_ADMIN`; with 2 admins, demoting one works | F7-AC5 | `AdminUserIntegrationTest.theLastAdminStays`, `AdminConcurrencyTest.twoAdminsDemotingEachOtherLeaveOneAdmin`, `RoleChangePolicyTest` |
| TC-ADM-U-07 | I | Invalid role → 400; unknown user → 404 | F7-AC5 | `AdminUserIntegrationTest.badRolesAndUnknownUsers` |
| TC-ADM-U-08 | C ⟲ | Admin layout: shopper sees "No access"; admin sees sidebar with name and ADMIN; `/admin-panel` → `all-users`; deep link `/admin-panel/profit` renders (v1 always redirected) | F7-AC2 | `AdminShell.test.tsx` (deep link to `/admin-panel/profit`) |
| TC-ADM-U-09 | C | Users table columns; date shown as `9 December 2026`; role dialog confirm → mutation → row updates | F7-AC4 | `AllUsers.test.tsx` |
| TC-ADM-U-10 | E | Admin promotes a shopper → the shopper reloads and sees ADMIN; drawer works at 360 px | F7-AC3…5 | `e2e/admin-users.spec.ts` |

### 7.2 Products

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-ADM-P-01 | I ⟲ | P1–P6: guest 401, shopper 403 (v1: permission check never awaited) | F7-AC1 | `AdminSecurityIntegrationTest` |
| TC-ADM-P-02 | I | Create valid → 201 with images in the given order | F8-AC2 | `AdminProductIntegrationTest.createsAProductWithImagesInOrder` |
| TC-ADM-P-03 | I | Selling price > MRP → 400 (the DB check holds too) | F8-AC2 | `AdminProductIntegrationTest.sellingPriceAboveMrpIsRejected` |
| TC-ADM-P-04 | I | Unknown category slug → 400 | F8-AC2 | `AdminProductIntegrationTest.anUnknownCategoryIsAFieldError` |
| TC-ADM-P-05 | I | Field table: name blank/201 chars, brand blank, 0 or 9 images, negative price, stock -1 or 1.5, description 4001 chars → 400 | F8-AC2, F8-AC10 | `AdminProductIntegrationTest.badFieldsAreNamed` (15 cases), `missingFieldsAreNamed` |
| TC-ADM-P-06 | I | An unknown image id → 404 | F8-AC2 | `AdminProductIntegrationTest.imagesMustExistAndNotRepeat` |
| TC-ADM-P-07 | I ⟲ | Mass assignment: `id`, `archived`, `createdAt` in the body are ignored | F8-AC2 | `AdminProductIntegrationTest.onlyWhitelistedFieldsBind` |
| TC-ADM-P-08 | I | Update → 200; a stale `version` → 409 `CONCURRENT_UPDATE` | F8-AC3 | `AdminProductIntegrationTest.updatesWithTheCurrentVersionOnly`, `aCheckoutTakingStockAlsoMakesAnOpenFormStale` |
| TC-ADM-P-09 | K | Two admins update one product at once → one 200, one 409 | F8-AC3 | `AdminConcurrencyTest.twoAdminsSavingOneProductGetOneSuccessAndOneConflict` |
| TC-ADM-P-10 | I | Update an unknown product → 404 | F8-AC3 | `AdminProductIntegrationTest.unknownProductsAre404` |
| TC-ADM-P-11 | I | Archive → hidden from C1/C2/C4, and C3 → 404 for shoppers; unarchive restores it | F8-AC9 | `AdminProductIntegrationTest.archivingHidesFromTheShopAndUnarchivingRestores` |
| TC-ADM-P-12 | I | An archived product still appears in existing order details | F8-AC9 | `AdminProductIntegrationTest.ordersStillShowArchivedProducts` |
| TC-ADM-P-13 | I | P1 lists archived products with the flag; filters `q`, `category`, `archived` | F8-AC1 | `AdminProductIntegrationTest.listsEverythingWithFilters` |
| TC-ADM-P-14 | C | `ProductForm` validation mirrors the server; server errors mapped to fields | F8-AC10 | `ProductForm.test.tsx` › ProductForm |
| TC-ADM-P-15 | C ⟲ | `ImagePicker`: choosing 3 files at once uploads all 3; choosing 10 keeps 8 and names the 2 skipped; wrong type/size gets a per-file message; remove works; first image is the thumbnail | F8-AC6 | `ProductForm.test.tsx` › ImagePicker |
| TC-ADM-P-16 | C ⟲ | Thumbnail click opens the lightbox (v1's `DisplayImage` was empty); Esc closes; focus returns | F8-AC7 | `ProductForm.test.tsx` › image preview |
| TC-ADM-P-17 | C | After a save, product queries are invalidated (spy) | F8-AC8 | `ProductForm.test.tsx` › useSaveProduct |
| TC-ADM-P-18 | E | Create a product with 2 images → it shows in its category and in search → edit the price → the shop shows the new price → archive → gone from the shop | F8-AC1…9 | `e2e/admin-products.spec.ts` |

### 7.3 Images

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-IMG-01 | I | Upload a valid JPEG, PNG and WebP → 201 `{id, url, contentType, sizeBytes}` | F8-AC4 | `AdminImageIntegrationTest.acceptsJpegPngAndWebp` |
| TC-IMG-02 | I | A text file named `.jpg` → 415 | F8-AC4 | `AdminImageIntegrationTest.textNamedJpgIsRejected` |
| TC-IMG-03 | I | GIF and SVG → 415 | F8-AC4 | `AdminImageIntegrationTest.gifAndSvgAreRejected` |
| TC-IMG-04 | I | Over 5 MB → 413 `FILE_TOO_LARGE` problem JSON | F8-AC4 | `AdminImageIntegrationTest.overFiveMegabytesIs413` |
| TC-IMG-05 | I | No file → 400 | F8-AC4 | `AdminImageIntegrationTest.aMissingFileIs400` |
| TC-IMG-06 | I ⟲ | Guest 401, shopper 403 (v1 allowed anonymous uploads through the unsigned preset) | F7-AC1 | `AdminSecurityIntegrationTest` |
| TC-IMG-07 | U | `ImageTypeSniffer` magic-byte table (JPEG `FFD8FF`, PNG `89504E47`, WebP `RIFF…WEBP`) | F8-AC4 | `ImageFormatTest` |
| TC-IMG-08 | U | `FileSystemImageStorage`: the key is generated, never derived from the file name; `../../x` cannot escape the folder | F8-AC4 | `ImageFormatTest.storageKeysCannotLeaveTheRoot`, `ImageIntegrationTest.storageKeysAreServerGenerated` |
| TC-IMG-09 | I | Cleanup: unused images older than 24 h are deleted (file + row); images used by products or order items, and anything newer, are kept | T6.07 | `OrphanImageCleanupTest` |
| TC-IMG-10 | I | Served with the stored content type and `X-Content-Type-Options: nosniff` | F8-AC5 | `AdminImageIntegrationTest.uploadsAreServedWithTheirTypeAndNosniff` |

### 7.4 Orders

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-ADM-O-01 | I ⟲ | R1–R3: guest 401, shopper 403 (v1 `adminOrder` was public) | F7-AC1 | `AdminSecurityIntegrationTest` (generated from every `/api/admin/**` route) |
| TC-ADM-O-02 | I | Newest first, 20 per page, with customer, city, pincode, item count, total | F9-AC1 | `AdminOrderIntegrationTest` |
| TC-ADM-O-03 | I | Filter by one or several statuses | F9-AC2 | `AdminOrderIntegrationTest` |
| TC-ADM-O-04 | I | Search by order number and by customer email | F9-AC2 | `AdminOrderIntegrationTest` |
| TC-ADM-O-05 | I | Detail includes items, shipping details and history | F9-AC3 | `AdminOrderIntegrationTest` |
| TC-ADM-O-06 | I | PENDING → SHIPPED → 200; history row with actor ADMIN and the admin's id | F9-AC4, F9-AC6 | `AdminOrderIntegrationTest` |
| TC-ADM-O-07 | I | Skipping PENDING → DELIVERED is allowed | F9-AC5 | `AdminOrderIntegrationTest` |
| TC-ADM-O-08 | I ⟲ | DELIVERED → SHIPPED and CANCELLED → PENDING → 409 `INVALID_STATUS_TRANSITION` (v1 allowed any value) | F9-AC5 | `AdminOrderIntegrationTest` |
| TC-ADM-O-09 | I | Admin cancels a SHIPPED order → CANCELLED, stock restored | F9-AC6 | `AdminOrderIntegrationTest` |
| TC-ADM-O-10 | I | A stale `version` → 409 `CONCURRENT_UPDATE` | F9-AC4 | `AdminOrderIntegrationTest` |
| TC-ADM-O-11 | I | A status change moves the order between the shopper's tabs | F6-AC1 | `AdminOrderIntegrationTest` |
| TC-ADM-O-12 | C ⟲ | The status dialog offers only allowed targets; saving refreshes the table (v1 did not refetch) | F9-AC4, F9-AC5 | `AdminOrders.test.tsx` |
| TC-ADM-O-13 | C | When the last row of a filtered last page changes status, the table steps back a page | F9-AC1 | `AdminOrders.test.tsx` |
| TC-ADM-O-15 | I, C | `sort=oldest` lists oldest first, `newest` matches the default, other values → 400, shoppers → 403; the "Sort by date" select keeps `sort=oldest` in the URL and sends it | F9-AC7 | `AdminOrderIntegrationTest`, `AdminOrders.test.tsx` |
| TC-ADM-O-14 | E | Admin ships then delivers an order → the shopper sees it under Delivered with the progress complete | F9-AC4, F6-AC1, F6-AC4 | `e2e/admin-orders.spec.ts` |

### 7.5 Analytics

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-ANL-01 | I | N1–N4: guest 401, shopper 403 | F10-AC7, F7-AC1 | `AdminSecurityIntegrationTest` (generated from every `/api/admin/**` route) |
| TC-ANL-02 | I | Unknown `range` → 400 | F10-AC2 | `AnalyticsIntegrationTest` |
| TC-ANL-03 | I ⟲ | Sales `7d`: exactly 7 daily buckets ending today (IST), zeros filled (v1 showed all dates) | F10-AC2, F10-AC3 | `AnalyticsIntegrationTest` |
| TC-ANL-04 | I ⟲ | Sales `30d`: 30 buckets of real data (v1 showed dummy data) | F10-AC2 | `AnalyticsIntegrationTest` |
| TC-ANL-05 | I ⟲ | Sales `12m`: 12 monthly `YYYY-MM` buckets of real data | F10-AC2 | `AnalyticsIntegrationTest` |
| TC-ANL-06 | I ⟲ | Sales `5y`: 5 yearly buckets of real data | F10-AC2 | `AnalyticsIntegrationTest` |
| TC-ANL-07 | I | Cancelled orders are excluded from all four views | F10-AC3 | `AnalyticsIntegrationTest` |
| TC-ANL-08 | I | Sales `units` = Σ `item_count` | F10-AC3 | `AnalyticsIntegrationTest` |
| TC-ANL-09 | I | IST edge: an order at `18:29Z` counts on that IST day; `18:31Z` on the next | F10-AC2 | `AnalyticsIntegrationTest` |
| TC-ANL-10 | I | Cities: `"Pune"` and `" pune "` merge; top 10 + "Other" | F10-AC4 | `AnalyticsIntegrationTest` |
| TC-ANL-11 | I ⟲ | Categories: units from item snapshots; a later change of the product's category does not move past sales | F10-AC5 | `AnalyticsIntegrationTest` |
| TC-ANL-12 | I ⟲ | Revenue = Σ subtotal (fee excluded); later price changes do not alter it; each line counted once (v1 double-counted the first line of a day and ignored quantity) | F10-AC6 | `AnalyticsIntegrationTest` |
| TC-ANL-13 | U | `BucketFiller` fills gaps and orders the labels | F10-AC2 | `BucketFillerTest` |
| TC-ANL-14 | C | `AnalyticsView`: switching the range refetches; pie, bar and table render; the empty state reads "No orders in this period" | F10-AC7 | `AnalyticsView.test.tsx` |
| TC-ANL-15 | P | With 10,000 orders, each endpoint p95 < 500 ms | F10-AC8 | `AnalyticsPerformanceTest` (10,000 orders, p95 < 500 ms) |
| TC-ANL-16 | E | After orders are placed, the 4 analytics pages at v1 paths show the data, with the labels from F10-AC1 | F10-AC1 | `e2e/admin-orders.spec.ts` |

## 8. Password reset (Phase 8)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-PWD-01 | I | Request for an existing email → 202; the captured mail holds the link | F11-AC1, F11-AC2 | `PasswordResetIntegrationTest` |
| TC-PWD-02 | I | Request for an unknown email → 202 with an identical body; no mail | F11-AC1 | `PasswordResetIntegrationTest` |
| TC-PWD-03 | I | The DB stores a 64-hex hash, never the raw token | F11-AC2 | `PasswordResetIntegrationTest` |
| TC-PWD-04 | I | The raw token is ≥ 256 bits, base64url | F11-AC2 | `PasswordResetIntegrationTest` |
| TC-PWD-05 | I | Confirm → 204; old password fails, new one works; `used_at` set | F11-AC3 | `PasswordResetIntegrationTest` |
| TC-PWD-06 | I | A token used twice → 400 `INVALID_RESET_TOKEN` | F11-AC4 | `PasswordResetIntegrationTest` |
| TC-PWD-07 | I | Expired token (clock + 31 min) → 400 | F11-AC4 | `PasswordResetIntegrationTest` |
| TC-PWD-08 | I | Unknown token → 400 | F11-AC4 | `PasswordResetIntegrationTest` |
| TC-PWD-09 | I | A new request invalidates the earlier unused token | F11-AC5 | `PasswordResetIntegrationTest` |
| TC-PWD-10 | I | A session issued before the reset → 401 afterwards | F11-AC6 | `PasswordResetIntegrationTest` |
| TC-PWD-11 | I | The 4th request in an hour → 202, but no mail | F11-AC7 | `PasswordResetIntegrationTest` |
| TC-PWD-12 | I | Confirm with mismatched or short password → 400 | F11-AC3 | `PasswordResetIntegrationTest` |
| TC-PWD-13 | C ⟲ | Forgot page shows the same message for any email; reset page shows an invalid-token state with a link; success → `/login` with a toast; the login page links to `/forgot-password` (v1 page was empty) | F11-AC1, F11-AC3, F11-AC4, F11-AC8 | `PasswordReset.test.tsx` |
| TC-PWD-14 | E | Forgot → read the link from the capturing gateway → reset → sign in with the new password | F11-AC1…6 | `e2e/password-reset.spec.ts` (mail read from `/api/test/mail`, profile `e2e`) |

## 8a. Wishlist (F13, issue #59)

| ID | Lvl | Case | AC | Impl |
|---|---|---|---|---|
| TC-WSH-1 | I | W3 saves → 204, then W1 lists it (200) with live prices, `savedAt`, `available`; archived → `available=false`; newest first, paged | F13-AC1, F13-AC6 | `WishlistControllerTest.saveThenListShowsTheItemWithLivePrices`, `WishlistControllerTest.listIsNewestFirstAndPaged` |
| TC-WSH-2 | I | W3 twice → 204 both times, one row | F13-AC2 | `WishlistControllerTest.savingTwiceKeepsOneRow` |
| TC-WSH-3 | I | W3 archived / unknown / malformed id → 404; out of stock → 204 | F13-AC3 | `WishlistControllerTest.archivedUnknownAndMalformedProductsAreNotFoundButOutOfStockCanBeSaved` |
| TC-WSH-4 | I | The 101st save → 409 `WISHLIST_FULL`; re-saving a saved product at the cap is still 204 | F13-AC4 | `WishlistControllerTest.theHundredFirstSaveIsAConflict` |
| TC-WSH-5 | I | W1 `size=101`, `size=0`, `page=-1`, `size=abc` → 400 | F13-AC6 | `WishlistControllerTest.pageOrSizeOutOfRangeIs400` |
| TC-WSH-6 | I | Every endpoint as a guest → 401; W3/W4/W5 without CSRF → 403 | F13-AC5, F13-AC11 | `WishlistControllerTest.guestsAreUnauthenticatedAndWritesNeedTheCsrfToken`, `SecurityMatrixIntegrationTest` |
| TC-WSH-7 | I | W4/W5 on another user's saved product → 404, their row untouched; own remove → 204, again → 404 | F13-AC11 | `WishlistControllerTest.anotherUsersSavedProductIsNotFoundAndUntouched`, `WishlistControllerTest.removeOwnItemThenItIsGone` |
| TC-WSH-8 | I | W5 → 200 `CartDto` with one unit; the item is gone from W1; stock unchanged | F13-AC9 | `WishlistControllerTest.moveAddsOneUnitAndRemovesTheItem` |
| TC-WSH-9 | I | W5 when already in the cart → 200, item removed, cart quantity unchanged | F13-AC9 | `WishlistControllerTest.moveOfAProductAlreadyInTheCartKeepsTheQuantity` |
| TC-WSH-10 | I | W5 stock 0 → 409 `OUT_OF_STOCK`; archived → 404; both items kept, cart empty | F13-AC10 | `WishlistControllerTest.moveOutOfStockOrArchivedKeepsTheItem` |
| TC-WSH-11 | I | W2 returns this user's ids, newest first | F13-AC7 | `WishlistControllerTest.idsListsTheSavedProducts` |
| TC-WSH-12 | U | `WishlistService`: the cap, the move orchestration (contains → add → delete), already-in-cart, failed add keeps the item, the duplicate-key race resolves to idempotent, malformed ids | F13-AC2, F13-AC4, F13-AC9, F13-AC10, F13-AC11 | `WishlistServiceTest` |
| TC-WSH-13 | K | Four simultaneous saves of one product → all 204, one row, no 500 | F13-AC2 | `WishlistConcurrencyTest` |
| TC-WSH-14 | C | `WishlistButton`: toggles `aria-pressed`, toasts "Saved to wishlist" / "Removed from wishlist", disabled while pending; full → "Your wishlist is full (100 items)"; a guest sees "Please log in" with a link carrying `next`; a sibling of the image link on all four card variants | F13-AC1, F13-AC4, F13-AC5 | `WishlistButton.test.tsx` |
| TC-WSH-15 | C | `WishlistView`: skeleton, rows (brand, name, price), empty state with a shop link, error + Retry, signed-out prompt, Remove, `?page=` paging and going back one page after the last item on a page is removed | F13-AC6, F13-AC8 | `WishlistView.test.tsx` (Wishlist page states) |
| TC-WSH-16 | C | Move to cart disabled for unavailable and out-of-stock items (reason shown); an enabled move is `aria-busy`, updates the cart badge, removes the row and toasts; a refused move shows the server's message | F13-AC9, F13-AC10 | `WishlistView.test.tsx` (Move to cart) |
| TC-WSH-17 | C | `proxy.ts` sends cookie-less `/wishlist` to `/login?next=/wishlist`; signed-in users get the Wishlist link in the header and the mobile drawer, guests do not; logout drops the wishlist caches | F13-AC12 | `proxy.test.ts`, `WishlistLink.test.tsx` |

## 9. Cross-cutting

### 9.1 Security

| ID | Lvl | Case | Ref | Impl |
|---|---|---|---|---|
| TC-SEC-01 | I ⟲ | Authorization matrix: every route × {guest, shopper, admin} gives the expected status (generated from the handler mappings; an unknown route fails the test) | Principles 3.1 | `SecurityMatrixIntegrationTest` (every route classified; guest/shopper/admin), `AdminSecurityIntegrationTest` |
| TC-SEC-02 | I ⟲ | No response from any integration test contains `password`, `$2a$` or a JWT (global result handler) | F1-AC14 | `NoSecretsIntegrationTest` |
| TC-SEC-03 | I | API responses carry `nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy`; pages carry CSP (checked in E2E) | PRD §6 | `SecurityIntegrationTest` (API), `e2e/a11y-sweep.spec.ts` (page CSP and headers) |
| TC-SEC-04 | I | Every state-changing route requires CSRF (generated from the route list) | ADR-0002 | `SecurityMatrixIntegrationTest` |
| TC-SEC-05 | I | Unknown JSON properties never reach entities (`role`, `id`, `userId`, `status`, `version` tried on every write endpoint) | Principles 3.5 | `SecurityMatrixIntegrationTest` |
| TC-SEC-06 | I | A 500 body has no stack trace or exception class name | F0-AC4 | `ErrorHandlingIntegrationTest` |
| TC-SEC-07 | I ⟲ | Logs of the auth flows contain no password, JWT or reset token outside the `MAIL` logger (v1 logged the typed password) | Principles 3.6 | `SecurityMatrixIntegrationTest` |
| TC-SEC-08 | I ⟲ | No route lets a client set stock directly (v1 `/updateCoun`) | P-76 | `SecurityMatrixIntegrationTest` |
| TC-SEC-09 | E | In the Docker `prod` profile the session cookie is HttpOnly and SameSite=Lax, and Secure when `SHOPFLICK_COOKIE_SECURE=true` | F1-AC8 | `e2e/a11y-sweep.spec.ts` |
| TC-SEC-10 | I | `q` over 100 characters → 400 | Principles 3.7 | `CatalogIntegrationTest` |

### 9.2 Accessibility

| ID | Lvl | Case | Ref | Impl |
|---|---|---|---|---|
| TC-A11Y-01 | A | Home, shop, search, product: no serious or critical axe violations | NFR | `e2e/a11y-sweep.spec.ts` |
| TC-A11Y-02 | A | Cart, checkout, history, order detail | NFR | `e2e/a11y-sweep.spec.ts` |
| TC-A11Y-03 | A | Login, sign-up, forgot and reset password | NFR | `e2e/a11y-sweep.spec.ts` |
| TC-A11Y-04 | A | Admin pages (users, products with form open, orders, analytics) | NFR | `e2e/a11y-sweep.spec.ts` |
| TC-A11Y-05 | E | Keyboard-only checkout: every step reachable, focus visible, dialogs trap and return focus | NFR | `e2e/a11y-sweep.spec.ts` (keyboard-only checkout) |
| TC-A11Y-06 | — | Manual NVDA pass on sign-in, add to cart, checkout and order history (recorded in the PR) | NFR | Manual, owner ([RELEASE_READINESS](RELEASE_READINESS.md)) |

### 9.3 Performance

| ID | Lvl | Case | Target | Impl |
|---|---|---|---|---|
| TC-PERF-01 | P | k6 browse/search with 1,000 products | p95 < 200 ms | `tools/perf/shop.js` (k6, run manually; [RELEASE_READINESS](RELEASE_READINESS.md)) |
| TC-PERF-02 | P | k6 cart operations | p95 < 200 ms | `tools/perf/shop.js` (k6, run manually) |
| TC-PERF-03 | P | k6 checkout, 20 virtual users | p95 < 500 ms, 0 errors other than expected 409s | `tools/perf/shop.js` (k6, run manually) |
| TC-PERF-04 | P | Analytics with 10,000 orders (same as TC-ANL-15) | p95 < 500 ms | `AnalyticsPerformanceTest` (in CI) |
| TC-PERF-05 | P | Lighthouse on `/` and `/product/[id]` | LCP < 2.5 s, CLS < 0.1 | Manual Lighthouse ([RELEASE_READINESS](RELEASE_READINESS.md)) |

## 10. Release acceptance checklist

The owner walks through this list on the release candidate before `v2.0.0` is tagged (T9.08):

- [ ] `docker compose up` on a clean machine; the shop opens at `http://localhost:3000` with the demo catalogue
- [ ] Sign up, sign in, sign out; forgotten password works through the logged link
- [ ] Home page matches v1's sections; the banner rotates; category tiles open the shop
- [ ] Shop: filter by two categories, sort by price, search, open a product; works at phone width
- [ ] Cart: add, change quantity up to stock, remove; badge follows
- [ ] Checkout: totals with the flat fee; place order; confirmation number; stock goes down
- [ ] History: On Shipping / Delivered / Cancelled; cancel a pending order
- [ ] Admin: promote a user, create and edit a product with images, archive it, move an order to Delivered, see all four analytics views with real data for every range
- [ ] A shopper cannot open admin pages or call admin APIs
- [ ] Every v1 URL still works
- [ ] All CI gates are green on the release commit
