VERDICT: PASS

# 066-buy-again: security review, round 1

Reviewer: security (separate from the builder). Diff reviewed: `git diff chore/57-factory-loop...factory/066-buy-again`. This job's base branch is `chore/57-factory-loop`, not `main`. I also read the spec and build record, GOVERNING_PRINCIPLES §2–§3, and the full current versions of `SecurityConfig`, `OrderService`, `CartService`, `OrderRepository.lockUser`, `ApiException` and `GlobalExceptionHandler`.

## Checklist

| Check | Result |
|---|---|
| New `/api` route authenticated | `POST /api/orders/{id}/buy-again` is not on any permit list in `SecurityConfig` (lines 84–95), so `anyRequest().authenticated()` applies. `SecurityConfig` is unchanged, and `/api/admin/**` stays `hasRole("ADMIN")`. The other filter chains (`/api/test/mail` with the e2e profile, `/h2-console/**` with the dev profile) do not match this path. |
| Ownership in the service, 404 for other users | `OrderService.buyAgain` (OrderService.java:181) calls `owned()` → `findWithItemsByIdAndUserId(orderId, userId)`. Another user's order and an unknown id both throw `ApiException.notFound("Order")`, so the responses look the same. The cart is always the caller's: `userId` comes from `@AuthenticationPrincipal`. |
| Mass assignment | The endpoint takes no request body. `productId`, `requested` and `name` come from the stored `order_items`. The quantity is `min(requested, stock, 99)` on the server. Price comes from today's `sellingPrice` through `CartDto`. The client cannot set a price, stock, quantity, user id or status. |
| Validation / injection | The only input is the `long` path variable. A malformed id returns `400` problem JSON (tested). `productsById` uses `findAllById`, and `lockUser` is a bound native parameter, so no SQL or JPQL is built from strings. No `LIKE` is involved. |
| CSRF | It is still enforced. A request with a session but no CSRF token returns `403` (OrderIntegrationTest.java:416). The frontend sends the token through `api.post` in `lib/api.ts`. |
| No secrets or entities in output | The response is `BuyAgainResultDto` (records: `CartDto`, `BuyAgainAddedDto`, `BuyAgainSkippedDto`), with no entity. No logging was added. The toast shows product names as React text nodes, with no `dangerouslySetInnerHTML`. |
| Transactions and atomicity | `OrderService` is `@Transactional` at class level, and `CartService.addAll` joins the same transaction. `lockUser` (`SELECT … FOR UPDATE`) runs before the cart is read, so buy-again is serialised with checkout and with other buy-again calls. A race with K2 on `uk_cart_items_user_product` raises an `ApiException` (a `RuntimeException`) → `409 CART_ITEM_EXISTS`, and the whole transaction rolls back. Stock is only read, never decremented, and checkout still takes stock atomically. |
| 401 / 403 / 404 tests | `buyAgainNeedsASessionTheCsrfTokenAndYourOwnOrder` (OrderIntegrationTest.java:416) covers a guest → 401, missing CSRF → 403, another user's order → 404, an unknown id → 404, a malformed id → 400. It also checks that nothing reached `cart_items`. No role-based 403 applies, because this is a shopper endpoint, not an admin endpoint. |

## Findings

1. [advisory] `backend/src/test/java/com/shopflick/cart/CartRulesTest.java:97`: the K2-race → `409` path (F15-AC4) is tested only with a mocked repository. No integration test shows that the earlier inserts in the same call are actually rolled back. The code is correct by standard `@Transactional` rollback on a `RuntimeException`, and the builder notes that a real race cannot be reproduced reliably. Fix (optional, later): add a deterministic integration test. For example, spy or wrap `CartItemRepository` in a test configuration so that the second `saveAndFlush` first inserts the conflicting row through `jdbc`. Then assert `409` and `count("cart_items") == 0` for that user.

2. [advisory] `backend/src/main/java/com/shopflick/catalog/CatalogService.java:101`: `productsById` is a new public method that returns `Product` entities, archived ones included. It is used correctly here, service to service. A future controller or service that copies it could expose archived products. Fix (optional): make the Javadoc say that callers must apply their own archived and ownership rules, or narrow the return type to what `CartService` needs. The ArchUnit rules already stop an entity from reaching a controller.

3. [advisory] `backend/src/main/java/com/shopflick/order/OrderService.java:183`: `lockUser` serialises buy-again with checkout, but not with K2/K3/K4. That is by design (spec, Risks), and the unique key plus the 409 mapping covers K2. This is not a security defect. It is recorded so that nobody later assumes the lock covers every cart write.

No blocking findings.
