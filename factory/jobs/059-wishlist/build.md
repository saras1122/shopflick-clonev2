# Build: 059-wishlist (issue #59, PRD F13)

Branch `factory/059-wishlist`. Commits:

| Commit | What |
|---|---|
| `59de24c` | `feat(wishlist): wishlist API W1-W5 with V8 migration (#59)` |
| `83b1827` | `feat(wishlist): heart on every card and the product page, /wishlist page (#59)` |
| `1c22986` | `docs(wishlist): PRD F13, API_SPEC 4a, schema V8, TC-WSH-1..17, tracker (#59)` (also adds `WishlistLink.test.tsx`) |

## What was built

**Backend** (new package `com.shopflick.wishlist`)
- `V8__wishlist.sql`: `wishlist_items` with `uk_wishlist_items_user_product`, `fk_wishlist_items_user` (`ON DELETE CASCADE`), `fk_wishlist_items_product` and `ix_wishlist_items_user_created`. It has no money columns.
- `WishlistItem` entity, `WishlistItemRepository` (a paged `JOIN FETCH` list plus count query, ids limited to 100, count, exists, and a find by `(userId, productId)`), and the DTO records `WishlistItemDto` and `WishlistIdsDto`.
- `WishlistService`:
  - `list` (W1) uses `CatalogService.summaries` for the cards. `available` is `!archived`.
  - `ids` (W2) returns at most 100 ids.
  - `save` (W3): unknown, malformed or archived products give 404. Out-of-stock products can be saved. An existing row means nothing to do. Reaching 100 items gives `WISHLIST_FULL`.
    - The method runs with `Propagation.NOT_SUPPORTED`, so the insert gets its own transaction.
    - If that insert loses the race on the unique key, the `DataIntegrityViolationException` is caught. The method checks the row exists and returns, which gives the idempotent 204. No rollback-only outer transaction is left behind, so the call never returns 500.
  - `remove` (W4).
  - `moveToCart` (W5), in one transaction:
    1. Find the item the user owns. A missing one gives 404.
    2. `requireActiveProduct`. An archived product gives 404.
    3. `CartService.contains`. If false, call `CartService.add`. Exceptions from `add` are not caught.
    4. Delete the wishlist row and return the `CartDto`.
- `WishlistController`: `/api/wishlist`, `/ids`, `PUT|DELETE /items/{productId}`, `POST /items/{productId}/move-to-cart`. `productId` is a `String`, so a malformed id gives 404, as the spec requires. `page`/`size` use `@Min`/`@Max`, and out-of-range values give 400.
- `ErrorCode.WISHLIST_FULL(409)`. `CartService.contains(userId, productId)` is a new read-only method.
- `SecurityConfig` is unchanged. The new routes are not public, and deny-by-default gives 401.

**Frontend**
- `lib/types.ts`: `WishlistItemDto`, `WishlistIdsDto`.
- `lib/queries.ts`:
  - Keys `wishlist(page)` and `wishlistIds`, and `WISHLIST_PAGE_SIZE = 24`.
  - `useWishlist(page)` and `useWishlistIds()` are both enabled only when the session has a user.
  - `useSaveToWishlist` and `useRemoveFromWishlist` update the cached ids immediately, then invalidate `wishlist` and `wishlistIds`.
  - `useMoveToCart` puts the returned `CartDto` into `cart`, so the badge updates. It invalidates `wishlist`, `wishlistIds`, `cart` and `checkoutPreview`, and refetches the wishlist on error.
- `components/wishlist/`:
  - `WishlistButton`: the heart. It is a 44×44 `<button>` with `aria-pressed`. Its `aria-label` is "Save/Remove <name> to/from wishlist". It is disabled and `aria-busy` while the request runs. It shows the toasts, including the guest toast "Please log in" that links back to the current page.
  - `WishlistRow`: image, brand, name, `Price` (`formatINR`), and "Out of stock" or "No longer available". **Move to cart** is disabled when the item is unavailable or out of stock, and is `aria-busy` while it runs. **Remove** is always available. Rows stack below `md` (full-width buttons) and sit on one line from `md` up.
  - `WishlistView`: `QueryState` skeleton, empty ("Your wishlist is empty" + Shop now), error + Retry, and a signed-out prompt. It uses `?page=` (1-based) with `Pagination`, and goes back one page when a later page becomes empty.
  - `WishlistLink`: the header heart link (md+, sr-only "Wishlist") and a drawer row ("WISHLIST"). Shown to signed-in users only.
- `app/wishlist/page.tsx` (in `Suspense`).
- The heart is added to every card variant in `ProductCard.tsx`: grid and scroller, plus showcase and trending in `HomeCard`. It is a sibling of the image `<Link>` inside a `relative` wrapper, not nested in it.
- `ProductView.tsx`: the heart sits beside Add to Cart / Buy, and also shows when the product is out of stock.
- `SiteHeader.tsx` and `MobileNav.tsx` render `WishlistLink`. `proxy.ts` adds `/wishlist` to the matcher.
- `use-cart-actions.tsx`: `toastPleaseLogIn` is now exported for reuse. Its behaviour is unchanged.
- `test/server.ts`: a default MSW handler for `GET /api/wishlist/ids` (`{productIds: []}`), so existing signed-in component tests that render cards don't hit an unhandled request.

**Docs**
- PRD: new §5 F13 (AC1–12), the Users table and §7.
- API_SPEC: §1.3 DTOs and new §4a (W1–W5 and rules).
- ARCHITECTURE: the §2 layout, §3.6 (`WISHLIST_FULL`, plus the wishlist race row that maps to 204) and §4 (query keys `wishlist(page)` and `wishlistIds`, invalidation, route guard). §6 now reads "V1–V8 (V9 only if Q13 = yes)".
- DATABASE_DESIGN: ER diagram, the §2 table (V8 wishlist, with the optional legacy ids renumbered to **V9**), a V8 section, and the §3 integrity rules, §4 queries and §5 lifecycle.
- UI_DESIGN §2: the `/wishlist` route.
- IMPLEMENTATION_PLAN T9.07: renamed to `V9__legacy_ids.sql`.
- TEST_CASES: new §8a with TC-WSH-1…17, all with **Impl** filled. The area table and the total (238 → 255) are updated.
- TASK_TRACKER: dashboard row, T13.01–T13.05 and a change-log line.

## Files changed

Backend:
- `backend/src/main/resources/db/migration/V8__wishlist.sql` (new)
- `backend/src/main/java/com/shopflick/wishlist/{WishlistItem,WishlistItemRepository,WishlistItemDto,WishlistIdsDto,WishlistService,WishlistController}.java` (new)
- `backend/src/main/java/com/shopflick/common/ErrorCode.java`
- `backend/src/main/java/com/shopflick/cart/CartService.java`
- `backend/src/test/java/com/shopflick/wishlist/{WishlistControllerTest,WishlistServiceTest,WishlistConcurrencyTest}.java` (new)
- `backend/src/test/java/com/shopflick/config/SecurityMatrixIntegrationTest.java`: the 5 new routes are classified, which the test requires for every new route. No assertion is weakened.
- `backend/src/test/java/com/shopflick/config/MigrationIntegrationTest.java`: now also expects version "8".

Frontend:
- `frontend/src/app/wishlist/page.tsx` (new)
- `frontend/src/components/wishlist/{WishlistButton,WishlistRow,WishlistView,WishlistLink}.tsx` and `{WishlistButton,WishlistView,WishlistLink}.test.tsx` (new)
- `frontend/src/components/catalog/{ProductCard,ProductView}.tsx`
- `frontend/src/components/layout/{SiteHeader,MobileNav}.tsx`
- `frontend/src/components/cart/use-cart-actions.tsx`
- `frontend/src/lib/{queries,types}.ts`
- `frontend/src/{proxy,proxy.test}.ts`
- `frontend/src/test/server.ts`

Docs: `docs/{PRD,API_SPEC,ARCHITECTURE,DATABASE_DESIGN,UI_DESIGN,IMPLEMENTATION_PLAN,TEST_CASES,TASK_TRACKER}.md`

## Acceptance criteria → tests

| AC | Proved by |
|---|---|
| F13-AC1 | `WishlistControllerTest.saveThenListShowsTheItemWithLivePrices` (PUT 204), `removeOwnItemThenItIsGone` (DELETE 204); `WishlistButton.test.tsx`: toggle, `aria-pressed`, both toasts, disabled while pending, filled when already saved, present on all four card variants as a sibling of the image link |
| F13-AC2 | `WishlistControllerTest.savingTwiceKeepsOneRow`; `WishlistConcurrencyTest.simultaneousSavesLeaveOneRow` (4 parallel PUTs all return 204 and leave 1 row; the H2 23505 race really fired in the run); `WishlistServiceTest.losingTheDuplicateKeyRaceIsTheIdempotentAnswer`, `anotherIntegrityFailureIsNotSwallowed`, `anAlreadySavedProductIsNotCountedOrInsertedAgain` |
| F13-AC3 | `WishlistControllerTest.archivedUnknownAndMalformedProductsAreNotFoundButOutOfStockCanBeSaved`; `WishlistServiceTest.malformedIdsAreNotFoundWithoutTouchingTheDatabase` |
| F13-AC4 | `WishlistControllerTest.theHundredFirstSaveIsAConflict`; `WishlistServiceTest.theHundredFirstSaveIsRefusedAndNothingIsInserted`; `WishlistButton.test.tsx` (full toast) |
| F13-AC5 | `WishlistControllerTest.guestsAreUnauthenticatedAndWritesNeedTheCsrfToken`; `SecurityMatrixIntegrationTest` (guest 401 and CSRF 403 on every route); `WishlistButton.test.tsx` "asks a guest to log in" (link `/login?next=%2Fproduct%2F7%3Fref%3Dhome`) |
| F13-AC6 | `WishlistControllerTest.saveThenListShowsTheItemWithLivePrices` (live price, `savedAt`, `available=false` after archive, default size 24), `listIsNewestFirstAndPaged`, `pageOrSizeOutOfRangeIs400` (`size=101`, `size=0`, `page=-1`, `size=abc`); `WishlistView.test.tsx` (price via `formatINR`) |
| F13-AC7 | `WishlistControllerTest.idsListsTheSavedProducts`, `theHundredFirstSaveIsAConflict` (100 ids) |
| F13-AC8 | `WishlistView.test.tsx` "Wishlist page states": skeleton, rows, empty + shop link, error + Retry, signed-out prompt, Remove, `?page=` + Previous + back one page; "Move to cart": "Out of stock" / "No longer available" |
| F13-AC9 | `WishlistControllerTest.moveAddsOneUnitAndRemovesTheItem`, `moveOfAProductAlreadyInTheCartKeepsTheQuantity`; `WishlistServiceTest.moveAddsOneUnitThenRemovesTheItem` (`InOrder` contains → add → delete), `moveOfAProductAlreadyInTheCartOnlyRemovesTheItem`; `WishlistView.test.tsx` "moves an item" (`aria-busy`, badge goes to 1, row leaves, toast) |
| F13-AC10 | `WishlistControllerTest.moveOutOfStockOrArchivedKeepsTheItem`; `WishlistServiceTest.aFailedAddLeavesTheItemInTheWishlist`; `WishlistView.test.tsx` "is disabled for unavailable and out-of-stock items", "shows the server's message when the move is refused" |
| F13-AC11 | `WishlistControllerTest.anotherUsersSavedProductIsNotFoundAndUntouched` (intruder and admin get 404, the owner's row stays, nothing reaches the intruder's cart), `removeOwnItemThenItIsGone`; `WishlistServiceTest.someoneElsesOrAnUnsavedProductIsNotFound` |
| F13-AC12 | `proxy.test.ts` (TC-WSH-17 redirect, matcher); `WishlistLink.test.tsx` (hidden for guests, header link and drawer row for shoppers, logout drops the `wishlist`/`wishlistIds` caches) |

ArchUnit (`ArchitectureTest`) is green. The controller exchanges DTO records only, and the repository is used only by `WishlistService`.

## Commands run

| Command | Result |
|---|---|
| `cd backend && ./mvnw -q -o test -Dtest='WishlistServiceTest,WishlistControllerTest,WishlistConcurrencyTest,SecurityMatrixIntegrationTest,MigrationIntegrationTest,ArchitectureTest,CartIntegrationTest,CartRulesTest,ErrorCodeTest' -Djacoco.skip=true` | PASS: 9 classes, 86 tests, 0 failures |
| `cd /E/shopflick-rebuildv2/frontend && npx vitest run src/components/wishlist src/proxy.test.ts` | First run FAIL: a `vi.mock` hoisting error, and the badge test's `/api/cart` stub returned an empty cart on refetch. Both were test-setup issues and were fixed. Re-run PASS: 3 files, 18 tests |
| `npx vitest run src/components/catalog src/components/home src/components/layout src/components/cart src/lib src/components/order` | PASS: 20 files, 141 tests |
| `npx vitest run src/components/wishlist src/components/layout` (after adding `WishlistLink.test.tsx`) | PASS: 6 files, 35 tests |
| `npm run lint` / `npx eslint` | PASS (exit 0) |
| `npx tsc --noEmit` | PASS (exit 0) |
| `node tools/check-parity.mjs` | PASS (the TC-WSH rows cite only F13 criteria, so the matrix "Verified by" column is unchanged) |

Not run locally, as the builder rules say (CI runs the full gate): the full `./mvnw verify` with JaCoCo gates, `npm run check` with coverage, `npm run build`, and Playwright e2e. No dependency was added. No server was left running. Next did not create a `frontend/AGENTS.md`.

## Known gaps and decisions

- **Move when the product is already in the cart and has stock 0:** this returns 200 and removes the item. The archived check runs first and always gives 404. The stock check only happens through `CartService.add`, which is skipped when the cart already holds the product, because AC9 says "already in the cart → still removed, 200". This is documented in API_SPEC §4a.
- **Soft cap:** count-then-insert can let two simultaneous saves at 99 reach 101. The spec accepts this, and it is documented in API_SPEC §4a and DATABASE_DESIGN §3.
- **The heart is shown to guests,** and clicking it reaches the server (401) before the login toast appears (AC5). The ids query is disabled for guests, so a guest page makes no wishlist request until the heart is clicked.
- **No e2e or axe coverage:** the spec does not name any e2e or axe case for `/wishlist`, so `e2e/a11y-sweep.spec.ts` does not cover `/wishlist` yet.
- **Responsive layout not checked in a browser:** the 360 px (stacked) and 1280 px (one line) layouts come from Tailwind classes. No browser checked them.
- `app/wishlist/page.tsx` uses `<Suspense>` with no fallback, like the admin pages that read `useSearchParams`.
- `factory/jobs/059-wishlist/spec.md` is untracked and was not staged by the builder. The orchestrator owns it, as it owns `factory/board.json` and `factory/backlog.md`.
