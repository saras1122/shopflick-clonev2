<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-39

**Work Order:** WO-39 — feat(ui): match the live v1 booking page

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #39 and PR #40. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #39 as written

#### Problem
`/booking` (checkout) does not look like v1's OrderPage. v1 slides its sections in as they scroll into view (AOS `fade-left` and `fade-right`) and uses large serif slate-teal headings, bordered item rows, a white shadowed payment card, plain contact text with teal sub-headings, and a full-width shipping form with a teal submit button. v2 shows four plain cards with no animation.

#### Plan
Restyle only. Behaviour, data, validation, labels and the 409 handling stay as they are.

1. **Animation.** `Reveal` gets a `from` prop (`up` by default, plus `left` and `right`). On the booking page the left sections slide in from the left and the right ones from the right, as in v1. Reduced motion turns this off, and the page clips horizontal overflow during the slide.
2. **Layout.** v1's two rows: Order info beside Payment info, then Contact info beside Shipping info. The "Checkout" h1 stays for screen readers only, as v1 had no visible title. The page uses v1's slate-100 background.
3. **Headings.** 2.5 rem `font-v1` serif in `text-heading`, shown as "Order INFO", "Payment INFO", "CONTACT INFO" and "Shipping INFO". The capitals are CSS, so the regions keep their accessible names.
4. **Order rows.** White, slate-300 border, a 128 px slate image box, the name in text-lg, the price in red-600.
5. **Payment card.** White, rounded-lg, shadow-lg. Red-600 labels and slate-600 values in text-lg.
6. **Contact info.** Plain text on the page, with uppercase teal sub-headings. Teal-700 replaces v1's #1cbbb4, which fails contrast.
7. **Shipping form.** Full-width bordered inputs with their labels kept (v1 used placeholders only). An uppercase teal-700 submit button that turns red on hover, as in v1.

#### Tests
- `Checkout.test.tsx` passes unchanged.
- New unit tests cover `Reveal`'s `from` directions.
- e2e and the axe sweep pass.

#### Plan update (owner, 2026-12-10): professional polish
This keeps v1's identity (the serif page title, the slide-in, the amber accent) in a modern checkout layout. It replaces items 2–7 above.

- **Header:** a visible "Checkout" title, a step indicator (Cart ✓ → Checkout → Confirmation, `aria-current="step"`) and a "Back to cart" link.
- **Left column**, sliding in from the left:
  - A **Shipping info** card. The fields are grouped in a 2-column grid: full name across the top, then email and mobile, address across, then city and pincode. A full-width **Place order** button sits at the bottom.
  - A smaller **Contact info** "Need help?" card with the store's address and phones.
- **Right column**, sliding in from the right and sticky on large screens: an **Order summary** card.
  - The items, each with a thumbnail, name, quantity and line total.
  - **Payment info**: Total Items, Total Amount, the fee, then Total emphasised above a rule, and Delivered by with a truck icon.
- White cards with rounded corners, a light border and shadow; headings with small icons.
- Region names, labels and the button name are unchanged, so tests and the 409 handling stay the same.
