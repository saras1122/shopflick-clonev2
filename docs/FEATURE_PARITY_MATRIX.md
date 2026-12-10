# ShopFlick v2: Feature Parity Matrix

This matrix answers one question: **for each thing v1 does, what does v2 do?** It is the checklist that keeps the rebuild from dropping features. Each row links to the v1 evidence (in [existing-system/](existing-system/)) and to the v2 acceptance criterion that covers it (in [PRD.md](PRD.md)).

## Decision codes

| Code | Meaning |
|---|---|
| **Keep** | Same behaviour in v2. It may look cleaner, but the user experiences the same thing |
| **Fix** | The behaviour is kept, but a v1 defect in it is corrected |
| **Complete** | v1 has UI or intent for this but no working behaviour. v2 makes it work |
| **Replace** | Same user-facing goal, different mechanism |
| **Drop** | Removed on purpose. The reason is given |
| **New** | Not in v1. Added because the rebuild needs it or it closes a real gap |

Rows marked **⚑** need your approval before the phase that builds them starts ([OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)). Until then the plan follows the recommended default shown here.

Totals, counting each row once by its first decision: **103 rows**. Keep 35, Fix 44, Complete 3, Replace 8, Drop 4, New 9. Three rows (P-83, P-89, P-90) also complete a v1 placeholder as a secondary decision.

---

## 1. Layout and navigation (v1 F1)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-01 | Black fixed header with hexagon "S" logo and "SHOPFLICK" wordmark in `#E6990B` | FEATURE_BREAKDOWN F1 | **Keep** (same brand colours) | F3-AC1 | TC-UI-01 |
| P-02 | Nav links HOME, ORDERS, CART | F1 | **Keep** | F3-AC1 | TC-UI-01 |
| P-03 | "SHOES" nav link goes to `/admin-panel` (leftover bug) | F1, `Header.js:85` | **Fix**: SHOES opens the shoes category | F3-AC2 | TC-UI-01 |
| P-04 | "ADMIN" link shown to everyone; non-admins get a toast | AUTH §7.1 | **Fix**: shown only to admins; the server enforces access | F3-AC3, F7-AC1 | TC-UI-02, TC-ADM-U-01, TC-ADM-P-01, TC-IMG-06, TC-ADM-O-01, TC-ANL-01 |
| P-05 | Header search navigates to `/search?q=` on every keystroke, not URL-encoded | F6 | **Fix**: live search kept, debounced 300 ms, URL-encoded | F2-AC9 | TC-CAT-21, TC-CAT-24 |
| P-06 | Login link or Logout button, depending on session | F1 | **Keep** | F1-AC9 | TC-AUTH-10, TC-AUTH-22 |
| P-07 | Nav links hidden below `md` (no mobile menu) | F1 | **Fix**: mobile menu | F3-AC4 | TC-UI-03 |
| P-08 | Footer with brand text and link columns; every link goes to `/`; social icons render empty | F1 | **Fix**: footer kept; links point to real pages or are removed; icons render | F3-AC5 | TC-UI-04 |
| P-09 | Toast notifications (top-centre) | F1 | **Keep** | F3-AC6 | TC-UI-05 |
| P-10 | Unknown URL shows React Router's default error screen | SYSTEM_DESIGN §2.1 | **Fix**: branded 404 page | F3-AC7 | TC-UI-06 |
| P-11 | Fonts "Hansen" / "Josefin Sans" referenced but never loaded | SYSTEM_DESIGN §2.4 | **Fix** ⚑: Josefin Sans loaded via `next/font`; "Hansen" substituted (Q9) | F3-AC1 | TC-UI-01 |

## 2. Accounts and sessions (v1 F2, F3)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-12 | Sign-up with name, email, password, confirm password (show/hide toggles) | F2 | **Keep** | F1-AC1 | TC-AUTH-01, TC-AUTH-03, TC-AUTH-21 |
| P-13 | Confirm password never compared | REQUIREMENTS FR-A4 | **Fix**: compared on client and server | F1-AC2 | TC-AUTH-02, TC-AUTH-21 |
| P-14 | Email uniqueness, case-sensitive | DATABASE_SCHEMA §1 | **Fix**: unique, trimmed, lower-cased | F1-AC3 | TC-AUTH-04 |
| P-15 | Duplicate email returns message `"error"`; failed sign-up shows no toast | F2 | **Fix**: `409` "An account with this email already exists", shown in the form | F1-AC4 | TC-AUTH-05, TC-AUTH-06, TC-AUTH-21 |
| P-16 | No password policy | AUTH §2 | **New** ⚑: 8–72 characters (Q4) | F1-AC5 | TC-AUTH-03 |
| P-17 | New users always `GENERAL` | FR-A3 | **Keep** | F1-AC6 | TC-AUTH-07 |
| P-18 | After sign-up, go to `/login` (no auto sign-in) | F2 | **Keep** | F1-AC7 | TC-AUTH-21, TC-AUTH-22 |
| P-19 | Login with email + password (show toggle) | F3 | **Keep** | F1-AC8 | TC-AUTH-08, TC-AUTH-09, TC-AUTH-21, TC-SEC-09 |
| P-20 | Login errors "User not found" vs "Please check Password" reveal registered emails | AUTH §3 | **Fix**: one message, "Email or password is incorrect" | F1-AC8 | TC-AUTH-08, TC-AUTH-09, TC-AUTH-21, TC-SEC-09 |
| P-21 | No rate limit or lockout | AUTH §3 | **New**: 5 failures in 15 min → 15-minute lockout, `429` | F1-AC10 | TC-AUTH-15, TC-AUTH-16 |
| P-22 | Session lasts 8 h (JWT), but expired tokens still pass the middleware | AUTH §4–5 | **Fix**: 8 h kept; an expired or invalid token means signed out | F1-AC11 | TC-AUTH-11, TC-AUTH-12, TC-AUTH-13, TC-AUTH-14 |
| P-23 | Session restored on page load (`/user-details`) | F3 | **Keep** (`GET /api/auth/me`) | F1-AC9 | TC-AUTH-10, TC-AUTH-22 |
| P-24 | Logout (GET, cookie cleared without matching flags) | AUTH §5 | **Fix**: `POST`, cookie cleared with the same attributes | F1-AC12 | TC-AUTH-17, TC-AUTH-22 |
| P-25 | "Forgot password?" link to an empty page | F14 | **Complete**: password reset by emailed link (logged, not sent; Q3) | F11-AC1…8 | TC-PWD-01, TC-PWD-02, TC-PWD-03, TC-PWD-04, TC-PWD-05, TC-PWD-06 +8 |
| P-26 | Roles GENERAL / ADMIN; ADMIN can only be set by editing MongoDB | AUTH §1 | **Complete**: first admin created from env vars at start-up; admins change roles in the UI | F1-AC13, F7-AC4 | TC-AUTH-18, TC-ADM-U-09, TC-ADM-U-10 |
| P-27 | Password hash returned by sign-up, user-details, all-users | AUTH §9 #7 | **Fix**: never returned | F1-AC14 | TC-AUTH-01, TC-AUTH-19, TC-ADM-U-03, TC-SEC-02 |
| P-28 | Typed password logged to browser console | AUTH §9 #12 | **Drop** (debug leftover) | Principles 5.6 | — |

## 3. Home page (v1 F4)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-29 | Banner carousel, 5 bundled images, auto-advance 12 s, no arrows | F4 | **Fix**: same images and timing; prev/next and dots shown only on keyboard focus, pause on focus (not hover, #37), reduced-motion support | F3-AC8 | TC-UI-07 |
| P-30 | "Shop by category" strip: one image per category, horizontal scroll with buttons, links to category page | F4 | **Keep**; the N+1 query becomes one query | F2-AC1, F3-AC9 | TC-CAT-01, TC-CAT-02, TC-UI-08 |
| P-31 | Promo blocks (`HomePage1`, `HomePage2`) with static images and copy | F4 | **Keep** ⚑ (copy unchanged until Q8 is answered) | F3-AC10 | TC-UI-09 |
| P-32 | "Top Shoes": first 6 shoes as cards with Add to Cart | F4 | **Keep** | F3-AC11 | TC-UI-10 |
| P-33 | "What's Trending": horizontal scroller of shoes | F4 | **Keep** | F3-AC12 | TC-UI-11 |
| P-34 | "Happy Customers" lorem-ipsum testimonials | F4 | **Keep** ⚑ section; text decided in Q8 | F3-AC10 | TC-UI-09 |
| P-35 | AOS scroll animations (loaded twice: npm + CDN) | F4, TECH §2 | **Replace**: CSS + IntersectionObserver, off under `prefers-reduced-motion` | F3-AC13 | TC-UI-12 |

## 4. Catalogue: category page, search, product page (v1 F5–F7)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-36 | 13 fixed categories (`Mouse` capitalised) in frontend code; backend accepts any string | REQUIREMENTS §4 | **Fix**: 13 categories in a `categories` table, slugs normalised (`mouse`), product category validated | F2-AC2 | TC-CAT-01 |
| P-37 | Category page: multi-select category checkboxes, reflected in URL (`?category=a&category=b`) | F5 | **Keep** (same URL format) | F2-AC3 | TC-CAT-04, TC-CAT-20, TC-CAT-24 |
| P-38 | Category page renders nothing below `lg` | F5 | **Fix**: responsive with a filter drawer on mobile | F2-AC4 | TC-CAT-20, TC-CAT-24 |
| P-39 | Sort by price low→high / high→low, client-side, lost after a filter change | F5 | **Fix**: server-side sort, kept in the URL across filter changes | F2-AC5 | TC-CAT-03, TC-CAT-05, TC-CAT-11, TC-CAT-20, TC-CAT-24 |
| P-40 | "Search Results : N" counter | F5 | **Keep** (total across pages) | F2-AC6 | TC-CAT-20, TC-CAT-24 |
| P-41 | No pagination anywhere | TECH §8 | **New**: server pagination (24 per page) with "Load more" | F2-AC7 | TC-CAT-03, TC-CAT-11, TC-CAT-20, TC-CAT-24 |
| P-42 | Search by product name OR category, case-insensitive substring | F6 | **Keep** | F2-AC8 | TC-CAT-06, TC-CAT-07, TC-CAT-08, TC-CAT-09, TC-CAT-10, TC-CAT-18 +1 |
| P-43 | Search input used as a raw regex (injection, crashes on `(`) | API §3.9 | **Fix**: escaped LIKE | F2-AC8 | TC-CAT-06, TC-CAT-07, TC-CAT-08, TC-CAT-09, TC-CAT-10, TC-CAT-18 +1 |
| P-44 | Empty search shows every product | API §3.9 | **Keep** | F2-AC8 | TC-CAT-06, TC-CAT-07, TC-CAT-08, TC-CAT-09, TC-CAT-10, TC-CAT-18 +1 |
| P-45 | "No Data Found...." empty state | F6 | **Keep** (clearer wording) | F2-AC10 | TC-CAT-20, TC-CAT-24 |
| P-46 | Product card: first image, brand/name, selling price, MRP struck through, "Add to Cart" or "Not Available" | F4 | **Keep** | F2-AC11 | TC-CAT-19, TC-CAT-24 |
| P-47 | Add to Cart on category/search cards throws `TypeError` after adding | F5 | **Fix** | F4-AC1 | TC-CART-01, TC-CART-14, TC-CART-20 |
| P-48 | Product page: gallery with thumbnails, hover/click to switch, 150 % hover zoom (desktop) | F7 | **Keep**; tap opens a lightbox on touch devices | F2-AC12 | TC-CAT-13, TC-CAT-22, TC-CAT-24 |
| P-49 | Product page: brand, name, category, MRP, selling price | F7 | **Keep** | F2-AC12 | TC-CAT-13, TC-CAT-22, TC-CAT-24 |
| P-50 | Static 4.5-star rating on every product | F7 | **Drop** ⚑: fake data (Principles 1.4; Q10) | — | — |
| P-51 | Hard-coded "Nehru jacket" description on every product | F7 | **Fix**: the product's real description | F2-AC13 | TC-CAT-22, TC-CAT-24 |
| P-52 | Product page always offers Add to Cart / Buy, even with no stock | F7 | **Fix**: "Not Available" when stock is 0 | F2-AC14 | TC-CAT-23, TC-CAT-24 |
| P-53 | "Buy" adds to cart then goes to `/cart`, even when adding failed | F7 | **Fix**: goes to the cart if the item was added or was already there; otherwise shows the error | F4-AC2 | TC-CART-15, TC-CART-20 |
| P-54 | Static "Delivery options" block (free delivery, 15-day return) | F7 | **Keep** ⚑ (static text; Q11) | F2-AC15 | TC-CAT-23, TC-CAT-24 |
| P-55 | "Recommended Product" row from the same category; links broken (relative path) | F7 | **Fix**: working links, current product excluded | F2-AC16 | TC-CAT-15, TC-CAT-23, TC-CAT-24 |
| P-56 | Product `description` never shown in the storefront | DATABASE_SCHEMA §2 | **Fix** (same as P-51) | F2-AC13 | TC-CAT-22, TC-CAT-24 |

## 5. Cart (v1 F8)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-57 | Add to cart, quantity 1; second add of the same product → "Already exits in Add to cart" | F8 | **Keep** (`409`, "Already in your cart") | F4-AC3 | TC-CART-03, TC-CART-04, TC-CART-13, TC-CART-14, TC-CART-20 |
| P-58 | Guest add → "Please Login...!" | F8 | **Keep** message intent; adds a link to sign in that returns to the page | F4-AC4 | TC-CART-02, TC-CART-13, TC-CART-14, TC-CART-20 |
| P-59 | `+` increases quantity only up to stock (checked in browser) | F8 | **Fix**: enforced on the server | F4-AC5 | TC-CART-06, TC-CART-07, TC-CART-13, TC-CART-16, TC-CART-20 |
| P-60 | `−` decreases quantity to minimum 1 | F8 | **Keep** (server-enforced) | F4-AC6 | TC-CART-08, TC-CART-13, TC-CART-16, TC-CART-20 |
| P-61 | Delete a line | F8 | **Keep** | F4-AC7 | TC-CART-09, TC-CART-13, TC-CART-20 |
| P-62 | Update/delete any cart line by id (no ownership check) | AUTH §9 #5 | **Fix**: own lines only, `404` otherwise | F4-AC8 | TC-CART-10, TC-CART-13, TC-CART-20 |
| P-63 | Summary: total quantity, total price | F8 | **Keep** (computed by server) | F4-AC9 | TC-CART-11, TC-CART-20 |
| P-64 | "Payment" button goes to `/booking` | F8 | **Fix**: relabelled "Proceed to checkout" (no payment exists) | F4-AC10 | TC-CART-17, TC-CART-20 |
| P-65 | Loading skeleton never shows | F8 | **Fix** | F4-AC11 | TC-CART-18, TC-CART-20 |
| P-66 | No cart count in the header | SYSTEM_DESIGN §2.2 | **New**: header cart badge | F4-AC12 | TC-CART-19, TC-CART-20 |

## 6. Checkout and orders (v1 F9)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-67 | Checkout page shows order items, item count, subtotal, **Tax = ₹100 constant**, total | F9 | **Keep** ⚑: a flat ₹100 fee, now set in server config and stored per order (Q5) | F5-AC1 | TC-ORD-U-01, TC-ORD-U-02, TC-ORD-U-03, TC-ORD-01, TC-ORD-25, TC-ORD-30 |
| P-68 | "Delivered By" fixed at `14-06-2024` | F9 | **Fix**: order date + N days (default 5), computed by the server | F5-AC2 | TC-ORD-U-06, TC-ORD-01, TC-ORD-25, TC-ORD-30 |
| P-69 | Static contact-info block with a fake address | F9 | **Keep** ⚑ (store contact text from config; Q8) | F5-AC3 | TC-ORD-01, TC-ORD-30 |
| P-70 | Shipping form: name, email, mobile, address, pincode, city, all required; button "SEND MESSAGE" | F9 | **Fix**: same fields, validated on the server (10-digit mobile, 6-digit pincode, email); button "Place order" | F5-AC4 | TC-ORD-03, TC-ORD-04, TC-ORD-24, TC-ORD-30 |
| P-71 | Mobile and pincode stored as numbers (leading zeros lost) | DATABASE_SCHEMA §4 | **Fix**: stored as strings | F5-AC4 | TC-ORD-03, TC-ORD-04, TC-ORD-24, TC-ORD-30 |
| P-72 | Per-line stock check in browser; orders what it can and skips the rest | F9, SYSTEM_DESIGN §6.4 | **Replace** ⚑: one server transaction, all-or-nothing; `409` lists lines short of stock (Q1) | F5-AC5 | TC-ORD-U-11, TC-ORD-08, TC-ORD-26, TC-ORD-30 |
| P-73 | Placing an order deletes **every user's** cart | FR-O4 | **Fix**: only the buyer's cart | F5-AC6 | TC-ORD-05, TC-ORD-30 |
| P-74 | Stock never reaches 0 (last unit never leaves) | FR-O3 | **Fix**: atomic decrement, reaches 0 | F5-AC7 | TC-ORD-06, TC-ORD-07, TC-ORD-14, TC-ORD-15, TC-ORD-16, TC-ORD-30 |
| P-75 | Order `userId` taken from the request body | AUTH §9 #6 | **Fix**: from the session | F5-AC8 | TC-ORD-11, TC-ORD-30 |
| P-76 | Unauthenticated stock-setting endpoint `/updateCoun` | AUTH §9 #4 | **Drop**: stock changes only through checkout, cancel and the admin product form | F5-AC7 | — |
| P-77 | New order lines start at `Pending` | FR-O5 | **Keep** | F5-AC9 | TC-ORD-02, TC-ORD-30 |
| P-78 | Result toast; then always navigate to `/` | F9 | **Replace**: order confirmation page with the order number | F5-AC10 | TC-ORD-02, TC-ORD-28, TC-ORD-30 |
| P-79 | Empty cart still reports "All products successfully ordered" | F9 | **Fix**: `409` "Your cart is empty" | F5-AC11 | TC-ORD-09, TC-ORD-30 |
| P-80 | No "order" entity; one document per cart line, grouped by minute | DATABASE_SCHEMA §4 | **Replace**: `orders` + `order_items`, with prices snapshotted | F5-AC12 | TC-ORD-U-04, TC-ORD-U-05, TC-ORD-U-07, TC-ORD-02, TC-ORD-30 |
| P-81 | Order email (Nodemailer code commented out) | FR-O7 | **Complete** ⚑: confirmation goes through `MailGateway`, which logs it (no real email; Q3) | F5-AC13 | TC-ORD-U-12, TC-ORD-17, TC-ORD-30 |
| P-82 | Two checkouts at once could both succeed | SYSTEM_DESIGN §6.4 | **Fix**: checkouts per user are serialised; a cart becomes at most one order | F5-AC14 | TC-ORD-13, TC-ORD-30 |

## 7. Order history (v1 F10)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-83 | `/history` → tabs **On Shipping** (status ≠ Delivered) and **Delivered**; `/history/cancelled` route renders the shipping list | F10 | **Keep** both tabs; **Complete** the Cancelled tab | F6-AC1, F6-AC2 | TC-ORD-18, TC-ORD-29, TC-ORD-30, TC-ADM-O-11, TC-ADM-O-14 |
| P-84 | Each "order" card shows the first 2 items, "Total Items: N", a status banner, a hard-coded "Order no.: 841" and a status label always reading "In TRANSIT" | F10 | **Fix**: same card, with the real order number, real status and a progress indicator; "+N more" links to the order detail page | F6-AC3, F6-AC4 | TC-ORD-27, TC-ORD-30, TC-ADM-O-14 |
| P-85 | Line totals use the product's **current** price | DATABASE_SCHEMA §4 | **Fix**: prices at the time of purchase | F6-AC5 | TC-ORD-20, TC-ORD-30 |
| P-86 | No cancel action | FR-O11 | **New** ⚑: the shopper can cancel while the order is `Pending`; stock is restored (Q2) | F6-AC6 | TC-ORD-U-08, TC-ORD-21, TC-ORD-22, TC-ORD-23, TC-ORD-28, TC-ORD-30 |
| P-87 | No order detail page | — | **New**: `/history/orders/[id]` | F6-AC7 | TC-ORD-19, TC-ORD-28, TC-ORD-30 |

## 8. Admin panel (v1 F11, F12, F13)

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-88 | Admin sidebar (user name, "ADMIN" label, links); always redirects to `all-users`; hidden on mobile; reachable by anyone via URL | F11 | **Fix**: same sidebar and paths; admin-only (server + route guard); deep links work; responsive | F7-AC1…3 | TC-ADM-U-01, TC-ADM-U-08, TC-ADM-U-10, TC-ADM-P-01, TC-IMG-06, TC-ADM-O-01 +1 |
| P-89 | All users table: Sr., Name, Email, Role, Created date; empty "Action" column | F11 | **Keep** table, plus pagination and search; **Complete** Action → change role | F7-AC4…6 | TC-ADM-U-02, TC-ADM-U-04, TC-ADM-U-05, TC-ADM-U-06, TC-ADM-U-07, TC-ADM-U-09 +1 |
| P-90 | All products grid (image, name, `Rs.` price, edit); Upload Product modal; Edit modal with the same form; empty image-preview component | F11 | **Keep** grid and both forms (pagination + search added); **Complete** image preview; prices shown with the INR formatter | F8-AC1…8 | TC-CAT-16, TC-ADM-P-02, TC-ADM-P-03, TC-ADM-P-04, TC-ADM-P-05, TC-ADM-P-06 +17 |
| P-91 | Product images uploaded from the browser straight to Cloudinary (unsigned preset) | F13 | **Replace** ⚑: uploaded to the backend, stored on a Docker volume, served from `/api/images/{id}` (Q6) | F8-AC4, F8-AC5 | TC-CAT-16, TC-ADM-P-18, TC-IMG-01, TC-IMG-02, TC-IMG-03, TC-IMG-04 +4 |
| P-92 | No product delete | FR-M4 | **New** ⚑: archive/unarchive (hidden from the shop, kept for past orders; Q12) | F8-AC9 | TC-ADM-P-11, TC-ADM-P-12, TC-ADM-P-18 |
| P-93 | Order status page: card per order line with city, pincode, quantity, user id, product id, status, edit modal; public API; list not refreshed after save | F11 | **Fix**: one row per order (number, customer, city, pincode, items, total, status), filter by status, admin-only, refreshes after save | F9-AC1…4 | TC-ADM-O-02, TC-ADM-O-03, TC-ADM-O-04, TC-ADM-O-05, TC-ADM-O-06, TC-ADM-O-10 +3 |
| P-94 | Status values Pending, Shipped, InTransit, Delivered, set freely in any direction | FR-M6 | **Fix** ⚑: same 4 plus Cancelled; forward-only transitions (Q2) | F9-AC5, F9-AC6 | TC-ORD-U-09, TC-ORD-U-10, TC-ADM-O-06, TC-ADM-O-07, TC-ADM-O-08, TC-ADM-O-09 +1 |
| P-95 | Analytics: Sales (lines/day), CityWise, Category, "Profit" (revenue/day); each a pie + bar chart; ranges 7 days / month / year / 5 years, but only "Last 7 Days" uses real data (and actually shows all days) | F12 | **Fix**: same 4 views and ranges, all with real data aggregated on the server; "Profit" renamed "Revenue" (no cost data exists); quantities counted correctly | F10-AC1…7 | TC-ANL-01, TC-ANL-02, TC-ANL-03, TC-ANL-04, TC-ANL-05, TC-ANL-06 +9 |

## 9. Platform and non-functional

| # | v1 behaviour | v1 evidence | v2 decision | v2 ref | Verified by |
|---|---|---|---|---|---|
| P-96 | INR formatting `en-IN`, 2 decimals | existing-system README | **Keep** (`formatINR`) | F3-AC14 | TC-UI-13 |
| P-97 | Response envelope `{message, data, success, error}`, HTTP status mostly 200 | API §1.1 | **Replace**: REST status codes + RFC 9457 problem details | ARCHITECTURE §5 | TC-F0-01, TC-F0-02 |
| P-98 | MongoDB | TECH §1 | **Replace**: H2 (file) + Flyway | ADR-0003 | TC-F0-12 |
| P-99 | Secrets committed in `.env` | TECH §4 | **Fix**: env vars, `.env.example` only | Principles 3.4 | TC-F0-09 |
| P-100 | Vercel (backend) / Netlify (frontend, inferred) | TECH §7 | **Replace**: Docker images + Compose | F0-AC5 | TC-F0-10 |
| P-101 | No tests (one stale CRA test) | REQUIREMENTS §2 | **New**: unit, integration, component, E2E tests with coverage gates | TEST_STRATEGY | TC-F0-11 |
| P-102 | Unused code: `HorizontalCardProduct`, `Logos`, `chart.js`, `react-chartjs-2`, `handleSubmit1`, server-side history grouping | F14 | **Drop** (dead code) | — | — |
| P-103 | Unreferenced product images (655 files) | existing-system README | **New** ⚑: a curated subset seeds the demo catalogue in `dev` (Q7) | F2-AC17 | TC-CAT-17 |

## Security fixes cross-reference

All 12 findings in [AUTH §9](existing-system/AUTHENTICATION_AND_AUTHORIZATION.md#9-security-findings-related-to-auth-consolidated) are closed by v2:

| v1 finding | Closed by |
|---|---|
| 1 Admin check never awaited | P-88, Principles 3.1 (server-side `ADMIN` role on `/api/admin/**`) |
| 2 Invalid JWT passes middleware | P-22 |
| 3 No role check on all-user / updatestatus | P-88, P-93 |
| 4 `adminOrder` and `updateCoun` public | P-76, P-93 |
| 5 Cart ownership | P-62 |
| 6 Client-supplied order `userId` | P-75 |
| 7 Password hashes returned | P-27 |
| 8 Logout cookie not cleared cross-site | P-24 |
| 9 Email enumeration on login | P-20 (sign-up still reveals it; accepted, see Q4) |
| 10 Admin UI reachable by URL | P-88 |
| 11 Secrets committed | P-99 |
| 12 Password logged to console | P-28 |
