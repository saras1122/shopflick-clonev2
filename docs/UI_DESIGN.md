# ShopFlick v2: UI Design

This document is the reference for every UI pull request. It keeps v1's look (black header, amber accent, product-card grid) and fixes what v1 got wrong: no mobile layout, missing states, and no accessibility.

## 1. Design tokens (Tailwind 4 `@theme` in `app/globals.css`)

| Token | Value | Use | From v1 |
|---|---|---|---|
| `--color-brand` | `#E6990B` | Logo, accents, primary button background | Header logo/wordmark colour |
| `--color-brand-ink` | `#1A1200` | Text on brand backgrounds (contrast 9.6:1) | — |
| `--color-header` | `#000000` | Header and footer background | `bg-black` header |
| `--color-ink` | `#111827` | Body text | — |
| `--color-muted` | `#4B5563` | Secondary text (≥ 4.5:1 on white) | — |
| `--color-surface` | `#FFFFFF` / `#F9FAFB` | Page and card backgrounds | — |
| `--color-danger` | `#B91C1C` | Errors, "Not Available" | Red buttons |
| `--color-success` | `#15803D` | "Delivered", success toasts | — |
| `--font-display` | Josefin Sans (`next/font/google`) | Wordmark, headings | "Hansen"/"Josefin Sans" references (Q9) |
| `--font-body` | system-ui stack | Body | — |
| `--font-v1` | `"Times New Roman", Times, serif` | Home page headings, header wordmark and links (#37) | What the live v1 site shows: it named "Hansen"/"Josefin Sans" but never loaded them |
| `--color-page-home` / `--color-tile` | `#F7F8FA` / `#E2E8F0` | Home background / image boxes and category tiles (#37) | `customcolor`, `bg-slate-200` |
| `--color-offer` | `#8A2BE2` | Home card prices and Add to Cart pills (5.9:1 on white, #37) | `blueviolet` |
| `--color-heading` | `#42575E` | "Top Shoes", "What's Trending" (#37) | `#152f37cc` on the home background |
| Radius | `--radius-card: 0.75rem`, pill buttons `9999px` | Cards, search box, tabs | Rounded-full search and pills |
| Spacing | Tailwind default 4 px scale | | |
| Breakpoints | `sm 640`, `md 768`, `lg 1024`, `xl 1280` | Layout switches | v1 `md`/`lg` |

Text links are underlined on hover and focus, and meet 4.5:1 contrast. The focus ring is 2 px `--color-brand` with a 2 px offset, on every interactive element.

## 2. Route map

Every v1 path keeps working ([Principles 1.5](GOVERNING_PRINCIPLES.md#1-product-boundaries)).

| Path | Page | Access | v1 component |
|---|---|---|---|
| `/` | Home | all | `Home` |
| `/login` | Sign in (`?next=`) | guest | `Login` |
| `/sign-up` | Sign up | guest | `SignUp` |
| `/forgot-password` | Request reset | guest | `ForgetPassword` (empty) |
| `/reset-password?token=` | Set new password | guest | **new** |
| `/product-category?category=…&sort=…` | Shop / category browser | all | `CategoryProduct` |
| `/search?q=…` | Search results (same browser component) | all | `SearchProduct` |
| `/product/[id]` | Product details | all | `ProductDetails` |
| `/cart` | Cart | shopper | `Cart` |
| `/booking` | Checkout | shopper | `OrderPage` |
| `/history` | → redirect `/history/shipped` | shopper | `HistoryOrders` |
| `/history/shipped` | On Shipping tab | shopper | `SHipping` |
| `/history/delivered` | Delivered tab | shopper | `Delivered` |
| `/history/cancelled` | Cancelled tab | shopper | route existed, rendered shipping |
| `/history/orders/[id]` | Order detail / confirmation (`?placed=1`) | shopper (own) | **new** |
| `/admin-panel` | → redirect `/admin-panel/all-users` | admin | `AdminPanel` |
| `/admin-panel/all-users` | Users + role change | admin | `AllUsers` |
| `/admin-panel/all-products` | Products + create/edit/archive | admin | `AllProducts` |
| `/admin-panel/edit-productStatus` | Orders + status | admin | `ProductStatus` |
| `/admin-panel/charts` | Sales Analysis | admin | `Visits` |
| `/admin-panel/delivery-analysis` | CityWise Analysis | admin | `AnalysisDelivery` |
| `/admin-panel/category-analysis` | Category Analysis | admin | `Sales` |
| `/admin-panel/profit` | Revenue Analysis | admin | `Profit` |
| anything else | 404 | all | none (v1 showed the router error) |

Guards: `proxy.ts` sends cookie-less requests on shopper/admin paths to `/login?next=<path+query>`. The admin layout renders "No access" for non-admins. The server enforces all of it again.

## 3. Layout

### Header (all pages)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [⬡S] SHOPFLICK   HOME  ORDERS  CART(3)  SHOES  [ADMIN]   (🔍 Search here… ) Login │  ≥ 768 px
├──────────────────────────────────────────────────────────────────────────────┤
│ [☰]  [⬡S] SHOPFLICK                                  (🔍)   🛒3   Login       │  < 768 px
└──────────────────────────────────────────────────────────────────────────────┘
```

- Fixed, 64 px tall, black. Content starts below it.
- The cart badge (`CartBadge`) shows the total quantity. It is hidden at 0 and for guests.
- `ADMIN` is rendered only when `session.role === 'ADMIN'`.
- Search: a pill input with an amber search button. Typing updates `/search?q=` after 300 ms. On mobile, the search icon expands a full-width input.
- Mobile menu: a drawer with the same links, focus trapped, closes on Esc or route change.

### Footer

v1's brand text and link columns. Links go to `/`, `/product-category`, `/cart` and `/history`. v1's social links went nowhere, so they are removed. Icons come from `lucide-react`.

## 4. Components

| Component | Purpose | States |
|---|---|---|
| `ProductCard` (`grid` and `scroller` variants) | Image, brand, name, price, MRP, Add to Cart / Not Available | loading skeleton, out of stock |
| `ProductBrowser` | Filters (sidebar ≥ lg, drawer < lg), sort select, "N results", grid, Load more | loading, empty, error |
| `ProductGallery` + `ImageZoom` + `Lightbox` | Thumbnails, 150 % hover zoom (pointer: fine), lightbox (touch, admin preview) | single image, no image placeholder |
| `BannerCarousel` | 5 banners, 12 s, prev/next, pause, dots | reduced motion |
| `CategoryStrip`, `ProductScroller` | Horizontal scroll with buttons, scroll-snap | loading |
| `CartLine`, `CartSummary` | Quantity stepper (− n +), remove, warnings | pending mutation, unavailable |
| `CheckoutSummary`, `ShippingForm` | Preview totals and the 6-field form | validation, submitting, 409 shortage list |
| `OrderCard`, `OrderProgress`, `OrderTimeline` | History cards and detail | cancelled |
| `BuyAgainButton` (F15) | Puts a past order's items back in the cart (O6) and toasts the result | pending ("Adding…", disabled, `aria-busy`), success, partial (reasons, "+N more"), nothing added, 401 login toast, error |
| `QueryState` | Wraps loading / empty / error (retry) for every data view | — |
| `ConfirmDialog` | Cancel order, role change, archive | — |
| `DataTable` | Admin users and orders (sortable header, pagination) | loading, empty |
| `ProductForm`, `ImagePicker` | Create/edit product; multi-file picker with progress and per-file errors | uploading, too many, rejected type/size |
| `AnalyticsView` | Range radios, pie + bar (Recharts), data table | empty period |
| `Toaster` (sonner) | Top-centre toasts, `aria-live="polite"` | — |

## 5. Page patterns

| Page | Pattern |
|---|---|
| Home | Banner → "Shop by category" strip → promo block 1 → promo block 2 → "Top Shoes" grid (6) → "What's Trending" scroller → "Happy Customers". Order as in v1 (`Home.js`). Styled like the live v1 site (#37): banner at container width and full screen height with no visible arrows or dots (they show only on keyboard focus, WCAG 2.2.2), category heading beside rounded-square tiles, "Top Shoes" in 3 columns of raised `showcase` cards, "What's Trending" in flat `trending` cards, teal Happy Customers panel. Other pages keep the `grid` and `scroller` cards |
| Shop / search | Left filter column (Sort by: newest / price ↑ / price ↓; Category checkboxes), results header "N results", 2/3/4/5-column grid at sm/md/lg/xl |
| Product | Gallery left (thumbnails vertical ≥ lg, horizontal below), info right: brand pill, name, category, selling price (large) and MRP struck through, Add to Cart (outline) + Buy (filled), **Delivery options** block (default text: "Free delivery on all orders · 15 days free return", Q11), Description, then "Recommended products" scroller  Styled for #43: breadcrumb (Home / category / product), gallery card sliding in from the left (sticky ≥ lg), details from the right with blocks rising in turn: serif title, price with "N% off" badge (display only), stock badge, lifting Add to Cart / Buy, delivery perks as icon tiles, Description card |
| Cart | Lines left, sticky summary right (stacked on mobile): Total quantity, Total price, **Proceed to checkout** |
| Checkout (`/booking`) | Two columns as in v1: Order info + Payment info (items, amount, fee label, total, "Delivered by") and Contact info; Shipping info form with **Place order**. On 409 shortage: an inline alert lists the short lines with a "Review cart" link  Styled for #39: "Back to cart", serif "Checkout" title and progress steps (Cart ✓ → Checkout → Confirmation); left column slides in from the left (Shipping info card with grouped fields and a full-width Place order, then a "need help" Contact info card); right column slides in from the right and is sticky ≥ lg (Order summary: items, Payment info, emphasised Total, Delivered by) |
| History | Pill tabs: On Shipping · Delivered · Cancelled. Order cards: date/time + order number, 2 item rows, "+N more", totals, progress or status, then a footer with "View details" and **Buy again** (F15; dark button, at least 44 px tall, full width below View details under `sm`, inline at 1280 px; accessible name "Buy again order SF-…"; "Adding…" while it runs; the result is a sonner toast with a View cart link) |
| Order detail | Header (number, date, status, Buy again and Cancel button if allowed, in the action row), timeline, items table, shipping block, totals. `?placed=1` shows a success banner "Order placed" |
| Admin | Sidebar (avatar initial, name, "ADMIN", nav groups: Users · Products · Orders · Analytics ×4), content area. On mobile the sidebar becomes a drawer. Styled for #45: slate page, dark sticky sidebar card with an icon per link (decorative) and the current page in amber, content rising in on each page change, serif page titles, pill search boxes, lifting product cards, table rows rising in turn with an amber hover, segmented analytics period control and figure cards |
| Auth pages | Centred card: icon, form, show/hide toggles, links (Forgot password?, Sign up / Sign in) |

**Shopper pages (#39, #41).** Cart, checkout, order history, order detail and the shop share `components/ui/surface.tsx`: slate-100 page, serif `PageHeader`, white `CARD`s whose shadow lifts on hover, `CardHeading` with an amber icon badge, `CheckoutSteps` (Cart → Checkout → Confirmation), `EmptyState` and `PRIMARY_BUTTON`. Lists and cards rise in one after another (`RISE` + `riseDelay`, the `rise` keyframe in `globals.css`); every motion has `motion-reduce` turned off.

Every data view MUST render all three states through `QueryState`: loading (a skeleton matching the final layout), empty (a message plus the next action), error (the problem `detail` plus Retry).

## 6. Accessibility

Target: WCAG 2.2 AA.

- Semantic landmarks: `header`, `nav`, `main`, `footer`. One `h1` per page.
- Every input has a `<label>`. Errors are linked with `aria-describedby`, and the first invalid field receives focus on submit.
- Icon-only buttons have `aria-label`s (search, menu, quantity −/+, remove, carousel prev/next, lightbox close).
- Product images use the product name as `alt`. Decorative images use `alt=""`.
- Carousels: pausable, keyboard operable, `aria-roledescription="carousel"`, no auto-rotation under reduced motion.
- Dialogs and drawers trap focus, close on Esc, and return focus to the trigger.
- Charts have a visible-on-focus data table, plus a caption summarising the range.
- Colour is never the only signal: status badges include text.
- Target size at least 24 × 24 CSS px. Quantity buttons are 40 × 40.
- Automated: `@axe-core/playwright` on home, shop, product, cart, checkout, history, login and admin pages. Zero serious or critical violations is a CI gate from Phase 3.

## 7. Responsive checklist (every UI PR)

Screenshots at **360 px** and **1280 px** go in the PR. Check that there is no horizontal scrolling (except deliberate scrollers), that tap targets are large enough, that drawers work, and that sticky elements do not cover content.

## 8. Content

Static marketing copy (promo blocks, testimonials, delivery options) lives in `frontend/src/content/marketing.ts`. The store contact on `/booking` comes from configuration (`shopflick.order.store-contact`) through `GET /api/checkout/preview` (F5-AC3); its defaults are v1's address, email and phones, without v1's lorem-ipsum paragraph. Q8 and Q11 decide the final text. The default is v1's text verbatim.
