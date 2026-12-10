VERDICT: PASS

No blocking UI issues. Reviewed `git diff chore/57-factory-loop...factory/059-wishlist -- frontend` against docs/UI_DESIGN.md tokens and the existing cards/buttons.

1. [advisory] frontend/src/components/wishlist/WishlistButton.tsx:12 and :46 - `text-rose-600` is a raw Tailwind palette colour, not a theme token. The heart is the only rose element in the app. Contrast is fine (about 4.7:1 on white), but consider adding a `--color-heart` token in globals.css, or using `text-danger` (#b91c1c, which is already a token).
2. [advisory] frontend/src/components/wishlist/WishlistView.tsx:15 - the skeleton uses `animate-pulse` without `motion-reduce:animate-none`. Check whether the other skeletons do the same. If they differ, add `motion-reduce:animate-none`.
3. [advisory] frontend/src/components/wishlist/WishlistRow.tsx:14 and :66 - "Move to cart" uses `hover:brightness-95` on `bg-brand`. The existing primary and secondary buttons (PRIMARY_BUTTON, AddToCartButton) use the lift/shadow hover and `motion-reduce:transform-none`. Reuse the AddToCartButton button classes so hover, active and focus feel the same. This is not an accessibility issue.
4. [advisory] frontend/src/components/wishlist/WishlistRow.tsx:41 - the status text uses `text-danger` on a white card. This is ok for contrast (#b91c1c on white is about 6.5:1). Pair it with the disabled Move button, as it already is.
5. [advisory] frontend/src/components/wishlist/WishlistButton.tsx:44 - the `h-11 w-11` (44 px) tap target, `aria-pressed`, a per-product aria-label and the sibling-of-link placement are good. When the heart shows over a `bg-white/90` disc on tile-coloured images, contrast of the heart against the disc holds up.

Checks passed:
- Money goes through the shared `Price` component, which uses formatINR.
- Images go through `ProductImage`, which wraps next/image. The decorative `alt=""` is correct because the link is aria-hidden and the title link carries the name.
- Icons are lucide-react (Heart, LogIn).
- Spacing, radius and shadow reuse CARD, RISE, PageHeader, EmptyState and PRIMARY_BUTTON.
- Rows stack at phone width and sit on one line from `md` up. `min-w-0` and `line-clamp-2` prevent horizontal overflow at 360 px.
- RISE respects reduced motion.
- The header link is hidden below `md` and moves into the drawer.
- Brand and black header tokens are untouched, and there are no stray hex values.
