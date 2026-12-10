VERDICT: PASS

All F13 flows work from the code: heart toggle with aria-pressed and toasts, guest "Please log in" with ?next=, /wishlist skeleton/empty/error+Retry/pagination, move/remove with disabled states, header and drawer link, proxy redirect, and logout drops the caches (queries.ts:101 removes everything except the session). The heart is a sibling of the image link, 44x44 px, and has a text label. Rows stack at 360 px.

1. [advisory] frontend/src/components/wishlist/WishlistRow.tsx:126-154 - When Remove or Move succeeds, the row unmounts and keyboard focus falls to the body. After the refetch, move focus to the list heading or the next row's first action. Pagination and the empty state also drop focus.
2. [advisory] frontend/src/components/wishlist/WishlistRow.tsx:89-91 - Row errors never handle 401 (session expired on the page). Reuse the guest toast ("Please log in" with link), as WishlistButton does at WishlistButton.tsx:19.
3. [advisory] frontend/src/components/wishlist/WishlistButton.tsx:48-50 - The success toasts do not name the product, but the row toast for Move does. Optional consistency only. Spec copy is matched exactly.
4. [advisory] frontend/src/components/wishlist/WishlistLink.tsx:290 - The header heart is `hidden md:inline-flex`, so it only exists in the drawer below 768 px. This matches the spec. The cart icon is visible at 360 px but the wishlist is two taps away. Acceptable.
5. [advisory] frontend/src/components/wishlist/WishlistView.tsx:214-226 - The "Please log in" empty state is only reachable if the proxy is bypassed (session cookie present but expired). Fine as a fallback.
