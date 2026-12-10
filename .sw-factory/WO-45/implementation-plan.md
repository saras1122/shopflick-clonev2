<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-45

**Work Order:** WO-45 — feat(ui): professional look and animation for the admin panel

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #45 and PR #46. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #45 as written

#### Problem
The owner wants `/admin-panel/*` to look as professional and animated as the shopper pages (#39, #41, #43).

#### Plan
Restyle only. Routes, data, labels, roles and behaviour stay as they are, so the existing unit and e2e selectors keep working.

1. **Shell:**
   - A slate-100 page and a dark sidebar card (black, like the header) that stays in view while scrolling.
   - At the top of the sidebar: the amber avatar initial, the name and an ADMIN badge.
   - Each link gets an icon: All users, All products, Order status, and the four analytics pages.
   - The current page is highlighted in amber; hover colours change smoothly.
   - The content area rises in again on every page change. The mobile drawer works as before.
2. **Page titles:** v1's serif (`font-v1`) in `text-heading`.
3. **Tables (`DataTable`):**
   - Rounded-xl card, slate header, and rows that highlight on hover.
   - Rows rise in one after another, also on page and filter changes.
   - `Pagination` buttons match.
4. **Search boxes and filters:** white, with a focus ring and a light shadow.
5. **All products:**
   - Cards in the shopper style: they lift on hover, the image zooms, and they rise in turn.
   - "Add product" becomes `PRIMARY_BUTTON`.
6. **Analytics:**
   - Chart figures become cards that rise in.
   - The period selector becomes a segmented control.
7. **Access messages** (log in, no access) become an `EmptyState` with an icon.
8. Every motion is off under `prefers-reduced-motion`.

#### Tests
- Existing admin unit tests and e2e specs (admin-users, admin-products, admin-orders, a11y sweep) pass unchanged.
- New tests cover the nav icons being hidden from assistive technology and the current link's styling hook.

## Plan comments on issue #45

### Comment by saras1122 on 2026-12-10

Plan update: the admin pages also export `instant = false`. AdminShell waits for the browser-side role check, so Next 16's dev instant-navigation check dropped the page segment ("Could not validate that a segment… has instant navigation"), and that came with a hydration warning. This opt-out is what the Next docs recommend for pages that block on purpose. The first row of admin product images also loads eagerly, which fixes the LCP warning.
