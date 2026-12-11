VERDICT: PASS

# 066-buy-again: security review, round 2

Reviewer: security (separate from the builder). Diff reviewed: `git diff chore/57-factory-loop...factory/066-buy-again`. The base branch for this job is `chore/57-factory-loop`, not `main`. I paid most attention to what changed since round 1 (`dad4f5c..a77e7f1`: `351bff9` and the record commits), and I re-checked the whole backend change. I also read the spec, build.md (including "Round 1 fixes"), the round-1 security review and ci.md, and GOVERNING_PRINCIPLES §2–§3. I read the current `SecurityConfig`, `OrderRepository.lockUser`, `BuyAgainButton.tsx`, and the V6 `order_items` schema in full.

## What changed since round 1

- `SecurityMatrixIntegrationTest.java:42`: `POST /api/orders/1/buy-again` was added to `ROUTES` and not to `PUBLIC`. The matrix now checks that a guest gets 401, that signed-in users are not refused, and that CSRF is required on this route. This tightens the checks and relaxes nothing.
- `CatalogService.java:100-103`: the Javadoc now says that `productsById` includes archived products, and that callers apply their own archived and ownership rules and never pass the entities to a controller. This covers round-1 advisory #2.
- `BuyAgainButton.tsx`: the toasts now set `duration: 8000`. This does not affect security.

## Checklist

| Check | Result |
|---|---|
| New `/api` route authenticated | `POST /api/orders/{id}/buy-again` does not match any `permitAll` matcher in `SecurityConfig`, so `anyRequest().authenticated()` applies. `SecurityConfig` is unchanged, and `/api/admin/**` is still `hasRole("ADMIN")`. The security matrix test now classifies the route as authenticated. |
| Ownership in the service, 404 for other users | `OrderService.buyAgain` (OrderService.java:181) calls `owned()` → `findWithItemsByIdAndUserId`. Another user's order and an unknown id give the same `404 NOT_FOUND`. The check runs before `lockUser`, so a stranger's request never takes the owner's lock. `userId` comes only from `@AuthenticationPrincipal` (OrderController.java:59). |
| Mass assignment | There is no request body. `productId`, `name` and `requested` come from the stored `order_items`. `product_id` is `NOT NULL` with a foreign key (V6), so the `long` unboxing cannot throw. The quantity is `min(requested, stock, 99)` on the server. The price is today's `sellingPrice`, set through `CartDto`. The client cannot set a price, stock, quantity, user id, role or status. |
| Validation and injection | The only input is the `long` path variable. A malformed id returns `400` problem JSON, which is tested. Products are loaded with `findAllById`, and `lockUser` uses a bound native parameter. No SQL or JPQL is built from strings, and there is no `LIKE`. |
| CSRF | Still enforced. A session with no token gets `403` (OrderIntegrationTest.java:416), and the matrix test now checks this as well. The frontend posts through `api.post`. |
| No secrets or entities in output | Only records are returned (`BuyAgainResultDto` → `CartDto`, `BuyAgainAddedDto`, `BuyAgainSkippedDto`). No logging was added. The toast shows product names as React text nodes, with no `dangerouslySetInnerHTML`. The login link reuses the existing `loginHref` with `encodeURIComponent`. |
| Transactions and atomicity | `OrderService` is `@Transactional` at class level, and `CartService.addAll` (CartService.java:60) joins the same transaction. `lockUser` (`SELECT … FOR UPDATE`) runs before the cart is read (CartService.java:61), so buy-again is serialised with checkout and with other buy-again calls. A race with K2 on the unique key is caught at `saveAndFlush` (CartService.java:79) and becomes `ApiException(CART_ITEM_EXISTS)`, which is a `RuntimeException`, so the whole transaction rolls back. Stock is only read, never decremented here. Checkout still takes stock with an atomic conditional update. |
| 401 / 403 / 404 tests | `buyAgainNeedsASessionTheCsrfTokenAndYourOwnOrder` (OrderIntegrationTest.java:416) covers a guest (401), a missing CSRF token (403), another user's order (404), an unknown id (404) and a malformed id (400). It also checks that `cart_items` stays empty. No role-based 403 applies because this is a shopper endpoint. The security matrix adds generic 401 and CSRF coverage. |

## Findings

1. [advisory] `backend/src/test/java/com/shopflick/cart/CartRulesTest.java:97`: this is carried over from round 1, and the builder recorded it as a known gap. The K2-race → `409` path has a test only with a mocked repository. No integration test shows that earlier inserts from the same call are rolled back. The code is correct: `@Transactional` rolls back on a `RuntimeException`, and `GlobalExceptionHandler` maps a raw unique-key violation to `CART_ITEM_EXISTS` in any case. Fix (optional, later): add a deterministic integration test. For example, wrap `CartItemRepository` in a test configuration so that the second `saveAndFlush` first inserts the conflicting row through `jdbc`. Then assert `409` and that the user has no rows in `cart_items`.

2. [advisory] `backend/src/main/java/com/shopflick/order/OrderService.java:183`: this is also carried over and is by design (see the spec's Risks). `lockUser` serialises buy-again with checkout, but not with K2, K3 or K4. The unique key plus the 409 mapping covers K2. It is recorded only so that nobody later assumes the lock covers every write to the cart.

There are no blocking findings.
