# 059-wishlist: Wishlist (save products, move one to the cart)
Issue: #59   PRD section: F13 (new)

## Problem
Shoppers have no way to keep a product for later without putting it in the cart, which they then have to edit before checkout. A server-side wishlist lets a signed-in shopper save products with a heart, review them at `/wishlist`, remove them, and move one to the cart. The backend owns the rules: what can be saved, the cap, and the move.

## Acceptance criteria
| ID | Criterion |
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

## API
All endpoints need sign-in (not added to the public list in `SecurityConfig`; deny-by-default returns `401`) and the CSRF header on writes. New package `com.shopflick.wishlist`: `WishlistController`, `WishlistService`, `WishlistItemRepository`, entity `WishlistItem`, DTO records.

| # | Method & path | Request | Success | Errors |
|---|---|---|---|---|
| W1 | `GET /api/wishlist` | `page` (≥ 0), `size` (1–100, default 24) | `200` `PageResponse<WishlistItemDto>` | `400` VALIDATION_FAILED, `401` |
| W2 | `GET /api/wishlist/ids` | none | `200` `WishlistIdsDto` | `401` |
| W3 | `PUT /api/wishlist/items/{productId}` | none (id in path) | `204` (saved, or already saved) | `401`, `403` CSRF, `404` product unknown, malformed or archived, `409` WISHLIST_FULL |
| W4 | `DELETE /api/wishlist/items/{productId}` | none | `204` | `401`, `404` not in your wishlist |
| W5 | `POST /api/wishlist/items/{productId}/move-to-cart` | none | `200` `CartDto` | `401`, `404` not in your wishlist, or product archived, `409` OUT_OF_STOCK |

```ts
type WishlistItemDto = { product: ProductSummaryDto; savedAt: string; available: boolean };
type WishlistIdsDto  = { productIds: number[] };   // ≤ 100
```
The client never sends a price or stock. W5 reuses `CartService` (a new read-only `contains(userId, productId)` plus the existing `add`). It does not catch an exception from `add`, because that would mark the transaction rollback-only. New `ErrorCode.WISHLIST_FULL(409)`. `uk_wishlist_items_user_product` maps to an idempotent `204` in the service (catch the flush on save). Update API_SPEC §4a, ARCHITECTURE §3.6 and §4 (query keys `wishlist(page)` and `wishlistIds`).

## Data
`V8__wishlist.sql`. Q13 is "No", so the optional `V8__legacy_ids` row in DATABASE_DESIGN §2 moves to V9 in the docs.
```
wishlist_items(id BIGINT IDENTITY PK, user_id BIGINT NOT NULL FK users ON DELETE CASCADE,
  product_id BIGINT NOT NULL FK products, created_at TIMESTAMP WITH TIME ZONE NOT NULL,
  CONSTRAINT uk_wishlist_items_user_product UNIQUE (user_id, product_id))
INDEX ix_wishlist_items_user_created (user_id, created_at)
```
No money columns, because prices are always read live from `products`.

## UI
- **Route** `/wishlist` (`app/wishlist/page.tsx`), shopper only. New components in `components/wishlist/`: `WishlistButton` (the heart), `WishlistView`, `WishlistRow`, `WishlistLink` (header). Hooks in `lib/queries.ts`: `useWishlist(page)`, `useWishlistIds()` (enabled only when the session has a user), and `useSaveToWishlist`, `useRemoveFromWishlist`, `useMoveToCart`. Save and remove invalidate `wishlist` and `wishlistIds`. Move also invalidates `cart` and `checkoutPreview`.
- **Heart:** a `<button>` with a 44×44 px hit area, placed at the top right of the card image as a *sibling* of the image link, not nested inside it. Its `aria-label` is "Save <name> to wishlist" or "Remove <name> from wishlist", with `aria-pressed`. It is disabled while a request runs, and its focus ring is visible. On the product page it sits beside Add to Cart / Buy.
- **States:** the `<QueryState>` skeleton, empty and error-with-Retry states, and the existing `Pagination`. When the last item on a page above 0 is removed, the view goes back one page. Move to cart shows `aria-busy` while it runs, and its result is announced by a toast.
- **Layout:** at 360 px, rows stack (image above the text, buttons full width). At 1280 px, there is one row per item with the image, details, price and actions in a line. All buttons are reachable with Tab and work with Enter or Space.

## Tests
- **Backend MockMvc (`WishlistControllerTest`):** TC-WSH-1 W3 saves, then W1 lists the item (204, 200). TC-WSH-2 W3 twice gives one row. TC-WSH-3 W3 archived/unknown/malformed id → 404. TC-WSH-4 the 101st save → 409 WISHLIST_FULL. TC-WSH-5 W1 `size=101` / `page=-1` → 400. TC-WSH-6 every endpoint as a guest → 401, and W3/W4/W5 without CSRF → 403. TC-WSH-7 W4/W5 on another user's saved product → 404 (their row is untouched). TC-WSH-8 W5 success → 200 CartDto, and the item is gone from W1. TC-WSH-9 W5 already in cart → 200, item removed, cart quantity unchanged. TC-WSH-10 W5 stock 0 → 409, item kept. TC-WSH-11 W2 returns the ids.
- **Unit (`WishlistServiceTest`, Mockito):** TC-WSH-12 the cap check, the move orchestration (contains/add/delete order) and the duplicate-key race resolving to idempotent.
- **Integration:** TC-WSH-13 two concurrent saves of the same product leave one row and no 500.
- **Vitest + RTL + MSW:** TC-WSH-14 `WishlistButton` toggles `aria-pressed` and shows the toasts, and a guest sees the login toast. TC-WSH-15 `WishlistView` loading/empty/error/Retry states, and Remove. TC-WSH-16 Move to cart disabled for unavailable or out-of-stock items, and an enabled move updates the badge. TC-WSH-17 `proxy.test.ts` redirects `/wishlist`.
- Also: the ArchUnit layering test stays green, and the F1-AC14 DTO check is unaffected.

## Risks
- **Security:** keying by `(user_id from the session, productId)` means there is no client-supplied owner id. Missing rows are 404. The endpoints are not public, so guests get 401.
- **Concurrency:** a double-click or two tabs is handled by the unique constraint plus the idempotent catch. A concurrent cart add during W5 surfaces as 409 CART_ITEM_EXISTS, and the wishlist is unchanged (acceptable; the client refetches).
- **Money/stock:** W5 only reads stock through `CartService.add` and never decrements it. Prices are live.
- **Cap:** the count-then-insert can let two simultaneous saves reach 101. That is acceptable (soft cap), and it is documented.
- **Migration:** a new V8 only. The docs must renumber the unbuilt optional legacy-ids migration.
- **Performance:** W1 uses `catalog.summaries` (one query for products and images) and the `(user_id, created_at)` index. W2 is bounded at 100.
- **Accessibility:** there are no nested interactive elements in cards, and the heart has a text label, not just an icon.

## Out of scope
Guest (browser-stored) wishlists and merging them at sign-in, sharing a wishlist, price-drop or back-in-stock alerts, "move all to cart", moving from the cart to the wishlist, and the wishlist in admin or analytics.

## Conflicts
None. The feature is not a PRD §3 non-goal. It needs the new PRD section F13 (Principles §1.3), which this job adds through issue #59 (labelled `prd`).
