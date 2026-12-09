# ShopFlick: System Design (as implemented)

## 1. Architecture overview

ShopFlick is a classic **two-tier SPA + REST-ish JSON API** application:

```mermaid
flowchart TB
    subgraph Client["Browser"]
        direction TB
        IDX["public/index.html<br/>(+ AOS from unpkg CDN)"]
        RR["React Router v6<br/>createBrowserRouter (routes/index.js)"]
        APP["App layout (App.js)<br/>Header · Outlet · Footer · ToastContainer"]
        ST["Redux store<br/>user slice"]
        CTX["React Context<br/>{ fetchUserDetails }"]
        SA["SummaryApi map<br/>(common/index.js)"]
        IDX --> RR --> APP
        APP --> ST
        APP --> CTX
        APP -->|pages/components call| SA
    end

    subgraph Server["Node.js process (backend/index.js)"]
        direction TB
        CORS[cors: origin=FRONTEND_URL, credentials]
        JSON[express.json]
        CP[cookie-parser]
        RT["/api router (routes/index.js)"]
        AT[authToken middleware]
        CT[controllers/*.js]
        MD[models/*.js]
        CORS --> JSON --> CP --> RT
        RT --> AT --> CT
        RT --> CT
        CT --> MD
    end

    MDB[(MongoDB)]
    CLD[(Cloudinary)]

    SA -- "fetch(url, {credentials:'include'})" --> CORS
    MD -- mongoose --> MDB
    Client -- "multipart upload (unsigned preset)" --> CLD
```

### Layering

| Layer | Frontend | Backend |
|---|---|---|
| Entry | `src/index.js` (Redux `Provider` + `RouterProvider`) | `index.js` (Express app, middleware, `listen`) |
| Routing | `src/routes/index.js` | `routes/index.js` (23 routes under `/api`) |
| Cross-cutting | `App.js` (layout, session bootstrap), `context/`, `store/` | `middleware/authToken.js`, `helpers/permission.js` |
| Feature logic | `pages/*`, `components/*`, `helpers/*` | `controller/*` (one file per endpoint) |
| Data access | `common/index.js` (`SummaryApi` URL map) + raw `fetch` | `models/*` (Mongoose models, queried straight from controllers) |
| Persistence | — | MongoDB via `config/db.js` |

The backend has **no service layer, no repository layer, no validation layer and no central error handler**. Each
controller is a standalone `async (req, res)` function with its own `try/catch` that writes the response.

---

## 2. Frontend architecture

### 2.1 Route tree

```text
/                         App (layout)
├── ""                    Home
├── login                 Login
├── forgot-password       ForgetPassword (empty)
├── sign-up               SignUp
├── product-category      CategoryProduct      (?category=…&category=…)
├── product/:id           ProductDetails
├── cart                  Cart
├── search                SearchProduct        (?q=…)
├── booking               OrderPage (checkout)
├── history               HistoryOrders  → auto-navigates to "shipped"
│   ├── shipped           SHipping   (declared; actually rendered via descendant <Routes>)
│   ├── delivered         SHipping   (declared; descendant <Routes> renders Delivered instead)
│   └── cancelled         SHipping
└── admin-panel           AdminPanel     → auto-navigates to "all-users"
    ├── all-users         AllUsers
    ├── all-products      AllProducts
    ├── edit-productStatus ProductStatus
    ├── charts            Visits            ("Sales Analysis")
    ├── delivery-analysis AnalysisDelivery  ("CityWise Analysis")
    ├── category-analysis Sales             ("Category Analysis")
    └── profit            Profit            ("Profit Analysis")
```

- No route guards exist. Every route can be opened by anyone (see [AUTH doc §7](AUTHENTICATION_AND_AUTHORIZATION.md#7-protected-routes-and-authorization-checks)).
- There is no 404 / `errorElement`. Unknown URLs show React Router's default error screen.

### 2.2 State management

| State | Where | Contents | Written by | Read by |
|---|---|---|---|---|
| Current user | Redux `user` slice (`store/userSlice.js`) | Whatever `/api/user-details` returned (full user document, including password hash), or `null` | `App.fetchUserDetails`, `Header.handleLogout` | `Header` (login/logout button, admin check), `AdminPanel` (name) |
| Session refresh function | React Context (`context/index.js`) | `{ fetchUserDetails }` | `App.js` | `Login.js` |
| Everything else | Local `useState` in each page or component | Product lists, cart, forms, chart data | — | — |

- Several components read `fetchUserAddToCart` from Context. It is **never provided**, so it is `undefined` (see FEATURE_BREAKDOWN F5).
- No cart count, product cache or global loading state exists. Every page refetches on mount.

### 2.3 API access pattern

- `common/index.js` exports `SummaryApi`, a map of `{url, method}` built from `REACT_APP_BACKEND_URL`.
- Components call `fetch(SummaryApi.x.url, { method, credentials: 'include', headers: {'content-type':'application/json'}, body })` directly. There is no wrapper, interceptor or retry.
- Responses are checked with `if (json.success) … if (json.error) toast.error(json.message)`. HTTP status codes are ignored.
- Some read calls omit `credentials` (e.g. `/adminOrder`, `/get-product`), which works because those endpoints are unauthenticated.

### 2.4 UI technologies

Tailwind CSS utility classes, plus small hand-written CSS files (`App.css`, `ContactStyle.css`, `CustomerStyle.css`,
`FooterStyle.css`). Animations come from AOS (Animate On Scroll), toasts from `react-toastify`, icons from `react-icons`,
charts from `recharts`, and dates from `moment`. Fonts "Hansen" and "Josefin Sans" are referenced but never loaded,
so the browser falls back to other fonts.

---

## 3. Backend architecture

### 3.1 Bootstrap (`backend/index.js`)

1. `require('dotenv').config()` loads `.env`.
2. Middleware order: `cors({origin: FRONTEND_URL, credentials: true})` → `express.json()` → `cookieParser()` → `app.use('/api', router)`.
3. `connectDB()` then `app.listen(PORT || 8080)`.
   - `connectDB` (`config/db.js`) catches connection errors and only logs them (`"hello" + err`), so **the server starts even if MongoDB is unreachable**. Queries then fail per request (Mongoose buffering times out).
   - The log line `"connnect to DB"` is printed unconditionally.

### 3.2 Request lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant E as Express
    participant A as authToken (only on protected routes)
    participant C as Controller
    participant M as Mongoose/MongoDB

    B->>E: HTTP request (JSON body, Cookie: token=…)
    E->>E: CORS check / preflight (origin must equal FRONTEND_URL)
    E->>E: express.json() → req.body
    E->>E: cookieParser() → req.cookies
    E->>A: route match under /api
    alt no token cookie
        A-->>B: 200 {message:"Please Login...!", error:true, success:false}
    else token present
        A->>A: jwt.verify(token, TOKEN_SECRET_KEY)
        Note over A: On failure: logs, but STILL calls next()<br/>with req.userId = undefined
        A->>C: next() with req.userId = decoded._id
    end
    C->>M: query / save
    M-->>C: result or throw
    alt success
        C-->>B: 200/201 {data, message, success:true, error:false}
    else exception
        C-->>B: 200 or 400 {message: err.message, success:false, error:true}
    end
```

### 3.3 Response envelope

Every endpoint returns JSON shaped as:

```json
{ "message": "string", "data": <any>, "success": true|false, "error": true|false }
```

`data` is omitted on most errors. HTTP status codes are inconsistent: many errors return **200**, some return **400**,
and creates return **201**. The client relies only on `success`/`error`. Per-endpoint codes are listed in
[API_DOCUMENTATION.md](API_DOCUMENTATION.md).

### 3.4 Components and responsibilities

| Component | Responsibility |
|---|---|
| `routes/index.js` | Maps 23 paths to controllers, and attaches `authToken` to 11 of them |
| `middleware/authToken.js` | Reads cookie `token`, verifies the JWT, sets `req.userId` |
| `helpers/permission.js` | `uploadProductPermission(userId)` resolves `true` if the user's role is `ADMIN` (async). **Misused** (not awaited) |
| `controller/user*.js`, `allUsers.js` | Sign-up, sign-in, current user, logout, list users |
| `controller/uploadProduct.js`, `updateProduct.js`, `getProduct*.js`, `getCategory*.js`, `getOneProduct.js`, `searchProduct.js`, `filterProduct.js`, `updateProductCount.js` | Product catalogue and stock |
| `controller/addToCart*.js`, `updateAddToCartProduct.js`, `deleteAddToCartProduct.js` | Cart CRUD |
| `controller/orderDetails.js`, `orderHistory.js`, `adminOrder.js`, `updateStatus.js` | Orders (the `book` model) |
| `models/*.js` | Four Mongoose schemas (see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)) |

---

## 4. Frontend–backend communication

| Aspect | Implementation |
|---|---|
| Transport | HTTPS `fetch`, JSON bodies (`content-type: application/json`) |
| Base URL | `REACT_APP_BACKEND_URL` + `/api/...` (baked in at build time by CRA) |
| Auth | httpOnly cookie `token` sent automatically with `credentials: 'include'`. No `Authorization` header is used, although the token is also returned in the login response body |
| CORS | Single origin `FRONTEND_URL`, `credentials: true`. The cookie is `SameSite=None; Secure`, so the frontend and API can be on different sites |
| Methods | Only `GET` and `POST`. Updates and deletes are `POST`s with `_id` in the body |
| Identifiers | MongoDB ObjectId strings. `productId` in carts and orders is stored as a **string** and populated through `ref: 'product'` |
| Pagination / caching | None |

---

## 5. External service integrations

| Service | Used for | Called from | Config | Notes |
|---|---|---|---|---|
| **MongoDB** (any; likely Atlas, unverified) | All persistence | Backend (Mongoose 8) | `MONGODB_URI` | No pool or option tuning |
| **Cloudinary** | Product image hosting | **Browser**, unsigned upload | `REACT_APP_CLOUD_NAME_CLOUDINARY`, preset `mern_product` (hard-coded) | Only `url` (http) is stored. No deletions |
| **unpkg CDN** | AOS JS/CSS | `public/index.html` | — | AOS is also bundled from npm (double-loaded) |
| **Gmail via Nodemailer** | Order email | `orderDetails.js` | Hard-coded in comments | **Disabled** (commented out) |
| **Vercel** | Backend hosting | `backend/vercel.json` | — | See [TECHNICAL_DETAILS §7](TECHNICAL_DETAILS.md#7-build-and-deployment) |

There are **no background jobs, cron jobs, queues, webhooks, websockets or event-driven processes** in the codebase.

---

## 6. Important execution flows

### 6.1 Application bootstrap and session restore

```mermaid
sequenceDiagram
    participant U as User
    participant App as App.js
    participant API as /api/user-details
    participant R as Redux
    U->>App: Load any URL
    App->>API: GET (credentials: include)
    alt no cookie
        API-->>App: 200 {success:false, "Please Login...!"}
        Note over App: nothing dispatched → user stays null
    else valid cookie
        API-->>App: {success:true, data: <user doc incl. password hash>}
        App->>R: setUserDetails(data)
    else invalid/expired cookie
        API-->>App: {success:true, data:null}  (middleware lets it through)
        App->>R: setUserDetails(null)
    end
    R-->>App: Header shows Login or Logout
```

### 6.2 Login

Covered in [AUTHENTICATION_AND_AUTHORIZATION.md §3](AUTHENTICATION_AND_AUTHORIZATION.md#3-login-flow).

### 6.3 Product creation (admin)

```mermaid
sequenceDiagram
    participant A as Admin UI (UploadProduct)
    participant CL as Cloudinary
    participant API as POST /api/upload-product
    participant DB as products
    loop each image chosen
        A->>CL: POST /image/upload (file, upload_preset=mern_product)
        CL-->>A: {url, secure_url, ...}
        A->>A: productImage.push(url)
    end
    A->>API: {productName, brandName, category, productImage[], description, price, sellingPrice, currentQuantity}
    API->>API: authToken → uploadProductPermission(userId) (not awaited ⇒ always passes)
    API->>DB: new productModel(req.body).save()
    API-->>A: 201 {success:true, data: product}
    A->>A: toast, close modal, refetch /get-product
```

### 6.4 Checkout flow

This is the most complex flow, and it runs **entirely in the browser**. Every step is a separate HTTP call with no transaction.

```mermaid
sequenceDiagram
    autonumber
    participant UI as OrderPage.js
    participant P as GET /api/productdet
    participant B as POST /api/booking
    participant Q as POST /api/updateCoun
    participant DB as MongoDB

    UI->>UI: validate 6 shipping fields (non-blank)
    UI->>UI: build payload per cart line (status "Pending")
    loop for each cart line (sequential)
        UI->>P: ?productId=<id>
        P->>DB: products.findById
        P-->>UI: {currentQuantity}
        alt currentQuantity >= line.quantity
            UI->>B: order payload (+cookie)
            B->>DB: books.insert(payload)
            B->>DB: addtocarts.deleteMany({})  ⚠ ALL users' carts
            B-->>UI: 201 success
            UI->>Q: {_id, quantity: currentQuantity - line.quantity}  (no auth)
            Q->>DB: products.updateOne({_id}, {currentQuantity})  ⚠ skipped if value is 0
        else insufficient
            UI->>UI: skip line
        end
    end
    UI->>UI: toast summary → navigate("/")
```

Consequences that follow directly from the code:
- **Race condition.** Two buyers can both read the same stock and both order. The last `updateCoun` write wins, which can leave stock too high.
- **Last unit never leaves stock.** `...(qty && {...})` skips the update when the new quantity is `0` (`updateProductCount.js:9`). A product with 1 unit bought once still shows 1.
- **Partial orders.** If a later line fails, earlier lines stay ordered. Because the first successful booking already wiped all carts, the user's remaining cart lines are gone too.
- **Stock from the client.** Any caller can set any product's stock through `/api/updateCoun`.
- **`userId` comes from the client payload** (copied from the cart line), not from the token.

### 6.5 Order status update (admin)

1. `ProductStatus` loads `GET /api/adminOrder` (unauthenticated): every `book` document, newest first, with the product populated.
2. Edit → the `EditStatus` modal holds a copy of the whole document. The admin picks a status.
3. `POST /api/updatestatus` with the entire document (`_id` plus all fields, including the populated `productId` object).
4. The server runs `findByIdAndUpdate(_id, rest)`, which overwrites every supplied field. Mongoose casts the populated `productId` object back to its `_id` string. *(Inferred from Mongoose string casting; not verified at runtime.)*
5. It responds with the **pre-update** document (no `{new:true}`). The UI shows a toast and does not refetch.

### 6.6 Order history grouping

The server returns a flat list. Each client component groups it by `createdAt.slice(0,16)`, for example
`"2024-06-14T10:32"`. Every line booked in the same checkout normally lands in one group, unless the checkout
crosses a minute boundary or two checkouts happen in the same minute.

---

## 7. Error handling and logging

| Concern | Backend | Frontend |
|---|---|---|
| Validation | Manual presence checks in sign-up and sign-in only. No schema validators | HTML `required` and a blank check on checkout. Nothing else |
| Exceptions | Per-controller `try/catch` → `{message: err.message, error:true}`. Uncaught async errors outside a `try` (e.g. in `authToken`'s verify callback) are not handled | `fetch` failures are mostly unhandled, so they become unhandled promise rejections. Only `OrderPage` has a `try/catch` |
| User feedback | — | `react-toastify` toasts from `message`, and `alert()` in checkout |
| Logging | `console.log` of user ids, full user objects, password-check results, and grouped history | Many `console.log` calls, including form data on the login page (`Login.js:55` logs the typed password) |
| HTTP status | Inconsistent (see §3.3) | Ignored |
