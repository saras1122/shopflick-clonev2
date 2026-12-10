<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-6

**Work Order:** WO-6 — feat: phase 5 - checkout and orders

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #6 and PR #18. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #6 as written

**PRD reference:** F5, F6 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-67…P-87 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 5](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-5-checkout-and-orders-issue-6-f5-f6)  
**Blocked by:** #5, Q1, Q2, Q3, Q5

#### Goal
One transactional checkout that produces a real order with price snapshots, then order history with tabs, detail and cancel.

#### Acceptance criteria
- [ ] **F5-AC1** `/booking` shows the order items, item count, subtotal, the flat fee (labelled as decided in Q5; default "Tax", ₹100 from `SHOPFLICK_ORDER_FLAT_FEE`) and the total, all from `GET /api/checkout/preview`
- [ ] **F5-AC2** "Delivered by" = today (Asia/Kolkata) + `SHOPFLICK_ORDER_DELIVERY_DAYS` (default 5), computed by the server and stored on the order
- [ ] **F5-AC3** A static store-contact block is shown (text from configuration)
- [ ] **F5-AC4** The shipping form asks for full name (1–100), email (valid), mobile (`^[0-9]{10}$`), address (1–500), pincode (`^[1-9][0-9]{5}$`) and city (1–100). These are validated in the form and on the server (`400` + field errors). Mobile and pincode are stored as strings. The button reads **Place order**
- [ ] **F5-AC5** `POST /api/orders` is all-or-nothing. If any line's stock is below its quantity, the response is `409` `INSUFFICIENT_STOCK` listing `{productId, name, requested, available}` for each short line, and nothing changes
- [ ] **F5-AC6** On success only the buyer's cart is emptied. Other users' carts are untouched
- [ ] **F5-AC7** Stock is decremented with an atomic conditional update, in the same transaction, and may reach 0. No endpoint lets a client set stock directly, except the admin product form
- [ ] **F5-AC8** The order belongs to the signed-in user. The request body has no `userId`
- [ ] **F5-AC9** A new order has status `PENDING`
- [ ] **F5-AC10** `201` returns the order. The UI goes to `/history/orders/<id>?placed=1`, which shows "Order placed" and the order number
- [ ] **F5-AC11** Checkout with an empty cart → `409` `CART_EMPTY`
- [ ] **F5-AC12** The order stores its number (`SF-<year>-<6-digit sequence>`), shipping details, item count, subtotal, fee, total and estimated delivery. Each item stores the product id, name, category, first image, unit price, quantity and line total, as they were at purchase
- [ ] **F5-AC13** An order confirmation goes through `MailGateway`. The default `LoggingMailGateway` logs it instead of sending email
- [ ] **F5-AC14** Two checkouts of the same cart at the same moment produce exactly one order. The other returns `409` `CART_EMPTY`
- [ ] **F5-AC15** A line whose product was archived → `409` `PRODUCT_UNAVAILABLE`
- [ ] **F5-AC16** A guest opening `/booking` is sent to `/login?next=/booking`
- [ ] **F6-AC1** `/history` redirects to `/history/shipped`. The tabs are **On Shipping** (`/history/shipped`: PENDING, SHIPPED, IN_TRANSIT) and **Delivered** (`/history/delivered`)
- [ ] **F6-AC2** A third tab, **Cancelled** (`/history/cancelled`), lists cancelled orders
- [ ] **F6-AC3** Each order card shows the date and time, the order number, the first 2 items (image, name, quantity, line total), "+N more" when there are more, total items, order total and status
- [ ] **F6-AC4** The card shows a status progress indicator (Pending → Shipped → In transit → Delivered). Cancelled orders show "Cancelled" instead
- [ ] **F6-AC5** Amounts are the prices stored at purchase. Changing a product's price later does not change them
- [ ] **F6-AC6** **Cancel order** shows a confirmation and is offered only while the order is `PENDING`. On confirm the status becomes `CANCELLED` and stock is restored, in one transaction. Cancelling in any other state → `409` `ORDER_NOT_CANCELLABLE`
- [ ] **F6-AC7** `/history/orders/<id>` shows one order: items, shipping details, fee, totals, estimated delivery and status timeline. Another user's order → 404
- [ ] **F6-AC8** Lists are newest first, 10 per page, with "Load more"

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T5.01 | DB | `V6__orders.sql` |
| T5.02 | BE | Pricing, delivery, order-number and status policies |
| T5.03 | BE | Transactional `placeOrder` |
| T5.04 | BE | Checkout preview |
| T5.05 | BE | Order controller O2–O5, cancel |
| T5.06 | BE | Mail gateway + order confirmation |
| T5.07 | FE | Checkout page |
| T5.08 | FE | Order history tabs |
| T5.09 | FE | Order detail, cancel, confirmation |
| T5.10 | QA | TC-ORD-U, TC-ORD incl. concurrency, E2E checkout |

**Risks:** double checkout (user lock + test). Deadlocks (ordered updates + test). Stale stock on the product page after ordering (invalidate + E2E). Partial failure after decrementing (single transaction; test that an injected failure rolls back stock). Mail sent for a rolled-back order (AFTER_COMMIT; test).

**Exit:** F5-AC1…16 and F6-AC1…8 pass. v1 defects P-72…P-82 demonstrably fixed (named tests).

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #6

### Comment by saras1122 on 2026-12-09

##### Plan (station 3): Phase 5, checkout and orders

Sharpened from [IMPLEMENTATION_PLAN Phase 5](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-5-checkout-and-orders-issue-6-f5-f6), ARCHITECTURE §3.3–3.4, API_SPEC §5 and DATABASE_DESIGN V6.

**Branch:** `feat/6-orders`, stacked on `feat/5-cart` (PR #17) and rebased when that merges.
**Decisions:** Q1 all-or-nothing · Q2 per-order status, forward-only, shopper cancels while PENDING · Q3 mail logged · Q5 ₹100 "Tax".

###### Backend
**T5.01, `V6__orders.sql`:** exactly as DATABASE_DESIGN: `order_number_seq`, `orders`, `order_items`, `order_status_history` with all checks and indexes.

**Config:** `AppProperties.order`.
- `flatFee` (≥ 0, default 100), `feeLabel` ("Tax"), `deliveryDays` (≥ 0, default 5), from `SHOPFLICK_ORDER_*` (already in `.env.example`).
- `storeContact`: address lines, email and phones. The defaults are v1's contact block (its address, email and two phones). v1's lorem-ipsum paragraph is dropped: it's filler, not content.
- O1 returns the contact block, so it's "text from configuration" (F5-AC3). UI_DESIGN §8 listed it under `marketing.ts`; the API contract wins, and I'll correct UI_DESIGN §8 in this PR.

**T5.02, pure policies (no Spring):**
- `PricingPolicy`: subtotal/fee/total, scale 2, HALF_UP.
- `DeliveryEstimator`: today in Asia/Kolkata + N.
- `OrderNumberGenerator.format(year, seq)` → `SF-2026-000001`, with the year from the IST date.
- `OrderStatusPolicy.canTransition(from, to, actor)`: the full table, including admin rules for Phase 7.

**T5.03, `OrderService.placeOrder`, one transaction, as in ARCHITECTURE §3.3:**
1. Lock the user row (`SELECT … FOR UPDATE`, native query in the order repository).
2. Load the cart through `CartService`: empty → `CART_EMPTY`; archived product → `PRODUCT_UNAVAILABLE`.
3. Decrement stock through `CatalogService.decrementStock`. This is a conditional `UPDATE … WHERE stock >= :q AND archived = false`, applied in `product_id` order. Every short line is collected; any shortage → `INSUFFICIENT_STOCK` + `lines[]` and a rollback.
4. Insert the order (number from the sequence), item snapshots (name, category slug, first image id, unit price) and a PENDING history row.
5. Empty **only this user's** cart.
6. Publish `OrderPlacedEvent`.

**T5.04, O1 `GET /api/checkout/preview`:** cart lines, itemCount, subtotal, fee, feeLabel, total, estimatedDelivery, storeContact.

**T5.05, O2–O5:**
- `POST /api/orders` → 201 + `Location`. The body is `{shipping}` only; any `userId`, prices or status in it are ignored.
- `GET /api/orders?tab=open|delivered|cancelled&page&size=10` returns own orders, newest first.
- `GET /api/orders/{id}` returns own orders only (404 otherwise).
- `POST /api/orders/{id}/cancel`: PENDING only, else `ORDER_NOT_CANCELLABLE`; restores stock and writes a SHOPPER history row, in one transaction.
- `ShippingRequest` values are trimmed and validated as in API_SPEC. Mobile and pincode are strings.

**T5.06, mail:**
- New package `com.shopflick.mail` with the `MailGateway` port and `LoggingMailGateway` (logs the order number, total and recipient; no address).
- `OrderConfirmationListener` runs `@TransactionalEventListener(AFTER_COMMIT)`.

###### Frontend
- **Data layer:**
  - types; `shippingSchema` (Zod, mirrors the server);
  - hooks `useCheckoutPreview`, `usePlaceOrder` (invalidates cart, product and catalogue queries so stock is fresh), `useOrders(tab)` (infinite, 10), `useOrder(id)`, `useCancelOrder`.
- **T5.07, `/booking` (v1's two-column layout):**
  - Order info (items) and Payment info (`CheckoutSummary`: Total Items, Total Amount, fee label, Total, "Delivered by").
  - Contact info.
  - `ShippingForm`: six fields, server field errors mapped back; **Place order**, disabled while pending.
  - Error states: a 409 shortage shows an alert listing the lines with a "Review cart" link; `CART_EMPTY` shows a link to the cart.
  - Success goes to `/history/orders/<id>?placed=1`.
- **T5.08, history:**
  - `/history` redirects to `/history/shipped`.
  - Pill tabs On Shipping · Delivered · Cancelled.
  - `OrderCard`: date/time, number, 2 item rows, "+N more", totals, `OrderProgress` or a Cancelled badge, View details.
  - Load more.
- **T5.09, `/history/orders/[id]`:**
  - "Order placed" banner for `?placed=1`.
  - Items, shipping, fee and totals, estimated delivery.
  - `OrderTimeline`.
  - **Cancel order** with a confirm dialog, shown only when `cancellable`.
- `/booking` and `/history/*` are already guarded by the proxy (F5-AC16).

###### Tests (T5.10)
- **Unit:** TC-ORD-U-01…12.
- **Integration:** TC-ORD-01…23, including the concurrency cases 13–15 and the rollback/mail cases 16–17.
- **Component:** TC-ORD-24…29.
- **E2E:** TC-ORD-30/31 (`e2e/orders.spec.ts`, axe on `/booking` and history), in CI.

###### Risks → mitigation
- **Double checkout:** user row lock (TC-ORD-13).
- **Last-unit race:** conditional update (TC-ORD-14).
- **Deadlock:** ordered updates (TC-ORD-15).
- **Partial failure:** a single transaction, with an injected failure (TC-ORD-16).
- **Mail for a rolled-back order:** AFTER_COMMIT (TC-ORD-17).
- **Stale stock or badge after ordering:** query invalidation (TC-ORD-30).

###### Out of scope
- Admin order management (Phase 7).
- Password-reset mail (Phase 8).
