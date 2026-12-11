# 066-buy-again: Buy again from order history
Issue: #66   PRD section: F15 (new; F13 is taken by 059-wishlist and F14 by 063-price-stock-filters)

## Problem
To reorder, a shopper has to find every product of a past order again and add each one to the cart separately. With "Buy again" on an order card and on `/history/orders/<id>`, one click puts every item that can still be bought into the cart. The server decides what can be added and reports the items it could not add, with a reason for each. It does not reserve stock and does not place an order.

## Acceptance criteria
| ID | Criterion |
|---|---|
| F15-AC1 | `POST /api/orders/{id}/buy-again` on one of the shopper's own orders, in any status (PENDING, SHIPPED, IN_TRANSIT, DELIVERED or CANCELLED), returns `200` `BuyAgainResultDto` with the updated `cart` plus `added[]` and `skipped[]` |
| F15-AC2 | Each order line whose product is active, has stock > 0 and is not in the cart yet is added with quantity `min(ordered quantity, current stock, 99)`. When that is less than the ordered quantity, the `added` entry has `quantity < requested` |
| F15-AC3 | A line is skipped and listed in `skipped[]` with `reason`: `UNAVAILABLE` (product archived or gone), `OUT_OF_STOCK` (stock 0) or `ALREADY_IN_CART`. A product already in the cart keeps its quantity. Nothing about it changes |
| F15-AC4 | The whole call runs in one transaction under the same per-user lock as checkout (`orders.lockUser`). Two buy-again calls at the same moment never create duplicate lines: the second reports those products as `ALREADY_IN_CART`. If a K2 add happening at the same moment hits `uk_cart_items_user_product`, the call returns `409` `CART_ITEM_EXISTS` and nothing is added. It never returns `500` |
| F15-AC5 | When nothing can be added, the response is still `200`, with an empty `added[]` |
| F15-AC6 | Someone else's order or an unknown id → `404`. A guest → `401`. A missing CSRF token → `403`. A malformed id → `400` problem JSON. Prices come from the server's current `sellingPrice` through `CartDto`. The request has no body, so the client sends no price, quantity or stock |
| F15-AC7 | Every `OrderCard` (all three tabs) and the order detail page show a **Buy again** button. While the request runs it shows "Adding…" and is disabled (`aria-busy`) |
| F15-AC8 | On success the cart cache is replaced by `result.cart`, so the header badge updates. The toast is "Added N items to your cart" with a **View cart** link. If any lines were skipped or got a lower quantity, the toast also lists them (up to 3 names with their reason, such as "Out of stock", "No longer available", "Already in your cart" or "Only 2 added", then "+N more"). If nothing was added, an error toast reads "None of these items could be added" with the reasons |
| F15-AC9 | A 401 shows the "Please log in" toast with a login link (as in F4-AC4). A 404 or any other error shows the server's `detail` |

## API
**O6 `POST /api/orders/{id}/buy-again`**. It requires a session and is not on the permit list, so deny-by-default returns 401. It needs the CSRF header. There is no request body.
- `200` `BuyAgainResultDto(CartDto cart, List<BuyAgainAddedDto> added, List<BuyAgainSkippedDto> skipped)`
- `BuyAgainAddedDto(long productId, String name, int requested, int quantity)`
- `BuyAgainSkippedDto(long productId, String name, int requested, BuyAgainSkipReason reason)`. The enum `BuyAgainSkipReason` is `UNAVAILABLE | OUT_OF_STOCK | ALREADY_IN_CART`. `name` is the name stored on the order line.
- Errors: `400` (malformed id), `401`, `403` (CSRF), `404` (not yours or unknown), `409` `CART_ITEM_EXISTS` (race with K2).

**Structure:** `OrderController.buyAgain` → `OrderService.buyAgain(userId, orderId)`, which checks ownership with `owned()`, calls `lockUser` and passes `(productId, requested)` lines to a new `CartService.addAll(userId, lines)`. `addAll` loads the products through `CatalogService` and runs the pure rule `BuyAgainPolicy.decide(requested, stock, archived, inCart)` for each line. The policy is a plain Java class in `cart`. Inserts use `saveAndFlush`, and a `DataIntegrityViolationException` becomes `CART_ITEM_EXISTS`. No entity leaves the service. Update API_SPEC §5 (O6) and §1.3 (the new DTOs).

## Data
None. This job uses the existing `cart_items` table and its `uk_cart_items_user_product` constraint (V5), and reads `order_items` (V6). No migration.

## UI
- **Routes:** no new routes. The button goes on `/history/shipped`, `/history/delivered`, `/history/cancelled` (`OrderCard`) and `/history/orders/[id]` (`OrderDetailView`, next to **Cancel order**).
- **Code:** add `useBuyAgain()` to `lib/queries.ts`. It calls `api.post<BuyAgainResultDto>(`/orders/${id}/buy-again`)` and `onSuccess` runs `setQueryData(queryKeys.cart, result.cart)`. Add the types to `lib/types.ts`. Add `components/order/BuyAgainButton.tsx`, which shows the toast from the result. The reason labels go in `order-labels.ts`. Reuse `loginHref` and the "Please log in" toast from `use-cart-actions.tsx`, exporting the helper if needed. Any amounts shown use `formatINR`.
- **States:** a pending label with the button disabled, a success or partial toast, an error toast. The toasts come from the existing sonner `aria-live="polite"` region. The order list and detail views keep their own loading, empty and error states unchanged.
- **Keyboard and accessibility:** it is a real `<button>` with a visible focus ring and the label "Buy again" plus `<span class="sr-only">order SF-…</span>`, so the buttons on a page of cards have distinct names. The **View cart** link in the toast can be reached with the keyboard.
- **360 px:** on the card, Buy again sits beside View details and wraps to full width below that, at least 44 px tall. **1280 px:** both are inline buttons in the card footer, and on the detail page Buy again sits in the header action row.

## Tests
- **Backend MockMvc (`OrderIntegrationTest`):** TC-ORD-32 success: a delivered order with 3 lines adds all of them with their ordered quantities, and the cart and `totalQuantity` match. TC-ORD-33 partial: one archived product (`UNAVAILABLE`), one with stock 0 (`OUT_OF_STOCK`), one already in the cart (`ALREADY_IN_CART`, quantity unchanged), and one with stock below the ordered quantity (added with the lower quantity). TC-ORD-34 a cancelled order works too. When nothing can be added the answer is `200` with an empty `added`. TC-ORD-35 authorization and validation: guest → 401, missing CSRF → 403, another user's order → 404, unknown id → 404, `/api/orders/abc/buy-again` → 400 problem JSON.
- **Concurrency (`OrderConcurrencyTest`):** TC-ORD-36 two buy-again calls on the same order at the same moment leave one line per product and no 500.
- **Unit (`CartRulesTest`):** TC-ORD-37 `BuyAgainPolicy` covers archived, stock 0, already in the cart, and the quantity cap at stock and at 99.
- **Vitest (`Orders.test.tsx`, MSW):** TC-ORD-38 `BuyAgainButton` on the card and on the detail page: pending state, the full-success toast with View cart, the partial toast listing reasons and "+N more", the error toast when nothing was added, the 401 login toast, and the cart cache (badge) updated from the response.
- Update TEST_CASES (Impl column), PRD (add F15), UI_DESIGN §5 (the History row) and TASK_TRACKER.

## Risks
- **Security:** ownership is checked in the service, and the 404 does not reveal whether an order exists. There is no body, so there is no mass assignment. The endpoint stays behind auth and CSRF.
- **Money and stock:** the cart is priced at today's `sellingPrice`, never the stored order price. Stock is only read here, not reserved. Checkout still enforces stock atomically (F5-AC5/AC7).
- **Concurrency:** the per-user lock serialises buy-again against checkout and against other buy-again calls. A race with a plain K2 add is mapped to `409` CART_ITEM_EXISTS and rolled back.
- **Performance:** one query for the order and its items, and one batch load of the products. There is no N+1 (an order has fewer than 100 lines).
- **Accessibility:** the toasts are polite live announcements, and each card's button has a distinct accessible name.
- **Migration:** none.

## Out of scope
Raising the quantity of lines already in the cart, re-ordering at the old price, buy-again for a single item, going straight to checkout, and buy-again in the admin order views.

## Conflicts
None. Adding to the cart is a shopper ability (PRD §4), and this touches none of the PRD §3 non-goals.
