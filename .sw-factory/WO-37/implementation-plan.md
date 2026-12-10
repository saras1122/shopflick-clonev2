<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-37

**Work Order:** WO-37 — feat(ui): match the live v1 home page

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #37 and PR #38. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #37 as written

#### Problem
The v2 home page drifted from the live v1 site (https://back2-blush.vercel.app/): fonts, card style, the colour of prices and buttons, banner size, category tiles, the Happy Customers panel, and the header and footer as they appear on the page.

#### Plan
**Scope (owner, 2026-12-10): restyle the home page only.** Behaviour, routes, data and accessibility stay as they are. Other pages keep their current look, and the auth pages are explicitly excluded.

1. **Tokens (`globals.css`).** These are additions only; existing tokens do not change.
   - `--font-v1`: a serif stack. v1 named "Hansen" and "Josefin Sans" but never loaded them, so the live site renders in the browser's serif.
   - `--color-page-home` `#F7F8FA`, `--color-tile` (slate-200), `--color-heading` `#42575E`.
   - `--color-offer` `#8A2BE2`, v1's blueviolet: 5.9:1 against white.
2. **Header and footer** (as seen on the home page).
   - Header: serif wordmark and links; Login and Logout become a white-outlined pill that turns amber on hover.
   - Header links change colour on hover with no underline (owner feedback).
   - Footer: keeps the v2 design (owner feedback, 2026-12-10).
3. **Banner**: container width and full screen height, auto-rotating, as in v1 (owner feedback). Arrows and dots appear only on keyboard focus, so keyboard users can still stop and step through it (WCAG 2.2.2).
4. **Shop by category**: the heading sits to the left of rounded-square grey tiles.
5. **Promo blocks** use the body sans, as in v1.
6. **Top Shoes**: a 3-column grid of v1's raised cards. Each card has a slate image box, "By brand", a serif name, a violet price and a violet pill Add to Cart. The card is a new `showcase` variant of `ProductCard`.
7. **What's Trending**: v1's flat white cards, as a new `trending` variant. Shop and product pages keep the `grid` and `scroller` cards.
8. **Happy Customers**: v1's teal panel. A teal tint keeps white text at 4.5:1 or better.

#### Tests
- Existing unit and e2e tests pass unchanged.
- New unit tests cover the `showcase` and `trending` cards.
- The axe sweep passes unchanged.
