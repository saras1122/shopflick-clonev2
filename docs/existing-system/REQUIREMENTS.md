# ShopFlick: Requirements (as implemented)

These requirements were **reverse-engineered from the source code**. Each one has a status:

- ✅ **Implemented**: works as described.
- ⚠️ **Partial**: exists, but with gaps or defects that change its behaviour.
- ❌ **Not implemented**: there is UI or an intent for it, but no working behaviour.

Detailed workflows are in [FEATURE_BREAKDOWN.md](FEATURE_BREAKDOWN.md), and endpoint contracts are in
[API_DOCUMENTATION.md](API_DOCUMENTATION.md). This document lists *what* the system must do, not *how*.

---

## 1. Functional requirements

### 1.1 Accounts and sessions

| ID | Requirement | Status | Evidence / notes |
|---|---|---|---|
| FR-A1 | A visitor can register with name, email and password | ✅ | `POST /api/signup`, `frontend/src/pages/SignUp.js` |
| FR-A2 | Email must be unique across users | ✅ | Unique index on `users.email` (`backend/models/userModel.js:5-9`) and a pre-check in the controller |
| FR-A3 | New users always get role `GENERAL` | ✅ | `backend/controller/userSignUp.js:34` |
| FR-A4 | The "Confirm Password" field must match the password | ❌ | The field is collected but never compared (`frontend/src/pages/SignUp.js:107-130`) |
| FR-A5 | A user can log in with email and password | ✅ | `POST /api/signin` |
| FR-A6 | A session lasts up to 8 hours | ⚠️ | The JWT expires after 8 h, but the cookie has no expiry, and the middleware does not reject expired tokens (see [AUTH doc §4](AUTHENTICATION_AND_AUTHORIZATION.md#4-request-authentication-middleware)) |
| FR-A7 | The logged-in user is restored when the page reloads | ✅ | `App.js` calls `/api/user-details` on mount |
| FR-A8 | A user can log out | ⚠️ | Cookie is cleared without matching `secure`/`sameSite` options, so it may not clear in cross-site deployments (unverified) |
| FR-A9 | A user can reset a forgotten password | ❌ | `/forgot-password` route renders an empty `<div>` (`frontend/src/pages/ForgetPassword.js`) |
| FR-A10 | An admin can change another user's role | ❌ | `ChangeUserRole` component is empty. There is no API |

### 1.2 Catalogue and discovery

| ID | Requirement | Status | Evidence / notes |
|---|---|---|---|
| FR-C1 | Anyone can view all products, newest first | ✅ | `GET /api/get-product` |
| FR-C2 | The home page shows one representative product image per category | ✅ | `GET /api/get-categoryProduct` |
| FR-C3 | Anyone can list products of one category | ✅ | `POST /api/category-product` |
| FR-C4 | Anyone can filter products by one or more categories, and the selection is reflected in the URL | ⚠️ | Works only at the `lg` breakpoint and above. Below that the page renders nothing (`frontend/src/pages/CategoryProduct.js:99`) |
| FR-C5 | Results can be sorted by selling price, ascending or descending | ✅ | Client-side only (`CategoryProduct.js:77-89`) |
| FR-C6 | Anyone can search products by name or category (case-insensitive substring) | ✅ | `GET /api/search?q=` |
| FR-C7 | Anyone can view a product's details: images, brand, name, category, MRP, selling price | ⚠️ | The description shown is **hard-coded text**, not the product's `description` (`ProductDetails.js:229-235`). Rating stars are static |
| FR-C8 | A product with `currentQuantity <= 0` shows "Not Available" instead of "Add to Cart" in listing cards | ⚠️ | Only in listing cards. The product detail page always shows Add to Cart / Buy |
| FR-C9 | The product page recommends other products in the same category | ✅ | `VerticalCardProduct` with `category={data.category}` |

### 1.3 Cart

| ID | Requirement | Status | Evidence / notes |
|---|---|---|---|
| FR-K1 | A logged-in user can add a product to their cart (quantity starts at 1) | ✅ | `POST /api/addtocart` |
| FR-K2 | The same product cannot be added twice. The user is told it is already in the cart | ✅ | `addToCartController.js:8-18` |
| FR-K3 | Guests who try to add to cart are told to log in | ✅ | Middleware returns `"Please Login...!"`, and the client shows it as a toast |
| FR-K4 | A user can increase quantity, but never beyond available stock | ⚠️ | Checked on the client before update (`Cart.js:47-84`). The server does not enforce it |
| FR-K5 | A user can decrease quantity to a minimum of 1 | ✅ | Client-side guard `qty >= 2` (`Cart.js:88`) |
| FR-K6 | A user can remove a line from the cart | ✅ | `POST /api/delete-cart-product` |
| FR-K7 | The cart shows total quantity and total price (sellingPrice × qty) | ✅ | `Cart.js:136-137` |
| FR-K8 | A user can only change their own cart lines | ❌ | Update and delete filter by `_id` only, not by `userId` |

### 1.4 Checkout and orders

| ID | Requirement | Status | Evidence / notes |
|---|---|---|---|
| FR-O1 | A user must provide name, email, mobile, address, pincode and city to place an order | ✅ | Client-side `required` attributes plus a trim check (`OrderPage.js:25`). No server validation |
| FR-O2 | Each cart line is ordered only if enough stock exists at order time | ⚠️ | Checked on the client per line. Race conditions are possible (see [SYSTEM_DESIGN §6.4](SYSTEM_DESIGN.md#64-checkout-flow)) |
| FR-O3 | Ordering decrements product stock | ⚠️ | The client calls `/api/updateCoun`. A result of 0 is ignored, so the last unit never leaves stock |
| FR-O4 | After ordering, the user's cart is emptied | ⚠️ | **All users' carts are emptied** (`orderDetails.js:8`) |
| FR-O5 | New order lines start with status `Pending` | ✅ | Set by the client (`OrderPage.js:34`) |
| FR-O6 | Order summary shows item count, subtotal, tax and total | ⚠️ | Tax is a fixed `100`. "Delivered By" is a fixed `14-06-2024` (`OrderPage.js:186,194`) |
| FR-O7 | The user is notified by email when they order | ❌ | Nodemailer code is commented out (`orderDetails.js:10-43`) |
| FR-O8 | A user can see their order history, newest first | ✅ | `GET /api/historyALL` |
| FR-O9 | History is split into "On Shipping" (any status except Delivered) and "Delivered" | ✅ | `SHipping.js`, `Delivered.js` |
| FR-O10 | Online payment | ❌ | No payment integration exists |
| FR-O11 | A user can cancel an order | ❌ | A `/history/cancelled` route exists but renders the shipping list. There is no cancel action |

### 1.5 Administration

| ID | Requirement | Status | Evidence / notes |
|---|---|---|---|
| FR-M1 | Admin can list all users (name, email, role, created date) | ✅ | `GET /api/all-user`. The "Action" column is empty |
| FR-M2 | Admin can upload a product with name, brand, category, images, price, selling price, quantity and description | ✅ | `POST /api/upload-product`, with images on Cloudinary |
| FR-M3 | Admin can edit any product field, including images | ✅ | `POST /api/update-product` |
| FR-M4 | Admin can delete a product | ❌ | No endpoint or UI |
| FR-M5 | Admin can list all order lines with customer city, pincode, quantity, user id, product id and status | ✅ | `GET /api/adminOrder` |
| FR-M6 | Admin can change an order line's status to Pending, Shipped, InTransit or Delivered | ✅ | `POST /api/updatestatus`. The list does not refresh after saving |
| FR-M7 | Admin sees "Sales Analysis": order lines per day | ⚠️ | Only the "Last 7 Days" option uses real data, and it actually shows **all** days. Other options show hard-coded dummy data |
| FR-M8 | Admin sees order lines per city, per category, and revenue per day | ⚠️ | Computed on the client. The revenue figure ignores quantity and double-counts the first line of each day (see [FEATURE_BREAKDOWN F12](FEATURE_BREAKDOWN.md#f12-admin-analytics)) |
| FR-M9 | Only admins can open the admin panel | ⚠️ | Only the header "ADMIN" link checks the role. Typing `/admin-panel` in the address bar (or using the header "SHOES" link) skips the check |

---

## 2. Non-functional requirements (observed)

| Area | Observed implementation | Assessment |
|---|---|---|
| **Security: authentication** | JWT (HS256 by default) in an httpOnly, `Secure`, `SameSite=None` cookie. bcrypt hashing with cost 10 | Reasonable baseline, but the middleware calls `next()` even when verification fails |
| **Security: authorization** | Role stored on the user. Checked only in the client header link. The server permission check is broken (missing `await`) | **Not enforced** |
| **Security: data exposure** | Full user documents, including bcrypt hashes, are returned to clients | Weak |
| **Security: input handling** | No schema validation. Request bodies are saved or merged straight into documents. Search builds a `RegExp` from raw user input | Weak (mass assignment, regex injection) |
| **Security: secrets** | `backend/.env` and `frontend/.env` are committed to git. Commented code contains a hard-coded Gmail address and password | Weak |
| **Performance** | No pagination anywhere. The category overview runs one query per category (N+1). No indexes except `_id` and `users.email` | Fine for a small catalogue only |
| **Consistency** | No transactions. Stock check, order insert and stock update are three separate client-initiated calls | Overselling possible under concurrency |
| **Availability** | `connectDB` swallows connection errors, and the server starts listening anyway | Server can run with no database |
| **Responsiveness** | Tailwind responsive classes. Admin panel (`md:flex hidden`) and category page (`hidden lg:grid`) are hidden on small screens | Partial mobile support |
| **Observability** | `console.log` only. No structured logging, request logging or error tracking | Minimal |
| **Localisation** | INR currency via `Intl.NumberFormat('en-IN')`. English UI | Single locale |
| **Accessibility** | Many `<img>` without `alt`. Icon-only buttons without labels | Not addressed |
| **Testing** | One stale CRA test (`App.test.js` looks for "learn react"). No backend tests | None effective |

---

## 3. User roles and permissions

### 3.1 Intended permissions (from the UI design)

| Capability | Guest | GENERAL | ADMIN |
|---|:-:|:-:|:-:|
| Browse / search / view products | ✅ | ✅ | ✅ |
| Sign up / log in | ✅ | — | — |
| Cart, checkout, order history | ❌ | ✅ | ✅ |
| Admin panel (users, products, order status, analytics) | ❌ | ❌ | ✅ |

### 3.2 Permissions as enforced by the backend

| Endpoint group | Who can actually call it |
|---|---|
| Catalogue reads, search, filter, `productdet` | Anyone |
| `updateCoun` (set product stock) | **Anyone, unauthenticated** |
| `adminOrder` (all orders with customer PII) | **Anyone, unauthenticated** |
| `upload-product`, `update-product` | Anyone with a cookie named `token`. The admin check is ineffective |
| `all-user` (all users incl. password hashes) | Anyone with a cookie named `token` |
| `updatestatus` (modify any order line) | Anyone with a cookie named `token` |
| Cart endpoints | Anyone with a cookie named `token`. Update and delete do not check ownership |

"Anyone with a cookie named `token`" is literal: the middleware calls `next()` even when the JWT is invalid or
expired. See [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md).

---

## 4. Application constraints

- **Fixed category list.** 13 categories are hard-coded in `frontend/src/helpers/productCategory.js`: airpodes, camera, earphones, mobiles, `Mouse` (capital M, unlike the rest), printers, processor, refrigerator, speakers, trimmers, televisions, watches, shoes. The backend accepts any string.
- **Fixed order statuses.** `Pending`, `Shipped`, `InTransit`, `Delivered` are hard-coded in `frontend/src/helpers/updateCategory.js`. The backend accepts any string.
- **One product per cart line.** A product can appear only once per user cart. Quantity changes go through update.
- **No order entity.** An "order" is a set of `book` documents whose `createdAt` share the same minute (`YYYY-MM-DDTHH:MM`).
- **Single currency (INR)** and a single store (no multi-vendor).
- **Images must be on Cloudinary.** Upload uses an unsigned preset named `mern_product`, which must exist in the Cloudinary account.
- **Single allowed CORS origin** (`FRONTEND_URL`), with credentials.
- **Cookie requires HTTPS.** The `Secure` + `SameSite=None` cookie means login only works over HTTPS, or on `localhost`, where browsers treat `Secure` specially (browser-dependent, unverified).
