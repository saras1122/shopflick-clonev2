<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-43

**Work Order:** WO-43 — feat(ui): professional look and animation for the product page

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #43 and PR #44. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #43 as written

#### Problem
The owner wants `/product/[id]` to look as professional and animated as the shopper pages in #39 and #41.

#### Plan
Restyle only, on the shared `components/ui/surface.tsx` pieces. Data, labels, roles, region names and behaviour stay as they are.

1. **Page:**
   - Slate-100 background.
   - A breadcrumb (Home / category / product, `aria-current="page"`). It becomes the category link, so that link is no longer repeated under the title.
2. **Gallery:**
   - A white card that slides in from the left.
   - Thumbnails get a ring when active and scale up on hover.
   - The zoom and lightbox are unchanged.
3. **Info:**
   - Slides in from the right, and its blocks rise in one after another.
   - Brand pill, a serif title (v1's `font-v1`), then the price block: large price, struck MRP and a "N% off" badge. The badge is display only, worked out from the server's prices.
   - A stock badge: "In stock" or the existing "Not Available".
   - Add to Cart (outline) and Buy (`PRIMARY_BUTTON`) at full height, lifting on hover and pressing on click.
4. **Delivery options:** the same text, as a card with an icon tile for each perk.
5. **Description:** a card with a `CardHeading`.
6. **Recommendations:** a serif section heading over the scroller cards from #41.
7. Every motion is off under `prefers-reduced-motion`.

#### Tests
- `ProductView.test.tsx` passes unchanged.
- New tests cover the breadcrumb, the discount badge (and no badge without a discount) and the stock badge.
- e2e and the axe sweep pass.
