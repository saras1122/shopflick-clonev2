<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-5

**Work Order:** WO-5 — feat: phase 4 - cart

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #5 and PR #17. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #5 as written

**PRD reference:** F4 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-57…P-66 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 4](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-4-cart-issue-5-f4)  
**Blocked by:** #3, #4

#### Goal
Signed-in shoppers keep a server-side cart that respects stock, from every card and the product page.

#### Acceptance criteria
- [ ] **F4-AC1** Add to Cart on any card or product page → `201`, the toast "Added to cart", and the header badge updates. No console errors
- [ ] **F4-AC2** **Buy** adds the product and opens `/cart`. If the product is already in the cart, it opens `/cart` without an error toast. Any other error stays on the page with a toast
- [ ] **F4-AC3** Adding a product already in the cart → `409` `CART_ITEM_EXISTS`, toast "Already in your cart". Two adds at the same moment give one line, enforced by a unique `(user_id, product_id)` constraint
- [ ] **F4-AC4** A guest who adds to cart gets `401`, and the toast "Please log in" with a link to `/login?next=<current page>`
- [ ] **F4-AC5** `PATCH /api/cart/items/{id}` with a quantity above stock → `409` `INSUFFICIENT_STOCK` (body says how many are available). In the UI, `+` is disabled when quantity = stock
- [ ] **F4-AC6** A quantity below 1 → `400`. In the UI, `−` is disabled at 1
- [ ] **F4-AC7** Removing a line → `204`, and the line disappears
- [ ] **F4-AC8** Reading, changing or removing another user's cart line → `404`
- [ ] **F4-AC9** `GET /api/cart` returns the lines (product summary, unit price, quantity, line total, `available`, `availableStock`) plus `totalQuantity` and `subtotal`, all computed by the server
- [ ] **F4-AC10** The summary button reads **Proceed to checkout**. It is disabled when the cart is empty or a line is unavailable
- [ ] **F4-AC11** The cart page has loading (skeleton), empty ("Your cart is empty" + link to shop) and error (retry) states
- [ ] **F4-AC12** The header badge shows the total quantity. It updates after add, change, remove, order and cancel, and disappears on logout
- [ ] **F4-AC13** Adding a product with stock 0 → `409` `OUT_OF_STOCK`. An archived or unknown product → `404`
- [ ] **F4-AC14** A line whose product now has less stock than its quantity, or is archived, is marked "Only N left" / "No longer available"

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T4.01 | DB | `V5__cart.sql` |
| T4.02 | BE | Cart service |
| T4.03 | BE | Cart controller K1–K4 |
| T4.04 | FE | Add to Cart / Buy wiring |
| T4.05 | FE | Cart page |
| T4.06 | FE | Header cart badge |
| T4.07 | QA | TC-CART-01…20, E2E cart |

**Risks:** double-click on Add (button disabled while pending + unique constraint). Quantity typed past stock in two tabs (server check). Another user's line id (404 test). Badge stale after an order (invalidate `cart` on order mutations; Phase 5 test).

**Exit:** F4-AC1…14 pass. `v2.0.0-alpha.2` tagged (Phases 3–4).

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #5

### Comment by saras1122 on 2026-12-09

##### Plan (station 3): Phase 4, cart

Sharpened from [IMPLEMENTATION_PLAN Phase 4](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-4-cart-issue-5-f4). Branch `feat/5-cart`, **stacked on `feat/4-catalog` (#14)**. It is rebased onto `main` after #14 merges, and the PR opens only then.

###### Database (T4.01)
`V5__cart.sql`, exactly as in DATABASE_DESIGN V5: `uk_cart_items_user_product`, `ck_cart_items_quantity` 1–99, cascade on user delete.

###### Backend (T4.02, T4.03): package `cart`
- **`CartItem` entity:** `userId` plus a `@ManyToOne Product` (read with `JOIN FETCH` for K1). `CartItemRepository` stays inside `cart`.
- **`CatalogService` gains two methods for other features:**
  - `requireActiveProduct(id)`: 404 if the product is unknown or archived;
  - `summaries(products)`: summaries with their thumbnails batch-loaded.
- **`CartService`:**
  - **add:**
    - product active, else 404;
    - stock 0 → 409 `OUT_OF_STOCK`;
    - existing line → 409 `CART_ITEM_EXISTS`;
    - a race hits `saveAndFlush` on the unique key, which `ConstraintErrorCodes` already maps to `CART_ITEM_EXISTS`.
  - **update:** quantity 1–99 (Bean Validation → 400); above stock → 409 `INSUFFICIENT_STOCK`, with `detail` "Only N left" and the property `available`.
  - **remove:** 204.
  - **Ownership:** a line that belongs to someone else is 404, never 403.
- **`CartTotals` (pure Java):**
  - `lineTotal = unitPrice × quantity`;
  - `available = !archived && stock ≥ quantity`;
  - `availableStock = archived ? 0 : stock`;
  - `totalQuantity` and `subtotal` summed over all lines.
- **`CartController` K1–K4:** K2 and K3 return the whole `CartDto`. Security already requires a session for `/api/cart/**`.

###### Frontend
- **`lib/queries`:**
  - `queryKeys.cart`;
  - `useCart()`, enabled only with a session;
  - `useAddToCart`, `useUpdateCartItem`, `useRemoveCartItem`: each writes the returned `CartDto` straight into the cache.
- **`AddToCartButton` (T4.04):**
  - success → toast "Added to cart";
  - 401 → "Please log in" with a **Log in** action to `/login?next=<current path+query>`;
  - 409 exists → "Already in your cart";
  - disabled while pending, so a double click sends one request.
- **Buy:** adds the product, then `/cart`. If the product is already in the cart, it goes straight to `/cart`. Any other error shows a toast and stays on the page.
- **`/cart` (T4.05):**
  - `CartLine`: image, name, unit price, stepper (− disabled at 1, + disabled at stock, both disabled while pending), Remove, and the warnings "Only N left" / "No longer available".
  - `CartSummary`: Total quantity, Total price, **Proceed to checkout**, a link to `/booking`. It is disabled when the cart is empty or a line is unavailable. `/booking` itself ships in Phase 5, which is next.
  - Skeleton, empty ("Your cart is empty" + link to the shop) and error/Retry states.
- **`CartBadge` (T4.06):** next to CART in the header and in the mobile bar. It shows `totalQuantity`, is hidden for guests and at 0, and disappears on logout because `queryClient.clear()` empties the cache.

###### Tests (T4.07)
- **Backend:** TC-CART-01…13 (`CartIntegrationTest`, `CartConcurrencyTest`, `CartServiceTest`, `CartTotalsTest`).
- **Frontend:** TC-CART-14…19 (Vitest + MSW).
- **E2E:** TC-CART-20, `e2e/cart.spec.ts` at 1280 and 360 px.

###### Risks
1. Double-click on Add: the button is disabled while pending, and the unique key backs it up.
2. Two tabs typing past stock: the server checks.
3. Another user's line id: 404, covered by a test.
4. The badge going stale after an order: Phase 5 invalidates `cart` on order mutations.

###### Out of scope
Checkout and `/booking` (Phase 5).
