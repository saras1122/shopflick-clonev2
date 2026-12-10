# ShopFlick v2: API Specification

This is the contract the backend implements and the frontend relies on. When the code exists, the OpenAPI document (`/v3/api-docs`, dev profile) is generated from it, and CI keeps this document and OpenAPI in step ([Principles §2.6](GOVERNING_PRINCIPLES.md#2-architecture-boundaries)). v1's API is in [existing-system/API_DOCUMENTATION.md](existing-system/API_DOCUMENTATION.md). The v1 → v2 map is in [§9](#9-v1--v2-endpoint-map).

## 1. Conventions

| Aspect | Rule |
|---|---|
| Base path | `/api` (served through the frontend origin; Next.js rewrites to the backend) |
| Format | JSON (`application/json`), UTF-8. Uploads use `multipart/form-data` |
| Naming | camelCase fields, plural nouns in paths, kebab-case path segments |
| IDs | Numeric (`long`) for users, products, cart items and orders. UUID strings for images |
| Money | JSON numbers with 2 decimal places (`1299.00`), serialised from `BigDecimal` |
| Time | ISO-8601 UTC instants (`2026-12-09T10:15:30Z`). Dates are `YYYY-MM-DD` (Asia/Kolkata business dates) |
| Auth | Cookie `SHOPFLICK_SESSION` (JWT). State-changing requests also need the `X-XSRF-TOKEN` header equal to the `XSRF-TOKEN` cookie. A request refused by that check gets `403` FORBIDDEN with `X-Csrf-Rejected: true`; the client fetches a new token and retries once only then |
| Paging | Query `page` (0-based, default 0), `size` (default per endpoint, max 100). Response `PageResponse<T>` |
| Errors | RFC 9457 `application/problem+json` (§1.2) |

### 1.1 `PageResponse<T>`

```json
{ "items": [ ... ], "page": 0, "size": 24, "totalItems": 137, "totalPages": 6 }
```

### 1.2 Problem details

```json
{
  "type": "https://shopflick.local/problems/insufficient-stock",
  "title": "Not enough stock",
  "status": 409,
  "detail": "Some items in your cart are no longer available in the requested quantity.",
  "code": "INSUFFICIENT_STOCK",
  "requestId": "6f1c2a9e4b7d4f0e",
  "errors": [ { "field": "shipping.pincode", "message": "must be a 6-digit pincode" } ],
  "lines": [ { "productId": 42, "name": "boAt Airdopes 141", "requested": 3, "available": 1 } ]
}
```

`errors` appears only for `VALIDATION_FAILED`. `lines` appears only for `INSUFFICIENT_STOCK`. The codes are listed in [ARCHITECTURE.md §3.6](ARCHITECTURE.md#36-errors).

### 1.3 Shared DTOs

```ts
type Role = "GENERAL" | "ADMIN";
type OrderStatus = "PENDING" | "SHIPPED" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";

type UserDto = { id: number; name: string; email: string; role: Role; createdAt: string };

type CategoryDto = { slug: string; label: string; productCount: number; imageUrl: string | null };

type ProductSummaryDto = {
  id: number; name: string; brand: string; category: { slug: string; label: string };
  mrp: number; sellingPrice: number; inStock: boolean; stock: number; imageUrl: string | null;
};

type ProductDetailDto = ProductSummaryDto & {
  description: string | null; images: { id: string; url: string }[]; createdAt: string;
};

type CartLineDto = {
  id: number; product: ProductSummaryDto; unitPrice: number; quantity: number; lineTotal: number;
  available: boolean; availableStock: number;
};
type CartDto = { items: CartLineDto[]; totalQuantity: number; subtotal: number };

type WishlistItemDto = { product: ProductSummaryDto; savedAt: string; available: boolean };
type WishlistIdsDto  = { productIds: number[] };   // ≤ 100

type ShippingDto = { fullName: string; email: string; mobile: string; address: string; pincode: string; city: string };

type OrderItemDto = { productId: number; name: string; category: string; imageUrl: string | null;
                      unitPrice: number; quantity: number; lineTotal: number };
type OrderSummaryDto = { id: number; number: string; status: OrderStatus; createdAt: string;
                         itemCount: number; total: number; previewItems: OrderItemDto[] /* first 2 */ };
type OrderDetailDto = OrderSummaryDto & { items: OrderItemDto[]; shipping: ShippingDto; subtotal: number;
                         fee: number; feeLabel: string; estimatedDelivery: string;
                         history: { from: OrderStatus | null; to: OrderStatus; at: string; by: "SHOPPER" | "ADMIN" | "SYSTEM" }[];
                         cancellable: boolean };
```

## 2. Auth (`/api/auth`)

| # | Method & path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| A1 | `GET /api/auth/csrf` | Public | — | `204`, sets the `XSRF-TOKEN` cookie | — |
| A2 | `POST /api/auth/register` | Public + CSRF | `{name, email, password, confirmPassword}` | `201` `UserDto`, `Location: /api/auth/me` | `400` VALIDATION_FAILED (name 1–100; email format; password 8–72; confirm ≠ password), `409` EMAIL_TAKEN |
| A3 | `POST /api/auth/login` | Public + CSRF | `{email, password}` | `200` `UserDto` + `Set-Cookie: SHOPFLICK_SESSION` | `400`, `401` BAD_CREDENTIALS ("Email or password is incorrect"), `429` TOO_MANY_ATTEMPTS + `Retry-After` |
| A4 | `POST /api/auth/logout` | Public + CSRF | — | `204`, clears the cookie (same attributes, `Max-Age=0`) | — |
| A5 | `GET /api/auth/me` | Public | — | `200` `UserDto` | `401` UNAUTHENTICATED |
| A6 | `POST /api/auth/password-reset/request` | Public + CSRF | `{email}` | `202` `{message}`, always the same; a known email (at most 3 per hour) gets a link valid once for 30 min, and earlier unused links end | `400` (malformed email only) |
| A7 | `POST /api/auth/password-reset/confirm` | Public + CSRF | `{token, password, confirmPassword}` | `204`, clears the session cookie; sessions issued before it get `401` | `400` VALIDATION_FAILED (same password rules as A2), `400` INVALID_RESET_TOKEN (unknown, expired or used) |

A6 timing: a known email does a little more database work than an unknown one, and its mail is sent after the commit. The difference is small and is an accepted residual risk (F11, issue #9).

Rules: emails are trimmed and lower-cased (F1-AC3). Unknown fields such as `role` are ignored (F1-AC6). Lockout: F1-AC10. Reset token: F11-AC2…7.

## 3. Catalogue (public)

| # | Method & path | Query / body | Success | Errors |
|---|---|---|---|---|
| C1 | `GET /api/categories` | — | `200` `CategoryDto[]` (13, display order) | — |
| C2 | `GET /api/products` | `category` (repeatable slug), `q` (≤ 100 chars), `sort` = `newest` \| `price_asc` \| `price_desc`, `page`, `size` (default 24) | `200` `PageResponse<ProductSummaryDto>` (active products only) | `400` unknown sort / category slug / size > 100 |
| C3 | `GET /api/products/{id}` | — | `200` `ProductDetailDto` | `404` unknown, malformed or archived (non-admin) |
| C4 | `GET /api/products/{id}/recommendations` | `limit` (default 10, max 20) | `200` `ProductSummaryDto[]` (same category, excluding `{id}`, active, newest first) | `404` |
| C5 | `GET /api/images/{id}` | — | `200` image bytes, `Content-Type` as stored, `Cache-Control: public, max-age=31536000, immutable`, `ETag` | `404` |

Search semantics (C2): `q` matches `products.name` or the category's `slug`/`label`, case-insensitively, as a substring. `%`, `_` and `\` are escaped. Blank `q` means no text filter. Multiple `category` values are OR-ed. `q` and `category` are AND-ed.

## 4. Cart (authenticated)

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| K1 | `GET /api/cart` | — | `200` `CartDto` | `401` |
| K2 | `POST /api/cart/items` | `{productId}` | `201` `CartDto` | `400`, `401`, `404` product unknown/archived, `409` CART_ITEM_EXISTS, `409` OUT_OF_STOCK |
| K3 | `PATCH /api/cart/items/{itemId}` | `{quantity}` (1–99) | `200` `CartDto` | `400`, `401`, `404` not yours/unknown, `409` INSUFFICIENT_STOCK (`detail` gives the available count) |
| K4 | `DELETE /api/cart/items/{itemId}` | — | `204` | `401`, `404` |

Returning the whole `CartDto` from K2/K3 lets the client update the cart and the badge without a second request.

## 4a. Wishlist (authenticated, F13)

Every endpoint needs a session (deny-by-default gives guests `401`) and the CSRF header on writes. The owner is always the session user; no endpoint takes a user id. `{productId}` is read as text, so a malformed id (for example `abc`) is a `404` like an unknown one.

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| W1 | `GET /api/wishlist` | `page` (≥ 0), `size` (1–100, default 24) | `200` `PageResponse<WishlistItemDto>` (own items, newest saved first) | `400` VALIDATION_FAILED, `401` |
| W2 | `GET /api/wishlist/ids` | — | `200` `WishlistIdsDto` (at most 100 ids, newest first) | `401` |
| W3 | `PUT /api/wishlist/items/{productId}` | — (id in path) | `204` (saved, or already saved) | `401`, `403` CSRF, `404` product unknown, malformed or archived, `409` WISHLIST_FULL |
| W4 | `DELETE /api/wishlist/items/{productId}` | — | `204` | `401`, `404` not in your wishlist |
| W5 | `POST /api/wishlist/items/{productId}/move-to-cart` | — | `200` `CartDto` | `401`, `404` not in your wishlist, or product archived, `409` OUT_OF_STOCK |

Rules:
- **W3** is idempotent. An already saved product answers `204` without a second row. Two saves at the same moment are settled by `uk_wishlist_items_user_product`: the loser's insert is caught in `WishlistService` and also answers `204`, never `500`. Out-of-stock products can be saved. At most 100 items: the count is checked before the insert, so two simultaneous saves at 99 can reach 101 (a soft cap, accepted).
- **W1** reads prices and stock live from `products` (no money columns in `wishlist_items`). `available` is `false` once the product is archived; archived items stay listed so the shopper can remove them.
- **W5** runs in one transaction: it reuses `CartService` (`contains`, then `add` for one unit) and deletes the wishlist row. Archived → `404` (checked first). Already in the cart → the cart is left as it is (no second unit and no stock check), the item is removed and the call returns `200`. Otherwise stock 0 → `409` OUT_OF_STOCK. On `404` or `409` the item stays (the exception from `add` is not caught, so the transaction rolls back). Stock is only read, never decremented. A cart add racing the move surfaces as `409` CART_ITEM_EXISTS with the wishlist unchanged.

## 5. Checkout and orders (authenticated)

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| O1 | `GET /api/checkout/preview` | — | `200` `{items: CartLineDto[], itemCount, subtotal, fee, feeLabel, total, estimatedDelivery, storeContact}` | `401` |
| O2 | `POST /api/orders` | `{shipping: ShippingDto}` | `201` `OrderDetailDto`, `Location: /api/orders/{id}` | `400` VALIDATION_FAILED, `401`, `409` CART_EMPTY, `409` INSUFFICIENT_STOCK (+ `lines`), `409` PRODUCT_UNAVAILABLE |
| O3 | `GET /api/orders` | `tab` = `open` \| `delivered` \| `cancelled` (default `open`), `page`, `size` (default 10) | `200` `PageResponse<OrderSummaryDto>` (own orders, newest first) | `400`, `401` |
| O4 | `GET /api/orders/{id}` | — | `200` `OrderDetailDto` | `401`, `404` not yours/unknown |
| O5 | `POST /api/orders/{id}/cancel` | — | `200` `OrderDetailDto` (status `CANCELLED`, stock restored) | `401`, `404`, `409` ORDER_NOT_CANCELLABLE |

Validation for `ShippingDto` (O2): `fullName` 1–100; `email` valid, ≤ 254; `mobile` `^[0-9]{10}$`; `address` 1–500; `pincode` `^[1-9][0-9]{5}$`; `city` 1–100. Every value is trimmed.

`tab=open` covers PENDING, SHIPPED and IN_TRANSIT.

## 6. Admin (`ADMIN` role; `401` for guests, `403` for shoppers on every endpoint)

### 6.1 Users

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| U1 | `GET /api/admin/users` | `q` (name/email contains, case-insensitive, ≤ 100), `page`, `size` (default 20, max 50) | `200` `PageResponse<UserDto>` (newest first) | `400` |
| U2 | `PATCH /api/admin/users/{id}/role` | `{role}` | `200` `UserDto`; the role applies from that user's next request | `400`, `404`, `409` SELF_ROLE_CHANGE, `409` LAST_ADMIN (admin rows are locked, so two admins demoting each other leave one) |

### 6.2 Products and images

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| P1 | `GET /api/admin/products` | `q` (name/brand contains), `category` (one slug), `archived` (`true`/`false`/absent = all), `page`, `size` (default 24, max 100) | `200` `PageResponse<AdminProductDto>` (`ProductDetailDto` + `archived`, `version`, `updatedAt`; newest first) | `400` (also an unknown category) |
| P2 | `GET /api/admin/products/{id}` | — | `200` `AdminProductDto` (archived included) | `404` |
| P3 | `POST /api/admin/products` | `ProductRequest` | `201` `AdminProductDto` + `Location` | `400` (field errors; unknown `categorySlug`; an image listed twice), `404` an image id does not exist |
| P4 | `PUT /api/admin/products/{id}` | `ProductRequest` + `version` | `200` `AdminProductDto` | `400`, `404`, `409` CONCURRENT_UPDATE (another admin saved, or a checkout took stock, since `version` was read) |
| P5 | `POST /api/admin/products/{id}/archive` | — | `200` `AdminProductDto` (repeating it is harmless) | `404` |
| P6 | `POST /api/admin/products/{id}/unarchive` | — | `200` `AdminProductDto` | `404` |
| I1 | `POST /api/admin/images` | multipart `file` (one per request) | `201` `{id, url, contentType, sizeBytes}` + `Location` | `400` no file or an empty one, `413` FILE_TOO_LARGE (> 5 MB), `415` UNSUPPORTED_MEDIA_TYPE (content is not JPEG/PNG/WebP, whatever the name or declared type) |

```ts
type ProductRequest = {
  name: string;          // 1–200
  brand: string;         // 1–100
  categorySlug: string;  // one of the 13
  imageIds: string[];    // 1–8, existing image ids, order = display order
  mrp: number;           // ≥ 0, ≤ 9,999,999.99
  sellingPrice: number;  // ≥ 0, ≤ mrp
  stock: number;         // integer 0–1,000,000 (1.5 is a 400, never rounded)
  description?: string;  // ≤ 4000; blank means none
  version?: number;      // required on PUT
};
// Any other field (id, archived, createdAt…) is ignored. Prices are stored with two decimals.
// Images nothing uses for 24 h are deleted by a daily job (T6.07).
```

### 6.3 Orders

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| R1 | `GET /api/admin/orders` | `status` (repeatable), `q` (contains, case-insensitive: order number, shipping email or the account email), `sort` (`newest` default, or `oldest`: order date, ties by id; anything else → `400`), `page`, `size` (default 20, max 50) | `200` `PageResponse<AdminOrderSummaryDto>` (`OrderSummaryDto` + `customer {id, name, email}`, `city`, `pincode`) | `400` |
| R2 | `GET /api/admin/orders/{id}` | — | `200` `AdminOrderDetailDto` (`OrderDetailDto` without `previewItems`/`cancellable`, + `customer`, `version`, `allowedStatuses`: the targets R3 accepts now, empty when final) | `404` |
| R3 | `PATCH /api/admin/orders/{id}/status` | `{status, version}` | `200` `AdminOrderDetailDto` | `400`, `404`, `409` INVALID_STATUS_TRANSITION, `409` CONCURRENT_UPDATE (stale `version`). An admin cancel restores stock in the same transaction |

### 6.4 Analytics

`range` = `7d` | `30d` | `12m` | `5y` (default `7d`). Buckets: daily (`7d`, `30d`), monthly (`12m`, labels `YYYY-MM`), yearly (`5y`, labels `YYYY`). Cancelled orders are excluded everywhere.

| # | Method & path | Success body |
|---|---|---|
| N1 | `GET /api/admin/analytics/sales?range=` | `{range, buckets: [{label, orders, units}]}` |
| N2 | `GET /api/admin/analytics/cities?range=` | `{range, slices: [{label, orders}]}` (top 10 + "Other") |
| N3 | `GET /api/admin/analytics/categories?range=` | `{range, slices: [{label, units}]}` |
| N4 | `GET /api/admin/analytics/revenue?range=` | `{range, buckets: [{label, revenue}]}` (sum of order subtotals) |

Errors: `400` VALIDATION_FAILED (`range`) for an unknown range. Dates are Asia/Kolkata business dates; empty buckets are `0`.

## 7. Operations

| Method & path | Auth | Notes |
|---|---|---|
| `GET /actuator/health` | Public | `{status}` only (details for admins) |
| `GET /actuator/info` | Public | Build version, git commit |
| `GET /actuator/metrics/**` | ADMIN | |
| `GET /v3/api-docs`, `/swagger-ui.html` | Public, **dev profile only** | |
| `/h2-console` | **dev profile only**, localhost | |

## 8. Status code summary

| Situation | Status |
|---|---|
| Read OK | 200 |
| Created | 201 (+ `Location`) |
| Accepted (reset request) | 202 |
| No content (logout, delete, reset confirm, csrf) | 204 |
| Validation | 400 |
| Not signed in, or token invalid/expired | 401 |
| Signed in, wrong role | 403 |
| Unknown, or belongs to someone else | 404 |
| Business conflict | 409 |
| Upload too large | 413 |
| Upload type | 415 |
| Too many sign-in attempts | 429 |

## 9. v1 → v2 endpoint map

Every one of v1's 23 endpoints is accounted for:

| v1 | v2 | Notes |
|---|---|---|
| `POST /api/signup` | A2 `POST /api/auth/register` | Confirm password checked; 409 on duplicate; no hash in the response |
| `POST /api/signin` | A3 `POST /api/auth/login` | One error message; lockout; the JWT is no longer in the body |
| `GET /api/user-details` | A5 `GET /api/auth/me` | 401 instead of `data:null` |
| `GET /api/userLogout` | A4 `POST /api/auth/logout` | POST + CSRF |
| `GET /api/all-user` | U1 `GET /api/admin/users` | ADMIN only, paginated |
| `POST /api/upload-product` | I1 + P3 | ADMIN only; images through the backend |
| `GET /api/get-product` | C2 (storefront) / P1 (admin) | Paginated |
| `POST /api/update-product` | P4 `PUT /api/admin/products/{id}` | ADMIN only; whitelisted fields; optimistic locking |
| `GET /api/get-categoryProduct` | C1 `GET /api/categories` | One query |
| `POST /api/category-product` | C2 `?category=` | |
| `POST /api/product-details` | C3 `GET /api/products/{id}` | |
| `POST /api/addtocart` | K2 `POST /api/cart/items` | Stock and product checked |
| `GET /api/view-card-product` | K1 `GET /api/cart` | Server-computed totals |
| `POST /api/update-cart-product` | K3 `PATCH /api/cart/items/{id}` | Ownership + stock enforced |
| `POST /api/delete-cart-product` | K4 `DELETE /api/cart/items/{id}` | Ownership enforced |
| `GET /api/search` | C2 `?q=` | Escaped LIKE |
| `POST /api/filter-product` | C2 `?category=a&category=b` | |
| `POST /api/booking` | O2 `POST /api/orders` | One transaction for the whole cart |
| `GET /api/historyALL` | O3 `GET /api/orders?tab=` | Real orders, paginated |
| `GET /api/productdet` | C3 / K1 / O1 | No separate stock lookup needed |
| `POST /api/updateCoun` | — removed | Stock changes only inside checkout, cancel and admin product edit |
| `GET /api/adminOrder` | R1 `GET /api/admin/orders`; N1–N4 for charts | ADMIN only (was public) |
| `POST /api/updatestatus` | R3 `PATCH /api/admin/orders/{id}/status` | Only `status` can change; transitions enforced |
