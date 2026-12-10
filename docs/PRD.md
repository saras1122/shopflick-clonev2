# ShopFlick v2: Product Requirements Document

| Item | Value |
|---|---|
| Status | **Approved 2026-12-09** |
| Owner | Repository owner |
| Replaces | ShopFlick v1 (MERN), documented in [existing-system/](existing-system/) |
| Target stack | Java 21 · Spring Boot 4.2 · H2 + Flyway · Next.js 16 (React 19, TypeScript) · Docker |
| Related | [FEATURE_PARITY_MATRIX.md](FEATURE_PARITY_MATRIX.md) · [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |

## 1. Summary

ShopFlick is a single-store web shop for consumer electronics and shoes, priced in INR. Guests browse and search. Shoppers keep a cart, check out with shipping details (no online payment) and track their orders. Admins manage products, users and order status, and look at sales analytics.

v2 rebuilds ShopFlick on a new stack **with every v1 feature kept**. It also corrects the defects that make v1 unsafe or wrong: authorization that is never enforced, checkout that runs in the browser and empties every user's cart, stock that never reaches zero, and charts that show dummy data. Finally, it completes the features v1 left as placeholders.

## 2. Goals

| # | Goal | Measured by |
|---|---|---|
| G1 | **Feature parity**: every v1 behaviour marked Keep/Fix/Complete in the parity matrix works in v2 | Each matrix row maps to an acceptance criterion below, and each criterion to a test case |
| G2 | **Correct and safe**: all 12 v1 security findings closed; money and stock are correct under concurrency | Security test cases (TC-SEC-*), concurrency tests (TC-ORD-*) |
| G3 | **Runs anywhere with one command**: `docker compose up` | Fresh clone → working shop at `http://localhost:3000` in under 5 minutes, on a machine with Docker |
| G4 | **Maintainable through the software factory**: every change is an issue and a PR with green CI | Branch protection, CI gates, coverage gates |
| G5 | **Usable on phones**: every page works from 360 px wide | E2E tests at 360 px and 1280 px; UI review checklist |

## 3. Non-goals

Real payment processing, multi-vendor, multi-currency, product reviews and ratings, coupons, real email delivery, native mobile apps, internationalisation beyond English/INR. See [Principles §1.4](GOVERNING_PRINCIPLES.md#1-product-boundaries).

## 4. Users

| Role | How they get it | Can do |
|---|---|---|
| Guest | Not signed in | Browse, search, filter, view products, sign up, sign in, reset password |
| Shopper (`GENERAL`) | Sign-up | Guest abilities, plus cart, wishlist, checkout, order history, cancel a pending order |
| Admin (`ADMIN`) | First admin from environment variables at start-up; others promoted by an admin | Shopper abilities, plus the admin panel: users and roles, products and images, orders and status, analytics |

## 5. Features and acceptance criteria

Each criterion has an ID (`F<feature>-AC<n>`) used by the [parity matrix](FEATURE_PARITY_MATRIX.md), the [implementation plan](IMPLEMENTATION_PLAN.md) and the [test cases](TEST_CASES.md). Endpoint details are in [API_SPEC.md](API_SPEC.md).

### F0. Foundation

| ID | Acceptance criterion |
|---|---|
| F0-AC1 | `backend/` (Spring Boot 4.2, Java 21, Maven wrapper) and `frontend/` (Next.js 16, TypeScript strict) build from a clean clone |
| F0-AC2 | CI runs the backend, frontend and docker jobs on every PR. `main` requires them to pass |
| F0-AC3 | `GET /actuator/health` returns `{"status":"UP"}`, including the database check |
| F0-AC4 | Every error response is `application/problem+json` with `type`, `title`, `status`, `detail`, `code`, `requestId`. Validation errors add `errors[]` (field, message). Unknown routes under `/api` return 404 problem JSON |
| F0-AC5 | `cp .env.example .env && docker compose up --build` starts the stack. The shop is at `http://localhost:3000`, and data survives `docker compose down` / `up` (named volume) |
| F0-AC6 | In the `dev` profile, OpenAPI is served at `/v3/api-docs` and Swagger UI at `/swagger-ui.html`. Both are disabled in `prod` |
| F0-AC7 | Security is deny-by-default: an endpoint not listed as public returns 401 to guests |
| F0-AC8 | ArchUnit tests enforce the layering rules of [Principles §2.2](GOVERNING_PRINCIPLES.md#2-architecture-boundaries) |
| F0-AC9 | Every request gets an `X-Request-Id`, taken from the incoming header or generated, echoed in the response and included in every log line |

### F1. Accounts and sessions

| ID | Acceptance criterion |
|---|---|
| F1-AC1 | A guest registers with name (1–100 chars), email, password and confirm password, each password field with a show/hide toggle. Success → `201` with the user (id, name, email, role, createdAt). No session cookie is set |
| F1-AC2 | Confirm password must equal password, checked in the form and on the server (`400`, field `confirmPassword`) |
| F1-AC3 | Email is trimmed and lower-cased before saving and before lookup. `A@x.com` and `a@x.com` are the same account |
| F1-AC4 | A duplicate email returns `409` `EMAIL_TAKEN`, shown under the email field. Two sign-ups with the same email at the same moment give one `201` and one `409`, never a `500` |
| F1-AC5 | Password length is 8–72 characters (`400` otherwise) |
| F1-AC6 | New users are always `GENERAL`. A `role` field in the request is ignored |
| F1-AC7 | After sign-up the user lands on `/login` with the toast "Account created. Please sign in." |
| F1-AC8 | Sign-in with the right email and password → `200`, `Set-Cookie: SHOPFLICK_SESSION` (HttpOnly, SameSite=Lax, Path=/, Max-Age=28800, Secure outside dev), and the user in the body. A wrong email or wrong password both return `401` "Email or password is incorrect" |
| F1-AC9 | On every page load the app calls `GET /api/auth/me` (200 user / 401) and shows **Login** or **Logout** in the header |
| F1-AC10 | After 5 failed sign-ins for one email within 15 minutes, further attempts return `429` with `Retry-After` until 15 minutes after the 5th failure. A successful sign-in resets the count. The tracking store is bounded |
| F1-AC11 | A token older than 8 hours, with a bad signature, or for a deleted user is treated as signed out: `401` on protected endpoints and no 500. Tokens issued before the user's last password change are rejected |
| F1-AC12 | `POST /api/auth/logout` → `204`, and the cookie is cleared with the same attributes. Afterwards `/api/auth/me` returns 401, and the client drops every cached query, so nothing of the previous user is shown to the next one |
| F1-AC13 | If `SHOPFLICK_ADMIN_EMAIL` and `SHOPFLICK_ADMIN_PASSWORD` are set and no user has that email, an `ADMIN` with that email is created at start-up. Running it again changes nothing |
| F1-AC14 | No response or log line contains a password hash or a JWT. One test checks every user-shaped DTO |
| F1-AC15 | The login page's `?next=` parameter is followed only when it is a same-origin relative path (`/…`, not `//…`). Otherwise the user goes to `/` |

### F2. Catalogue

| ID | Acceptance criterion |
|---|---|
| F2-AC1 | `GET /api/categories` returns the 13 categories in display order, each with `slug`, `label`, `productCount` and `imageUrl` (the first image of the newest active product, or `null`). One SQL query, not N+1 |
| F2-AC2 | The 13 categories (airpodes, camera, earphones, mobiles, mouse, printers, processor, refrigerator, speakers, trimmers, televisions, watches, shoes) are seeded by migration. A product's category must be one of them (`400` otherwise) |
| F2-AC3 | `/product-category?category=a&category=b` shows products of any selected category. Ticking a box updates the URL, and reloading keeps the selection |
| F2-AC4 | At 360–1023 px the filters open in a drawer and the results still render. At ≥ 1024 px they show in a sidebar |
| F2-AC5 | Sort options are price low→high, price high→low and newest (the default). Sorting happens on the server and stays in the URL (`sort=`) when filters change |
| F2-AC6 | The page shows "N results", where N is the total across all pages |
| F2-AC7 | Lists are paginated: 24 per page by default, 100 at most, with a "Load more" button. `page`/`size` out of range → `400` |
| F2-AC8 | `GET /api/products?q=` matches name OR category (slug or label), case-insensitive substring. `%`, `_` and `\` in `q` are matched literally. An empty `q` returns every active product |
| F2-AC9 | Typing in the header search box updates `/search?q=<url-encoded>` 300 ms after the last keystroke. Clearing it goes to `/search`. Filters and sort on the page are kept |
| F2-AC10 | Empty results show "No products found" with a link back to the shop. A failed request shows an error with a Retry button |
| F2-AC11 | A product card shows the first image, brand, name, selling price, MRP struck through (when higher than the selling price), and **Add to Cart**, or **Not Available** when stock is 0 |
| F2-AC12 | `/product/[id]` shows a gallery (thumbnails; hover or click switches; 150 % hover zoom on pointer devices; tap opens a lightbox on touch devices), brand, name, category, MRP and selling price |
| F2-AC13 | The product's own description is shown as plain text with line breaks kept (no HTML rendering) |
| F2-AC14 | With stock 0 the product page shows **Not Available**, and Add to Cart / Buy are disabled |
| F2-AC15 | A static "Delivery options" block is shown (text from [UI_DESIGN.md §5](UI_DESIGN.md#5-page-patterns)) |
| F2-AC16 | "Recommended products" lists up to 10 active products of the same category, without the current one. Each link opens `/product/<id>` |
| F2-AC17 | In the `dev` profile (or with `SHOPFLICK_SEED_DEMO=true`), a demo catalogue with images is seeded once. A second start adds nothing |
| F2-AC18 | Archived products do not appear in lists, search, categories or recommendations. Their product page returns 404 to non-admins |
| F2-AC19 | An unknown or malformed product id → `404` from the API and the 404 page in the UI |

### F3. Storefront layout and home page

| ID | Acceptance criterion |
|---|---|
| F3-AC1 | A black fixed header with the hexagon "S" logo and "SHOPFLICK" wordmark in `#E6990B`, nav HOME / ORDERS / CART / SHOES, search box, cart badge, Login or Logout. Fonts are loaded with `next/font` |
| F3-AC2 | SHOES opens `/product-category?category=shoes` |
| F3-AC3 | ADMIN shows only for admins and opens `/admin-panel` |
| F3-AC4 | Below 768 px the nav is a menu button that opens a keyboard-accessible drawer |
| F3-AC5 | The footer keeps v1's brand text and columns. Every link goes to a real page or is removed. Icons render |
| F3-AC6 | Toasts appear top-centre for success and error feedback, and are announced to screen readers |
| F3-AC7 | Unknown URLs show a branded 404 page with a link home |
| F3-AC8 | The home banner rotates v1's 5 banner images every 12 s, has previous/next buttons, pauses on keyboard focus (not on hover, as in v1; #37), and does not auto-rotate under `prefers-reduced-motion` |
| F3-AC9 | The "Shop by category" strip shows each category with ≥ 1 active product, scrolls horizontally with buttons, and links to `/product-category?category=<slug>` |
| F3-AC10 | The promo blocks and "Happy Customers" section render with the copy decided in [OPEN_QUESTIONS Q8](OPEN_QUESTIONS.md) (default: v1 copy) |
| F3-AC11 | "Top Shoes" shows the first 6 active shoes as cards with Add to Cart |
| F3-AC12 | "What's Trending" shows a horizontal scroller of shoes |
| F3-AC13 | Sections animate in on scroll, and do not animate under `prefers-reduced-motion` |
| F3-AC14 | Every amount is formatted with `formatINR` (`en-IN`, INR, 2 decimals, e.g. `₹1,299.00`) |
| F3-AC15 | Every v1 URL works ([UI_DESIGN.md §2](UI_DESIGN.md#2-route-map)) |

### F4. Cart

| ID | Acceptance criterion |
|---|---|
| F4-AC1 | Add to Cart on any card or product page → `201`, the toast "Added to cart", and the header badge updates. No console errors |
| F4-AC2 | **Buy** adds the product and opens `/cart`. If the product is already in the cart, it opens `/cart` without an error toast. Any other error stays on the page with a toast |
| F4-AC3 | Adding a product already in the cart → `409` `CART_ITEM_EXISTS`, toast "Already in your cart". Two adds at the same moment give one line, enforced by a unique `(user_id, product_id)` constraint |
| F4-AC4 | A guest who adds to cart gets `401`, and the toast "Please log in" with a link to `/login?next=<current page>` |
| F4-AC5 | `PATCH /api/cart/items/{id}` with a quantity above stock → `409` `INSUFFICIENT_STOCK` (body says how many are available). In the UI, `+` is disabled when quantity = stock |
| F4-AC6 | A quantity below 1 → `400`. In the UI, `−` is disabled at 1 |
| F4-AC7 | Removing a line → `204`, and the line disappears |
| F4-AC8 | Reading, changing or removing another user's cart line → `404` |
| F4-AC9 | `GET /api/cart` returns the lines (product summary, unit price, quantity, line total, `available`, `availableStock`) plus `totalQuantity` and `subtotal`, all computed by the server |
| F4-AC10 | The summary button reads **Proceed to checkout**. It is disabled when the cart is empty or a line is unavailable |
| F4-AC11 | The cart page has loading (skeleton), empty ("Your cart is empty" + link to shop) and error (retry) states |
| F4-AC12 | The header badge shows the total quantity. It updates after add, change, remove, order and cancel, and disappears on logout |
| F4-AC13 | Adding a product with stock 0 → `409` `OUT_OF_STOCK`. An archived or unknown product → `404` |
| F4-AC14 | A line whose product now has less stock than its quantity, or is archived, is marked "Only N left" / "No longer available" |

### F5. Checkout and order placement

| ID | Acceptance criterion |
|---|---|
| F5-AC1 | `/booking` shows the order items, item count, subtotal, the flat fee (labelled as decided in Q5; default "Tax", ₹100 from `SHOPFLICK_ORDER_FLAT_FEE`) and the total, all from `GET /api/checkout/preview` |
| F5-AC2 | "Delivered by" = today (Asia/Kolkata) + `SHOPFLICK_ORDER_DELIVERY_DAYS` (default 5), computed by the server and stored on the order |
| F5-AC3 | A static store-contact block is shown (text from configuration) |
| F5-AC4 | The shipping form asks for full name (1–100), email (valid), mobile (`^[0-9]{10}$`), address (1–500), pincode (`^[1-9][0-9]{5}$`) and city (1–100). These are validated in the form and on the server (`400` + field errors). Mobile and pincode are stored as strings. The button reads **Place order** |
| F5-AC5 | `POST /api/orders` is all-or-nothing. If any line's stock is below its quantity, the response is `409` `INSUFFICIENT_STOCK` listing `{productId, name, requested, available}` for each short line, and nothing changes |
| F5-AC6 | On success only the buyer's cart is emptied. Other users' carts are untouched |
| F5-AC7 | Stock is decremented with an atomic conditional update, in the same transaction, and may reach 0. No endpoint lets a client set stock directly, except the admin product form |
| F5-AC8 | The order belongs to the signed-in user. The request body has no `userId` |
| F5-AC9 | A new order has status `PENDING` |
| F5-AC10 | `201` returns the order. The UI goes to `/history/orders/<id>?placed=1`, which shows "Order placed" and the order number |
| F5-AC11 | Checkout with an empty cart → `409` `CART_EMPTY` |
| F5-AC12 | The order stores its number (`SF-<year>-<6-digit sequence>`), shipping details, item count, subtotal, fee, total and estimated delivery. Each item stores the product id, name, category, first image, unit price, quantity and line total, as they were at purchase |
| F5-AC13 | An order confirmation goes through `MailGateway`. The default `LoggingMailGateway` logs it instead of sending email |
| F5-AC14 | Two checkouts of the same cart at the same moment produce exactly one order. The other returns `409` `CART_EMPTY` |
| F5-AC15 | A line whose product was archived → `409` `PRODUCT_UNAVAILABLE` |
| F5-AC16 | A guest opening `/booking` is sent to `/login?next=/booking` |

### F6. Order history

| ID | Acceptance criterion |
|---|---|
| F6-AC1 | `/history` redirects to `/history/shipped`. The tabs are **On Shipping** (`/history/shipped`: PENDING, SHIPPED, IN_TRANSIT) and **Delivered** (`/history/delivered`) |
| F6-AC2 | A third tab, **Cancelled** (`/history/cancelled`), lists cancelled orders |
| F6-AC3 | Each order card shows the date and time, the order number, the first 2 items (image, name, quantity, line total), "+N more" when there are more, total items, order total and status |
| F6-AC4 | The card shows a status progress indicator (Pending → Shipped → In transit → Delivered). Cancelled orders show "Cancelled" instead |
| F6-AC5 | Amounts are the prices stored at purchase. Changing a product's price later does not change them |
| F6-AC6 | **Cancel order** shows a confirmation and is offered only while the order is `PENDING`. On confirm the status becomes `CANCELLED` and stock is restored, in one transaction. Cancelling in any other state → `409` `ORDER_NOT_CANCELLABLE` |
| F6-AC7 | `/history/orders/<id>` shows one order: items, shipping details, fee, totals, estimated delivery and status timeline. Another user's order → 404 |
| F6-AC8 | Lists are newest first, 10 per page, with "Load more" |

### F7. Admin access and users

| ID | Acceptance criterion |
|---|---|
| F7-AC1 | Every `/api/admin/**` endpoint returns `401` to guests and `403` to shoppers |
| F7-AC2 | `/admin-panel/*` sends guests to login and shows shoppers a "No access" page. Admins see the sidebar (their name, "ADMIN", links). `/admin-panel` opens `all-users`. Deep links such as `/admin-panel/profit` open directly |
| F7-AC3 | The admin layout works from 360 px (the sidebar becomes a drawer) |
| F7-AC4 | `all-users` shows a table with Sr., Name, Email, Role, Created date (`d MMMM yyyy`) and Action. Action changes the role between GENERAL and ADMIN, after a confirmation |
| F7-AC5 | `PATCH /api/admin/users/{id}/role`: changing your own role → `409` `SELF_ROLE_CHANGE`; demoting the last admin → `409` `LAST_ADMIN`. The new role applies from the user's next request |
| F7-AC6 | The users list is paginated (20 per page) and searchable by name or email |

### F8. Admin products and images

| ID | Acceptance criterion |
|---|---|
| F8-AC1 | `all-products` shows a grid with image, name, selling price (`formatINR`), stock, an Archived badge and Edit. It has pagination (24), search and a category filter |
| F8-AC2 | **Upload Product** opens a form: name (1–200), brand (1–100), category (one of 13), images (1–8), MRP ≥ 0, selling price ≥ 0 and ≤ MRP, stock (integer ≥ 0), description (≤ 4000, optional). Success → `201`, the toast, the form closes, and the list refreshes |
| F8-AC3 | **Edit** opens the same form pre-filled. Save → `200`. An unknown product → `404` |
| F8-AC4 | `POST /api/admin/images` (multipart) accepts JPEG, PNG and WebP, recognised by their content, up to 5 MB → `201` `{id, url}`. Other types → `415`; too large → `413` |
| F8-AC5 | `GET /api/images/{id}` serves the image to anyone, with `Cache-Control: public, max-age=31536000, immutable`. An unknown id → `404` |
| F8-AC6 | Choosing several files at once uploads all of them, up to the limit. Files beyond 8, or rejected files, are named in a message. Images can be removed, and the first image is the thumbnail |
| F8-AC7 | Clicking a thumbnail in the form opens a full-size preview (lightbox) that closes with Esc |
| F8-AC8 | After a create or edit, the storefront shows the change on its next fetch. Product queries are invalidated |
| F8-AC9 | **Archive / Unarchive** toggles whether the shop shows the product (see F2-AC18, F4-AC13/14, F5-AC15). Past orders still show it |
| F8-AC10 | Validation errors appear next to their fields |

### F9. Admin orders

| ID | Acceptance criterion |
|---|---|
| F9-AC1 | `edit-productStatus` lists every order, newest first, 20 per page: order number, date, customer name and email, city, pincode, item count, total, status |
| F9-AC2 | The list can be filtered by status and searched by order number or customer email |
| F9-AC3 | Opening an order shows its items, shipping details and status history |
| F9-AC4 | Changing the status (select + Save) → `200`, and the list and detail refresh |
| F9-AC5 | Status moves only forward through PENDING → SHIPPED → IN_TRANSIT → DELIVERED (steps may be skipped). CANCELLED is reachable from PENDING or SHIPPED. DELIVERED and CANCELLED are final. Anything else → `409` `INVALID_STATUS_TRANSITION` |
| F9-AC6 | Every change is recorded (from, to, by whom, when). An admin cancel restores stock in the same transaction |
| F9-AC7 | The list can be sorted by order date, newest first (default) or oldest first; the choice stays in the URL and keeps the filter and search |

### F10. Admin analytics

| ID | Acceptance criterion |
|---|---|
| F10-AC1 | Four views keep v1's paths and labels: `charts` (Sales Analysis), `delivery-analysis` (CityWise Analysis), `category-analysis` (Category Analysis), `profit` (now **Revenue Analysis**) |
| F10-AC2 | Each view offers Last 7 Days (7 daily buckets), Last Month (30 daily buckets), Last Year (12 monthly buckets) and Last 5 Years (5 yearly buckets). Buckets use Asia/Kolkata dates, and empty buckets show 0 |
| F10-AC3 | Sales = number of orders per bucket (with units as a second series). Cancelled orders are excluded |
| F10-AC4 | CityWise = orders per city (trimmed, case-insensitive), top 10 plus "Other" |
| F10-AC5 | Category = units sold per category, from the order item snapshots |
| F10-AC6 | Revenue = the sum of order subtotals per bucket (the fee excluded), from stored amounts |
| F10-AC7 | Each view shows a pie chart, a bar chart and a data table for screen readers. When there is no data, it says "No orders in this period" |
| F10-AC8 | Aggregation runs in SQL on the server. Each endpoint responds within 500 ms (p95) with 10,000 orders |

### F11. Password reset

| ID | Acceptance criterion |
|---|---|
| F11-AC1 | `/forgot-password` takes an email. `POST /api/auth/password-reset/request` always returns `202` with the same message, whether or not the email exists |
| F11-AC2 | If the email exists, a token (≥ 256 random bits, URL-safe) is created and stored only as a SHA-256 hash, with a 30-minute expiry. The link `<APP_BASE_URL>/reset-password?token=…` goes through `MailGateway` |
| F11-AC3 | `/reset-password` takes a new password and its confirmation. `POST /api/auth/password-reset/confirm` → `204`. The password is changed and the token is marked used |
| F11-AC4 | An unknown, expired or used token → `400` `INVALID_RESET_TOKEN`, with a link to request a new one |
| F11-AC5 | Requesting a new token invalidates earlier unused tokens for that user |
| F11-AC6 | After a reset, sessions issued before it are rejected (F1-AC11), and the user signs in again |
| F11-AC7 | At most 3 reset emails per email address per hour. Further requests still return `202` but send nothing |
| F11-AC8 | The login page's "Forgot password?" link opens `/forgot-password` |

### F12. Data migration from v1 (optional, ⚑ [Q13](OPEN_QUESTIONS.md))

Built only if Q13 is answered "yes".

| ID | Acceptance criterion |
|---|---|
| F12-AC1 | An import command reads `mongoexport` JSON files (users, products, addtocarts, books) and writes them into the v2 schema in one run, producing a report of counts and rejected records |
| F12-AC2 | Users keep their bcrypt hashes (v1 `$2a$10$` hashes verify in Spring Security). Emails are lower-cased; collisions after lower-casing are reported and not imported |
| F12-AC3 | Products are mapped to category slugs (`Mouse` → `mouse`; unknown → reported). Images are downloaded from their Cloudinary URLs into image storage |
| F12-AC4 | `books` rows are grouped into orders by (userId, `createdAt` to the minute), the same rule v1's UI used. Unit prices use the product's selling price at import time, and those orders are flagged `imported_price_estimated` |
| F12-AC5 | Running the import again does not duplicate data (checked by a `legacy_id` column) |

### F13. Wishlist (issue [#59](https://github.com/saras1122/shopflick-clonev2/issues/59))

New in v2 (v1 had no wishlist). A signed-in shopper saves products with a heart, reviews them at `/wishlist`, removes them, and moves one to the cart. The server owns what can be saved, the cap and the move. Out of scope: guest wishlists and merging them at sign-in, sharing, price-drop or back-in-stock alerts, "move all to cart", moving from the cart to the wishlist, and the wishlist in admin or analytics.

| ID | Acceptance criterion |
|---|---|
| F13-AC1 | A heart button on every product card variant (grid, scroller, showcase, trending) and on `/product/[id]` saves the product (`PUT` → `204`, toast "Saved to wishlist"). Pressing it again removes the product (`DELETE` → `204`, toast "Removed from wishlist"). It shows filled when saved and has `aria-pressed` |
| F13-AC2 | Saving is idempotent. Saving a product that is already saved returns `204` and leaves one row. Two saves at the same moment leave one row, enforced by a unique `(user_id, product_id)` constraint, and never return `500` |
| F13-AC3 | An unknown, malformed or archived product returns `404` on save. Out-of-stock products can be saved |
| F13-AC4 | A wishlist holds at most 100 products. Saving the 101st returns `409` `WISHLIST_FULL`, toast "Your wishlist is full (100 items)" |
| F13-AC5 | A guest who clicks the heart gets `401`, and the toast "Please log in" with a link to `/login?next=<current page>`, as in F4-AC4 |
| F13-AC6 | `GET /api/wishlist` is paginated (default 24, max 100, newest saved first). `page`/`size` out of range return `400`. Each item has the product summary, `savedAt` and `available` (false when archived). Prices are server values shown with `formatINR` |
| F13-AC7 | `GET /api/wishlist/ids` returns the saved product ids (100 at most), so cards can show the heart state without N requests |
| F13-AC8 | `/wishlist` lists the items with image, brand, name, price, and "Out of stock" or "No longer available" where that applies. Each row has **Move to cart** and **Remove**. Loading shows a skeleton. Empty shows "Your wishlist is empty" with a link to the shop. An error shows Retry. Pages use `?page=` in the URL |
| F13-AC9 | **Move to cart** (`POST /api/wishlist/items/{productId}/move-to-cart` → `200` `CartDto`) adds one unit to the cart and removes the item from the wishlist in one transaction. The header cart badge updates. If the product is already in the cart, the item is still removed from the wishlist and the call returns `200` |
| F13-AC10 | Move with stock 0 returns `409` `OUT_OF_STOCK`. Move of an archived product returns `404`. In both cases the item stays in the wishlist, and the button is disabled in the UI |
| F13-AC11 | Removing or moving a product that is not in *your* wishlist returns `404`. Nobody can read or change another user's wishlist |
| F13-AC12 | Signed-in users see a "Wishlist" heart link in the header (and in the mobile drawer) to `/wishlist`. `proxy.ts` sends cookie-less requests for `/wishlist` to `/login?next=/wishlist`. On logout the wishlist caches are dropped (F1-AC12) |

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | Principles §3. OWASP ASVS L1 controls for auth, session, access control and input validation. Security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`) |
| Performance | With 1,000 products and 10,000 orders on a laptop: catalogue and cart API p95 < 200 ms, checkout p95 < 500 ms, analytics p95 < 500 ms. Home page LCP < 2.5 s on a simulated fast 4G connection |
| Accessibility | WCAG 2.2 AA: keyboard reachable, visible focus, labelled controls, alt text on product images, contrast ≥ 4.5:1. No serious or critical axe violations on key pages |
| Responsiveness | Every page works from 360 px to 1920 px |
| Browsers | Latest two versions of Chrome, Edge, Firefox and Safari |
| Reliability | Data on a named Docker volume. Start-up fails fast if the database is unreachable or migrations fail (v1 started without a database) |
| Observability | Structured logs with request id. `/actuator/health` and `/actuator/info`. No sensitive data in logs |
| Time | Timestamps stored in UTC. Business dates (delivery estimate, analytics buckets) use Asia/Kolkata |
| Data | Money as DECIMAL(12,2). Orders keep price snapshots. Database constraints for uniqueness, non-negative stock and valid statuses |
| Maintainability | Coverage gates (backend ≥ 80 % lines, services ≥ 90 %; frontend ≥ 70 % in `lib` and `components`). ArchUnit rules. Conventional commits |

## 7. Data model (summary)

`users`, `categories`, `products`, `images`, `product_images`, `cart_items`, `wishlist_items`, `orders`, `order_items`, `order_status_history`, `password_reset_tokens`. See [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## 8. Release plan

| Release | Contents | Phase |
|---|---|---|
| `v2.0.0-alpha.1` | Foundation, accounts | 1–2 |
| `v2.0.0-alpha.2` | Catalogue, storefront, cart | 3–4 |
| `v2.0.0-beta.1` | Checkout, order history, admin | 5–7 |
| `v2.0.0-rc.1` | Password reset, hardening, full E2E | 8–9 |
| `v2.0.0` | Release after acceptance | 9 |

## 9. Open questions

Tracked in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md). Rows marked ⚑ in the parity matrix depend on them.
