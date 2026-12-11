# 066-buy-again: build

Builder report, round 1. Branch `factory/066-buy-again` (base `chore/57-factory-loop`). Spec: [spec.md](spec.md). Issue #66, PRD F15.

## What was built

**Backend (O6 `POST /api/orders/{id}/buy-again`)**
- `OrderController.buyAgain` → `OrderService.buyAgain(userId, orderId)`: `owned()` (404 for someone else's or an unknown order), then `orders.lockUser(userId)` (the checkout lock), then the order lines become `BuyAgainLine(productId, name on the order, quantity)` and go to `CartService.addAll`.
- `CartService.addAll(userId, lines)`: reads the cart's product ids after the lock, batch-loads the products with the new `CatalogService.productsById` (one `findAllById`, archived included), runs `BuyAgainPolicy.decide` per line, and inserts with `saveAndFlush`. A `DataIntegrityViolationException` (race with K2 on `uk_cart_items_user_product`) becomes `ApiException(CART_ITEM_EXISTS)`, and the caller's transaction rolls every insert back. A missing product counts as `UNAVAILABLE`. A product repeated in one order is added once; the repeat is `ALREADY_IN_CART`. Returns `BuyAgainResultDto(cart(userId), added, skipped)`, priced from today's `sellingPrice` through the existing `CartDto`.
- `BuyAgainPolicy` (pure Java, `cart` package): `UNAVAILABLE` (archived/gone) → `OUT_OF_STOCK` (stock ≤ 0) → `ALREADY_IN_CART`; the first that applies wins. Otherwise it adds `min(requested, stock, 99)`.
- New DTO records `BuyAgainResultDto`, `BuyAgainAddedDto`, `BuyAgainSkippedDto`, enum `BuyAgainSkipReason`, input record `BuyAgainLine`. No entity leaves a service. `CartItem` gets a package-private constructor that takes a quantity.
- No migration. Existing `cart_items` / `uk_cart_items_user_product` (V5) and `order_items` (V6) only.

**Frontend**
- `lib/types.ts`: the `BuyAgain*` types. `lib/queries.ts`: `useBuyAgain()` posts with no body and `onSuccess` runs `setQueryData(queryKeys.cart, result.cart)`.
- `components/order/BuyAgainButton.tsx`: a real `<button>` with "Buy again" plus `<span class="sr-only">order SF-…</span>`, "Adding…" + `disabled` + `aria-busy` while pending, at least 44 px tall (`min-h-11`), and the global `:focus-visible` ring. `toastBuyAgainResult` shows "Added N items to your cart" with a **View cart** link, plus up to 3 problem lines ("name: Only 2 added", "name: Out of stock", and so on) and "+N more". When nothing was added it shows the error toast "None of these items could be added" with the reasons. A 401 reuses `toastPleaseLogIn` (now exported from `use-cart-actions.tsx`). Other errors show the server's `detail`.
- `order-labels.ts`: `SKIP_REASON_LABEL` holds "No longer available", "Out of stock" and "Already in your cart".
- `OrderCard`: a new footer with View details and Buy again. Buy again is `w-full` below `sm` (full width under View details at 360 px) and inline from `sm` up. View details also gains `min-h-11`.
- `OrderDetailView`: Buy again sits in the header action row next to **Cancel order** (Cancel also gains `min-h-11`).

**Docs:** PRD F15 (new section after F12, noting that F13 and F14 are reserved), API_SPEC §1.3 (the new DTOs) and §5 (O6 row and rules), TEST_CASES (TC-ORD-32…38 with **Impl**, the summary count is now 245), UI_DESIGN §4 (`BuyAgainButton` row) and §5 (History and Order detail rows), TASK_TRACKER change log. DATABASE_DESIGN is unchanged because the schema did not change.

## Files changed

Backend main:
- `backend/src/main/java/com/shopflick/cart/BuyAgainPolicy.java` (new)
- `backend/src/main/java/com/shopflick/cart/BuyAgainSkipReason.java` (new)
- `backend/src/main/java/com/shopflick/cart/BuyAgainLine.java` (new)
- `backend/src/main/java/com/shopflick/cart/BuyAgainAddedDto.java` (new)
- `backend/src/main/java/com/shopflick/cart/BuyAgainSkippedDto.java` (new)
- `backend/src/main/java/com/shopflick/cart/BuyAgainResultDto.java` (new)
- `backend/src/main/java/com/shopflick/cart/CartItem.java`
- `backend/src/main/java/com/shopflick/cart/CartService.java`
- `backend/src/main/java/com/shopflick/catalog/CatalogService.java`
- `backend/src/main/java/com/shopflick/order/OrderController.java`
- `backend/src/main/java/com/shopflick/order/OrderService.java`

Backend tests:
- `backend/src/test/java/com/shopflick/order/OrderIntegrationTest.java`
- `backend/src/test/java/com/shopflick/order/OrderConcurrencyTest.java`
- `backend/src/test/java/com/shopflick/order/OrderTestSupport.java` (`buyAgain`, `cartQuantity` helpers)
- `backend/src/test/java/com/shopflick/cart/CartRulesTest.java`

Frontend:
- `frontend/src/components/order/BuyAgainButton.tsx` (new)
- `frontend/src/components/order/OrderCard.tsx`
- `frontend/src/components/order/OrderDetailView.tsx`
- `frontend/src/components/order/order-labels.ts`
- `frontend/src/components/order/Orders.test.tsx` (the two existing `OrderCard` tests now use `renderWithClient`, because the card holds a mutation; their assertions are unchanged)
- `frontend/src/components/cart/use-cart-actions.tsx` (`toastPleaseLogIn` exported)
- `frontend/src/lib/queries.ts`
- `frontend/src/lib/types.ts`

Docs: `docs/PRD.md`, `docs/API_SPEC.md`, `docs/TEST_CASES.md`, `docs/UI_DESIGN.md`, `docs/TASK_TRACKER.md`.

## Commits

- `f8d0cdc` feat(order): buy again from a past order (O6)
- `c3c4439` feat(order): Buy again button on order cards and the order page
- `849aa25` docs: F15 buy again in the PRD, API spec, test cases and UI design
- this file: docs(factory): build record for 066-buy-again

## Acceptance criteria → tests

| AC | Proven by |
|---|---|
| F15-AC1 any status, 200 with cart + added + skipped | `OrderIntegrationTest.buyAgainWorksInEveryStatus` (all 5 statuses, TC-ORD-34), `buyAgainPutsEveryLineBackAtTodaysPrice` (TC-ORD-32), `aCancelledOrderWorksAndNothingToAddIsStillOk` |
| F15-AC2 quantity `min(ordered, stock, 99)`, `quantity < requested` when lower | `OrderIntegrationTest.buyAgainPutsEveryLineBackAtTodaysPrice` (TC-ORD-32), `buyAgainSkipsWhatCannotBeBoughtAndCapsAtStock` (ordered 3, stock 2 → 2; TC-ORD-33), `CartRulesTest.buyAgainPolicySkipsWithAReasonAndCapsTheQuantity` (cap at stock and at 99; TC-ORD-37) |
| F15-AC3 UNAVAILABLE / OUT_OF_STOCK / ALREADY_IN_CART, in-cart quantity unchanged | `OrderIntegrationTest.buyAgainSkipsWhatCannotBeBoughtAndCapsAtStock` (TC-ORD-33), `CartRulesTest.buyAgainPolicySkipsWithAReasonAndCapsTheQuantity`, `buyAgainTreatsAMissingProductAsUnavailable` (TC-ORD-37) |
| F15-AC4 one transaction under `lockUser`, no duplicates, K2 race → 409, never 500 | `OrderConcurrencyTest.twoBuyAgainCallsAtOnceLeaveOneLinePerProduct` (10 rounds, both 200, one line per product, one call reports `ALREADY_IN_CART`; TC-ORD-36), `CartRulesTest.buyAgainTurnsARaceOnTheUniqueKeyIntoCartItemExists` (TC-ORD-37) |
| F15-AC5 nothing addable → 200, empty `added` | `OrderIntegrationTest.aCancelledOrderWorksAndNothingToAddIsStillOk` (TC-ORD-34) |
| F15-AC6 404 / 401 / 403 / 400, today's price, no body | `OrderIntegrationTest.buyAgainNeedsASessionTheCsrfTokenAndYourOwnOrder` (TC-ORD-35), `buyAgainPutsEveryLineBackAtTodaysPrice` (price changed after ordering, cart uses the new price; stock unchanged, no new order); `Orders.test.tsx` checks that the request body is empty |
| F15-AC7 button on every card and the detail page, "Adding…", disabled, `aria-busy` | `Orders.test.tsx` › Buy again › "shows Adding… while it runs…" (card), "lists up to three problems… on the order page" (detail) (TC-ORD-38) |
| F15-AC8 cart cache replaced (badge), success toast + View cart, partial list + "+N more", nothing-added error toast | `Orders.test.tsx` › Buy again: the first three tests (badge goes from hidden to 3 from the response; `getQueryData(cart)` equals `result.cart`) |
| F15-AC9 401 login toast, other errors show `detail` | `Orders.test.tsx` › Buy again › "asks a signed-out shopper to log in", "shows the server's detail for any other error" |

## Commands run

| Command | Result |
|---|---|
| `cd backend && ./mvnw -q -o test -Dtest='CartRulesTest,OrderIntegrationTest,OrderConcurrencyTest,ArchitectureTest' -Djacoco.skip=true` | First run: 1 failure. My expected subtotal in TC-ORD-32 was wrong (11195, the correct sum is 11194), so I fixed the test's arithmetic. Re-run: **pass** (CartRulesTest 6, OrderIntegrationTest 39, OrderConcurrencyTest 4, ArchitectureTest 15) |
| `cd backend && ./mvnw -q -o test -Dtest='CartIntegrationTest,CatalogIntegrationTest' -Djacoco.skip=true` | **pass** (regression check for the `CartService` / `CartItem` / `CatalogService` edits) |
| `cd /E/shopflick-rebuildv2/frontend && npx vitest run src/components/order/Orders.test.tsx` | **pass**, 14/14 after two fixes in my own new code: the sr-only name spacing, and seeding the session before render in the badge test |
| `npx vitest run src/components/order/ src/components/cart/` | 43/44. `CartActions.test.tsx` › "adds, toasts… one request for a double click" failed once under the parallel run. Run alone twice: **pass** 7/7 both times. It is a timing flake not related to this change (the only edit in that area is the `export` on `toastPleaseLogIn`) |
| `npm run lint` | **pass** |
| `npx tsc --noEmit` | Fails only in the stale, git-ignored `.next/dev/types/validator.ts`, which refers to `src/app/wishlist/page.js` from another job's dev build. These files are not part of this branch, and a clean CI checkout has no `.next`. With a temporary tsconfig that extends the real one and leaves out `.next`: **pass**, exit 0. The temporary file was deleted |

No `npm install`, e2e, `npm run build` or full `./mvnw verify` (CI runs the full gate). No servers were started.

## Known gaps / notes for reviewers

- **"Added N items" counts units** (the sum of the added quantities), matching the app's "Total items" and the badge, and not the number of product lines. It says "1 item" for a single unit.
- **Reason precedence** when several apply: UNAVAILABLE, then OUT_OF_STOCK, then ALREADY_IN_CART (the order in the spec). An archived product that is also in the cart is reported as `UNAVAILABLE`.
- **The 409 K2 race** is proven at unit level (`saveAndFlush` throws `DataIntegrityViolationException` → `CART_ITEM_EXISTS`). Exercising a real K2-versus-O6 race end to end is not deterministic because K2 does not take the user lock. The rollback relies on the standard `@Transactional` behaviour for a `RuntimeException`. `GlobalExceptionHandler` would map the raw exception to `CART_ITEM_EXISTS` through `ConstraintErrorCodes` in any case.
- **The 401 test checks the login link prefix** (`/login?next=`), because the `next` value comes from jsdom's `window.location`. The exact `next` encoding is already covered by `CartActions.test.tsx` for the shared `toastPleaseLogIn`.
- No e2e or axe case was added. The spec names none, and the existing history-page axe run in CI covers the new button's markup.

## Round 1 fixes

Inputs: `round-1/ci.md` (CHANGES) and the four reviews (security, ux, ui, code), all `VERDICT: PASS` with advisories only.

| Finding | Fix | Commit |
|---|---|---|
| ci.md: backend `SecurityMatrixIntegrationTest.everyRouteIsClassified` failed. The new `POST /api/orders/1/buy-again` was not in `ROUTES` | Added the route to `ROUTES` only, not to `PUBLIC`, so it is classified as authenticated. The other matrix tests now also run against it: guest → 401, shopper and admin not 401/403, and CSRF required. This adds coverage; no check was relaxed | `351bff9` |
| security #2 [advisory]: `productsById` returns archived products and could be misused | The Javadoc now says that archived products are included and that callers apply their own archived and ownership rules and never hand the entities to a controller | `351bff9` |
| ux #2 [advisory]: the default sonner duration is short for reaching View cart | The success, partial and nothing-added toasts now set `duration: 8000` | `351bff9` |
| security #1, code #1 [advisory]: the K2 race is proven at unit level only | Not changed. A deterministic integration test would need a test-only repository wrapper. This stays a known gap, as recorded above | — |
| security #3, code #2, code #3, ux #4 [advisory] | No change needed. The reviewers recorded these as by design or safe | — |
| ux #1 [advisory]: use `aria-disabled` so focus is kept | Not changed. The spec (F15-AC7) asks for the button to be disabled with `aria-busy`, and `AddToCartButton` follows the same pattern | — |
| ux #3, ux #5 [advisory]: a View cart link on the nothing-added toast, and "Only 2 of 5 added" | Not changed. Both are wording outside the F15-AC8 text and would need a spec change first | — |
| ui #1, ui #2 [advisory]: the compact button copies part of `PRIMARY_BUTTON` | Not changed. The compact size is intentional for the card footer, and the reviewer said it is not blocking | — |

Commands (round 1):

| Command | Result |
|---|---|
| `cd backend && ./mvnw -q -o test -Dtest='SecurityMatrixIntegrationTest,OrderIntegrationTest,CartRulesTest' -Djacoco.skip=true` | **pass** (SecurityMatrixIntegrationTest 5/5) |
| `cd /E/shopflick-rebuildv2/frontend && npx vitest run src/components/order/Orders.test.tsx` | **pass** 14/14 |
| `npm run lint` | **pass** |
| `npx tsc --noEmit` with a temporary tsconfig that leaves out the stale `.next` (deleted afterwards) | **pass** |
