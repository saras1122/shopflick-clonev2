# ShopFlick: Feature Breakdown

Each feature below lists its UI entry points, its workflow step by step, the API endpoints it calls, and any
defects or incomplete parts found in the code. Endpoint contracts are in [API_DOCUMENTATION.md](API_DOCUMENTATION.md),
and data shapes are in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## Feature index

| # | Feature | Primary files | Status |
|---|---|---|---|
| F1 | Global layout (header, footer, toasts) | `App.js`, `components/Header.js`, `components/Footer.js` | Working |
| F2 | Registration | `pages/SignUp.js`, `controller/userSignUp.js` | Working, with gaps |
| F3 | Login / logout / session restore | `pages/Login.js`, `App.js`, `controller/userSignin.js`, `userLogout.js`, `userDetails.js` | Working, with gaps |
| F4 | Home page | `pages/Home.js` and its components | Working |
| F5 | Category browsing and filter | `pages/CategoryProduct.js`, `controller/filterProduct.js` | Desktop only |
| F6 | Search | `components/Header.js`, `pages/SearchProduct.js`, `controller/searchProduct.js` | Working |
| F7 | Product details | `pages/ProductDetails.js`, `controller/getProductDetails.js` | Partly placeholder |
| F8 | Cart | `pages/Cart.js`, `helpers/addToCart.js`, cart controllers | Working, with gaps |
| F9 | Checkout and order placement | `pages/OrderPage.js`, `controller/orderDetails.js`, `updateProductCount.js` | Working, with serious defects |
| F10 | Order history | `pages/HistoryOrders.js`, `components/SHipping.js`, `components/Delivered.js` | Working, with placeholders |
| F11 | Admin: users, products, order status | `pages/AdminPanel.js`, `AllUsers.js`, `AllProducts.js`, `components/ProductStatus.js` … | Working, not secured |
| F12 | Admin analytics | `components/Visits.js`, `AnalysisDelivery.js`, `Sales.js`, `Profit.js` | Partly dummy data |
| F13 | Product image upload (Cloudinary) | `helpers/uploadImage.js` | Working |
| F14 | Unimplemented or placeholder features | various | Not implemented |

All frontend paths are under `frontend/src/`, and all backend paths are under `backend/`.

---

## F1. Global layout

- `App.js` wraps every route in a layout: `ToastContainer` (top-center), `Header`, `<main class="pt-16">` with `<Outlet/>`, and `Footer`.
- **Header** (`components/Header.js`):
  - Logo (react-icons hexagon "S" plus the text "SHOPFLICK").
  - Nav links: HOME `/`, ORDERS `/history`, CART `/cart`, **SHOES → `/admin-panel`** (line 85, apparently a leftover; it does not go to a shoes page and does not check the role), and ADMIN `/admin-panel` with a role check (lines 55-64, 88-95).
  - Search box (see F6).
  - Login link or Logout button, depending on `state.user.user._id`.
  - Nav links are `hidden md:flex`, so they are hidden on mobile.
- **Footer** (`components/Footer.js`): static brand text and link columns. Every link goes to `/`. Social icons use Font Awesome class names, but Font Awesome is never loaded, so the icons render empty.

## F2. Registration

**UI**: `/sign-up` → `pages/SignUp.js`

1. The user fills Name, Email, Password and Confirm Password. Both password fields have show/hide toggles.
2. On submit, the client sends `POST /api/signup` with `{ name, email, password, confirmpassword }`. There is no `credentials`, and none is needed.
3. Server (`controller/userSignUp.js`):
   1. Looks up an existing user by email. If one exists, it throws `Error("error")`, so the client receives `message: "error"`.
   2. Checks that email, password and name are present.
   3. Hashes the password with bcryptjs (salt rounds 10).
   4. Saves `{...req.body, role: "GENERAL", password: hash}`. Mongoose strict mode drops `confirmpassword`.
   5. Responds `201` with the saved user (including the hash).
4. Client: on `success`, it shows a toast and navigates to `/login`. **On failure nothing is shown** (there is no error toast).

**Gaps**: confirm-password is never compared, the duplicate-email message is just "error", and the user is not logged in automatically.

## F3. Login, logout, session restore

Full detail is in [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md). The user-facing behaviour:

- **Login** (`/login`, `pages/Login.js`): email and password (with a show toggle) → `POST /api/signin` with `credentials: 'include'`. On success: call `fetchUserDetails()` (from Context), show a toast, then navigate to `/`. On error: show an error toast ("User not found", "Please check Password", and so on). There is a "Forgot password?" link to an empty page.
- **Session restore**: `App.js` runs `fetchUserDetails()` once on mount (`GET /api/user-details`) and dispatches `setUserDetails(data)` into Redux.
- **Logout**: the header button → `GET /api/userLogout` → toast, `setUserDetails(null)`, navigate to `/`.

## F4. Home page

`pages/Home.js` renders these, top to bottom:

| Section | Component | Data source | Behaviour |
|---|---|---|---|
| Banner carousel | `BannerProduct` | 5 bundled images in `assest/banner/` | Auto-advances every 12 s (`BannerProduct.js:34-44`). The arrow icons are imported but no buttons are rendered |
| Shop by category | `CategoryList` | `GET /api/get-categoryProduct` | Horizontal scroller with left/right buttons. Each tile links to `/product-category?category=<cat>` |
| Promo blocks | `HomePage1`, `HomePage2` | Static images (`banner5/6.jfif`) | AOS animations, static "DINOS" marketing copy |
| Top Shoes | `CategoryWiseProductDisplay category="shoes"` | `POST /api/category-product` | Shows the first 6 products as cards with Add to Cart |
| What's Trending | `VerticalCardProduct category="shoes"` | `POST /api/category-product` | Horizontal scroller. The `heading` prop is ignored, and "What's Trending" is hard-coded (`VerticalCardProduct.js:47`) |
| Happy Customers | `Customers` | Static | Lorem ipsum testimonial block |

Product cards in these components show `productImage[0]`, brand/name, selling price and MRP. If
`currentQuantity > 0` they show an "Add to Cart" button that calls `helpers/addToCart.js` (see F8). Otherwise they
show "Not Available".

## F5. Category browsing and filter

**UI**: `/product-category?category=a&category=b` → `pages/CategoryProduct.js`

1. On load, it reads every `category` query parameter into a `{cat: true}` map.
2. A `useEffect` on the selection turns it into an array, stores it in `filterCategoryList`, and rewrites the URL (joined with `&&`, which `URLSearchParams` tolerates).
3. A `useEffect` on `filterCategoryList` calls `POST /api/filter-product` with `{ category: [...] }` (MongoDB `$in`).
4. The left sidebar has "Sort by" radios (price low→high, high→low) and a checkbox per category from `helpers/productCategory.js`.
5. Sorting is client-side. It sorts the current `data` array in place on `sellingPrice`.
6. Results are rendered with `VerticalCard`, with a "Search Results : N" counter.

**Gaps**:
- The whole page body is `hidden lg:grid` (line 99) and there is no mobile layout, so **nothing renders below the `lg` breakpoint**.
- A new filter result is not re-sorted. The radio stays selected, but the data comes back in database order.
- `VerticalCard`'s Add to Cart calls `fetchUserAddToCart()` from Context. That function is not provided, so it throws a `TypeError` *after* the item is added (`VerticalCard.js:14`).

## F6. Search

1. The header input's `onChange` calls `navigate('/search?q=<value>')` on every keystroke, or `/search` when the box is empty (`Header.js:44-53`). The value is not URL-encoded.
2. `pages/SearchProduct.js` calls `GET /api/search` plus the raw `location.search` whenever the location changes.
3. The server builds `new RegExp(q, 'i')` and matches `productName` OR `category`.
4. Results are shown with `VerticalCard`, or "No Data Found....".

**Notes**: an empty `q` matches every product. Regex metacharacters in the query are interpreted as regex syntax.

## F7. Product details

**UI**: `/product/:id` → `pages/ProductDetails.js`

1. `POST /api/product-details` with `{productId}` loads the product. The first image becomes the active image.
2. Image gallery: thumbnails on the side. Hovering or clicking sets the active image. Hovering over the main image shows a 150% zoom panel to the right (desktop only).
3. It shows brand, name, category, a **static 4.5-star rating**, MRP (struck through) and selling price.
4. **Add To Cart**: `addToCart(e, id)`, which shows a toast.
5. **Buy**: `addToCart(e, id)`, then navigate to `/cart`. If the item was already in the cart, the error toast shows but it still navigates.
6. A static "Delivery options" block (free delivery, 15-day return).
7. **Description**: a hard-coded paragraph about a "Van Heusen navy textured Nehru jacket" is shown for every product (lines 229-235). The product's real `description` field is never displayed anywhere in the storefront.
8. "Recommended Product": `VerticalCardProduct` for the same category.

**Gaps**: no stock check here (Add to Cart is always enabled). Recommended-product links use a relative path
`"product/" + id` (`VerticalCardProduct.js:81`). Inside the `/product/:id` route this probably resolves to
`/product/<id>/product/<id2>`, which matches no route. *(Inferred from React Router v6 relative-link rules; not verified at runtime.)*

## F8. Cart

**Add to cart**: `helpers/addToCart.js`, shared by all product cards and the product page.

```mermaid
sequenceDiagram
    participant UI as Product card / page
    participant API as POST /api/addtocart
    participant DB as addtocarts
    UI->>API: {productId} + cookie
    alt no cookie
        API-->>UI: 200 {error:true, "Please Login...!"}
    else
        API->>DB: findOne({productId, userId})
        alt exists
            API-->>UI: {error:true, "Already exits in Add to cart"}
        else
            API->>DB: insert {productId, userId, quantity:1}
            API-->>UI: {success:true, "Product Added in Cart"}
        end
    end
    UI->>UI: toast.success / toast.error
```

**Cart page** (`/cart`, `pages/Cart.js`):

1. Loads `GET /api/view-card-product`, which returns the user's cart lines with `productId` populated as the full product.
2. Each line shows image, name, category, unit price, line total, `−` / `+` buttons and a delete icon.
3. **Increase (`+`)**:
   1. `GET /api/productdet?productId=<product _id>` reads the current stock.
   2. If `currentQuantity > qty`, it sends `POST /api/update-cart-product` with `{_id: cartLineId, quantity: qty+1}` and reloads.
   3. Otherwise it shows the toast "No more items available".
4. **Decrease (`−`)**: only if `qty >= 2`. It sends `update-cart-product` with `qty-1`.
5. **Delete**: `POST /api/delete-cart-product` with `{_id: cartLineId}`.
6. **Summary**: total quantity and total price. The **Payment** button navigates to `/booking`.

**Gaps**: the loading skeleton never shows, because `setLoading(false)` runs before the fetch resolves (lines 40-44).
The server does not enforce stock or ownership on update and delete. A guest sees "No Data".

## F9. Checkout and order placement

**UI**: `/booking` → `pages/OrderPage.js`. It is reached from the Cart's "Payment" button. The route itself has no login check.

Page layout:
- **Order INFO**: read-only list of cart lines (image, name, raw selling price, quantity).
- **Payment INFO**: total items, total amount, **Tax = 100 (constant)**, Total = 100 + subtotal, **Delivered By = "14-06-2024" (constant)**.
- **CONTACT INFO**: static placeholder text and a fake address.
- **Shipping INFO** form: Full Name, E-mail, Mobile Number, Address, Pincode, City, all `required`. The submit button is labelled "SEND MESSAGE".

Submit workflow (`handleSubmit`, lines 23-109):

1. Reject if any field is blank after trimming (`alert`).
2. Turn each cart line into an order payload: `{productId: <populated product object>, productName, quantity, userId: cartLine.userId, status: "Pending", name, email, city, mnumber, pincode, address}`.
3. **For each line, one after another:**
   1. `GET /api/productdet?productId=<id>` reads the current stock.
   2. If `currentQuantity >= quantity`:
      - `POST /api/booking` with the payload. The server inserts one `book` document and then **deletes every document in `addtocarts`**.
      - If that succeeds, it increments `ordered` and sends `POST /api/updateCoun` with `{_id, quantity: currentQuantity - quantity}`. The server sets `currentQuantity`, **unless the new value is 0, in which case nothing changes**.
   3. Otherwise the line is skipped.
4. Result toast:
   - every line ordered → "All products successfully ordered."
   - exactly one line in the cart and it failed → "Products could not be ordered."
   - otherwise → "Some products could not be ordered."
5. Always navigate to `/` at the end (an earlier `navigate('/history')` is overridden immediately).

The detailed sequence diagram and race-condition analysis are in [SYSTEM_DESIGN.md §6.4](SYSTEM_DESIGN.md#64-checkout-flow).

**Defects**: the global cart wipe, stock that never reaches 0, a stock update that is unauthenticated and computed on
the client, no server-side validation, an empty cart that still reports "All products successfully ordered", and a
`handleSubmit1` function that is never used.

## F10. Order history

**UI**: `/history` → `pages/HistoryOrders.js`. On mount it immediately navigates to `/history/shipped`.

- Two pill tabs: **On Shipping** (`shipped`) and **Delivered** (`delivered`).
- The page renders its own descendant `<Routes>` (lines 93-97): `/shipped` → `SHipping`, `/delivered` → `Delivered`, `/cancelled` → `SHipping`. The `children` declared for `history` in `routes/index.js` are never rendered, because `HistoryOrders` has no `<Outlet/>`. *(Rendering through descendant Routes is inferred from React Router v6 behaviour; React Router may log a "no trailing *" warning.)*
- `HistoryOrders` also fetches history itself and keeps it in state, but never renders it (redundant fetch).

`SHipping` and `Delivered` each:
1. `GET /api/historyALL` returns all of the user's `book` documents, newest first, with the product populated.
2. Group them by `createdAt.slice(0,16)` (to the minute). Each group is treated as one "order".
3. Filter: `SHipping` keeps `status != 'Delivered'`, and `Delivered` keeps `status === 'Delivered'`.
4. For each group: a timestamp heading, **only the first 2 items** (`slice(0,2)`) with image, name, quantity and line total (sellingPrice × qty), a fixed status banner, "Total Items: N" (counts all items in the group), and **"Order no.: 841" (hard-coded)**. In `SHipping` the status label is always "In TRANSIT" / "Transit", whatever the real status.

## F11. Admin panel

**UI**: `/admin-panel` → `pages/AdminPanel.js`. The layout is `md:flex hidden`, so it is invisible on mobile.

- The sidebar shows the user's name and a hard-coded "ADMIN" label, plus NavLinks to the sub-pages below.
- On mount it **always navigates to `all-users`**, so deep links such as `/admin-panel/profit` are redirected on first load.
- There is **no role check in the component.** The only guard is the header ADMIN link.

| Sub-route | Component | Behaviour |
|---|---|---|
| `all-users` | `pages/AllUsers.js` | `GET /api/all-user` (with cookie). Table: Sr., Name, Email, Role, Created Date (`moment(...).format('LL')`). The "Action" header has no cells (the role editor is unimplemented) |
| `all-products` | `pages/AllProducts.js` | `GET /api/get-product`. Grid of `AdminProductCard` (image, name, `Rs.<sellingPrice>`, edit button). An "Upload Product" button opens the `UploadProduct` modal |
| (modal) Upload | `components/UploadProduct.js` | Form: name, brand, category (select from the 13), image upload to Cloudinary (multiple images, each removable), price, selling price, quantity (required), description → `POST /api/upload-product`. On success: toast, close, refetch |
| (modal) Edit | `components/AdminEditProduct.js` | Same form, pre-filled, with all fields required except description → `POST /api/update-product` sending the whole product (including `_id`). Clicking a thumbnail opens `DisplayImage`, which is an **empty component** |
| `edit-productStatus` | `components/ProductStatus.js` | `GET /api/adminOrder` (no cookie sent). Cards per order line: image, product name, city, pincode, quantity, userId, productId, status, and an edit button |
| (modal) Status | `components/EditStatus.js` | A select of Pending / Shipped / InTransit / Delivered (labelled "Category") → `POST /api/updatestatus` with the entire order document. On success: toast and close. **The list is not refetched.** The modal is rendered inside every card in the map, so N identical overlays stack up (only the visual result is unaffected) |
| `charts`, `delivery-analysis`, `category-analysis`, `profit` | see F12 | |

## F12. Admin analytics

All four views call `GET /api/adminOrder` (every order line, product populated), aggregate on the client, and
render a Recharts **PieChart** and **BarChart** of the same series. Each has a radio list taken from
`helpers/dateAnalysis.js` ("Last 7 Days", "Last Month", "Last Year", "Last 5 Years").

| Sidebar label | Component | Real-data series ("Last 7 Days") | Other radio options |
|---|---|---|---|
| Sales Analysis | `Visits.js` | Count of order lines per `createdAt` date. **Not limited to 7 days; all dates are included** | Hard-coded `dummyData` |
| CityWise Analysis | `AnalysisDelivery.js` | Count of order lines per `city` | Only the first option is shown (`slice(0,1)`) |
| Category Analysis | `Sales.js` | Count of order lines per `productId.category` | Only the first option is shown |
| Profit Analysis | `Profit.js` | Sum of `productId.sellingPrice` per date | Hard-coded `dummyData` |

**Calculation defects**: counts are per order *line*, not per order or per unit. "Profit" is really revenue at
*current* selling price, ignores `quantity`, and the first line of each day is counted twice (initialised with its
price, then added again; `Profit.js:50-52`). The series key is named `users` in every chart.

## F13. Product image upload (Cloudinary)

`helpers/uploadImage.js`:
1. Builds a `FormData` with `file` and `upload_preset = "mern_product"`.
2. `POST https://api.cloudinary.com/v1_1/<REACT_APP_CLOUD_NAME_CLOUDINARY>/image/upload` (unsigned upload, so no backend is involved).
3. Returns the Cloudinary JSON. The caller stores `response.url` (the `http` URL, not `secure_url`) in `productImage[]`.

There is no file-type or size validation, and no error handling. Images removed from a product are not deleted from Cloudinary.

## F14. Unimplemented, placeholder or unused functionality

| Item | Location | State |
|---|---|---|
| Forgot password | `pages/ForgetPassword.js` | Empty component. Route `/forgot-password` exists |
| Change user role | `components/ChangeUserRole.js` | Empty component, never rendered. No API |
| Full-screen image preview | `components/DisplayImage.js` | Empty component, rendered from `AdminEditProduct` |
| Order email notification | `backend/controller/orderDetails.js:10-43` | Commented out. Contains hard-coded Gmail credentials |
| Payment | — | Not present. "Payment" button only navigates |
| Cancelled orders tab | `/history/cancelled` | Renders the shipping list. No cancel feature |
| Product delete | — | Not present |
| `HorizontalCardProduct` | `components/HorizontalCardProduct.js` | Imported but not rendered (commented out in Home). Its Add to Cart handler is commented out |
| `Logos` SVG component | `components/Logos.js` | Never imported |
| `chart.js`, `react-chartjs-2` | `package.json` | Installed, never imported (Recharts is used) |
| Server-side history grouping | `controller/orderHistory.js:8-10,28-42` | Computed and `console.log`ged, not returned |
| `handleSubmit1`, `data1`, `total` state | `pages/OrderPage.js` | Unused or constant |
| ~680 product images | `frontend/src/assest/products/**` | Not referenced by any code. Possibly seed material uploaded to Cloudinary by hand (**unverified**) |
| `App.test.js` | `frontend/src/App.test.js` | Stale CRA default test ("learn react"), which would fail |

---

## Feature dependencies

```mermaid
flowchart TD
    F3[F3 Login / session] --> F8[F8 Cart]
    F3 --> F10[F10 Order history]
    F3 --> F11[F11 Admin panel]
    F13[F13 Cloudinary upload] --> F11
    F11 -- creates products --> F4[F4 Home]
    F11 -- creates products --> F5[F5 Category filter]
    F11 -- creates products --> F6[F6 Search]
    F11 -- creates products --> F7[F7 Product details]
    F4 --> F7
    F5 --> F7
    F6 --> F7
    F4 -- addToCart --> F8
    F5 -- addToCart --> F8
    F7 -- addToCart / Buy --> F8
    F8 -- Payment button --> F9[F9 Checkout]
    F9 -- creates book docs --> F10
    F9 -- creates book docs --> F11s[F11 Order status]
    F9 -- creates book docs --> F12[F12 Analytics]
    F11s -- status changes --> F10
    F9 -. deletes ALL carts .-> F8
```

Key couplings:
- **Products drive everything.** The storefront is empty until an admin uploads products.
- **Checkout depends on cart data being populated.** The order payload is built from the populated cart response, and `productId` is the whole product object, which the server casts back to an id string.
- **Order history, admin status and analytics all read the same `books` collection.** A status change made by the admin moves a line between the "On Shipping" and "Delivered" tabs.
- **Stock (`currentQuantity`) is read by** the cart (increase check), checkout (availability check) and listing cards ("Not Available"). It is **written by** the admin (upload/edit) and checkout (`updateCoun`).
