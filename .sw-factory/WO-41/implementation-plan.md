<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-41

**Work Order:** WO-41 — feat(ui): professional look and animation for orders, cart and shop pages

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #41 and PR #42. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #41 as written

#### Problem
The owner wants `/history` (orders and order detail), `/cart` and `/product-category` and `/search` to look as professional as the new booking page (#39), with animation.

#### Plan
Restyle only. Data, routes, labels, roles and behaviour stay as they are, so the existing tests keep their selectors.

1. **Shared pieces** (`components/ui/surface.tsx`):
   - `CARD`: white, rounded-xl, light border, shadow that lifts on hover.
   - `CardHeading`: an amber icon badge plus the title.
   - `PageHeader`: the serif title (v1's `font-v1`) with an optional back link and aside.
   - `CheckoutSteps`: Cart → Checkout → Confirmation.
   - `RISE` and `riseDelay`: a staggered entrance. Reduced motion turns it off.
   - The booking page moves onto these pieces.
2. **Cart:**
   - Slate-100 page, a "Cart" title and the steps (Cart current).
   - Line cards rise in one after another, with a rounded slate image box and a pill quantity stepper.
   - A sticky Summary card with an emphasised total, a Proceed to checkout button that lifts on hover, and a Continue shopping link.
   - An empty state with an icon.
3. **Orders (`/history/*`):**
   - A serif "My orders" title and the status tabs as a segmented control.
   - Order cards rise in and lift on hover. Each has a header (number, date), the items, the progress, the totals and a "View details" button-style link.
   - An empty state with an icon.
4. **Order detail:** cards with icon headings (Items, Delivery, Status history) that rise in, a nicer timeline, and the placed banner sliding in.
5. **Shop / search:**
   - Slate-100 page and a serif title with the result count.
   - A sticky filter card.
   - Grid cards: rounded-xl, the image zooms on hover, the card lifts on hover and cards rise in one after another.

#### Tests
- Existing unit, e2e and axe tests pass unchanged.
- New tests cover `CheckoutSteps` and the shared stagger helper.
