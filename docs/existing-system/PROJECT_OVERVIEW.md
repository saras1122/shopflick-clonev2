# ShopFlick: Project Overview

> **Scope of this documentation set.** These documents describe the *existing* ShopFlick application as it is
> implemented in source code. They do not propose changes or a new design.
>
> | Item | Value |
> |---|---|
> | Repository | `https://github.com/saras1122/ShopFlick.git` (branch `main`) |
> | Local copy analysed | `E:\ShopFlick` |
> | Latest commit analysed | `626e8a6` (2024-08-08). All commits are titled "first commit" |
> | Path convention | All file paths in these docs are relative to the repository root (`E:\ShopFlick`), e.g. `backend/controller/userSignin.js:30` |

## 1. What the application does

ShopFlick is a **single-vendor e-commerce web store** built on the MERN stack (MongoDB, Express, React, Node.js).
One store operator (the *admin*) lists products and customers buy them. The catalogue focuses on consumer electronics
(mobiles, TVs, cameras, earphones, printers, and so on) and shoes. All prices are shown in Indian Rupees (INR).

A visitor can browse the catalogue, search, filter by category and open product pages. A registered customer can
also keep a cart, place orders by submitting a shipping form, and see their order history split into *On Shipping*
and *Delivered*. An admin can add and edit products, see all users, change the status of order lines, and look at
simple charts built from order data.

There is **no real payment step**. The "Payment" button on the cart opens a shipping-details form. Submitting
that form creates the order records straight away (see [FEATURE_BREAKDOWN.md](FEATURE_BREAKDOWN.md#f9-checkout-and-order-placement)).

## 2. Problems it solves

| Need | How ShopFlick addresses it |
|---|---|
| A store owner needs an online catalogue | Admin uploads products with images (stored on Cloudinary), prices and stock |
| Customers need to find products | Home page showcases, category browsing, multi-category filter, price sort, free-text search |
| Customers need to buy several items at once | Per-user server-side cart with quantity controls that respect stock |
| Basic stock control | Each product has `currentQuantity`. Checkout checks stock and decrements it, from the browser |
| Order fulfilment tracking | Every order line has a status (`Pending`, `Shipped`, `InTransit`, `Delivered`) that the admin can change |
| Business insight | Admin charts: orders per day, orders per city, orders per category, revenue per day |

## 3. User roles

| Role | How you get it | Summary |
|---|---|---|
| **Guest** | Not logged in | Browse, search, filter and view products. Cannot add to cart (the API answers "Please Login...!") |
| **GENERAL** | Default role given at sign-up (`backend/controller/userSignUp.js:34`) | Everything a guest can do, plus cart, checkout and order history |
| **ADMIN** | **No API or UI sets it.** The `role` field must be changed directly in MongoDB | Intended to manage products, users, order status and analytics |

> ⚠️ Role enforcement is mostly missing on the server. In practice **any logged-in user** (and for some endpoints any
> anonymous caller) can call the admin APIs. Details are in [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md).

## 4. Main features (summary)

1. Account sign-up, login and logout with a JWT stored in an httpOnly cookie
2. Home page: banner carousel, "Shop by category" strip, promotional sections, "Top Shoes" and "What's Trending" carousels
3. Category listing page with multi-select category filter and client-side price sort
4. Live search (by product name or category) from the header
5. Product detail page with image gallery and hover-zoom
6. Cart: add, change quantity (checked against stock), remove, totals
7. Checkout: shipping form that creates one order record per cart line and decrements stock
8. Order history: orders grouped by minute of creation, in "On Shipping" and "Delivered" tabs
9. Admin panel: all users, all products (upload and edit), order status editor, four analytics charts
10. Product image upload straight from the browser to Cloudinary

The full catalogue of features and their workflows is in [FEATURE_BREAKDOWN.md](FEATURE_BREAKDOWN.md).

## 5. High-level overview

```mermaid
flowchart LR
    subgraph Browser
        SPA["React SPA (Create React App)<br/>Redux user slice · React Router v6"]
    end
    subgraph Backend["Node.js / Express API (/api/*)"]
        R[routes/index.js] --> MW[authToken middleware]
        R --> C[controllers]
        MW --> C
        C --> M[Mongoose models]
    end
    DB[(MongoDB<br/>users · products · addtocarts · books)]
    CL[(Cloudinary<br/>image hosting)]

    SPA -- "fetch() JSON + cookie 'token'" --> R
    SPA -- "unsigned image upload (preset mern_product)" --> CL
    M --> DB
    SPA -. "displays image URLs" .-> CL
```

- **Frontend** (`frontend/`): a Create React App single-page app. It calls the API with `fetch` and `credentials: 'include'`, so the auth cookie is sent along.
- **Backend** (`backend/`): one Express app. Routes go straight to controller functions, and controllers use Mongoose models directly. There is no service or repository layer.
- **Database**: MongoDB, through Mongoose. There are four collections.
- **Cloudinary**: the browser uploads product images to it directly. The backend only stores the returned URLs.
- **Deployment**: the backend has a `vercel.json` for Vercel. The frontend hosting is not configured in the repo (see [TECHNICAL_DETAILS.md](TECHNICAL_DETAILS.md#7-build-and-deployment)).

Architecture and execution flows are in [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md).

## 6. Maturity and notable characteristics

This is a learning or portfolio-grade project. A developer rebuilding it should know the following before treating
any behaviour as a "requirement":

- **Authorization is largely not enforced on the server.** The admin permission helper is `async` but is called without `await`, so the check always passes (`backend/controller/uploadProduct.js:7`, `backend/controller/updateProduct.js:7`).
- **Placing an order deletes every cart in the system**, not just the buyer's (`backend/controller/orderDetails.js:8`).
- **Stock is managed by the browser.** The client works out the new stock and calls an unauthenticated endpoint to set it (`/api/updateCoun`). Setting stock to `0` is silently ignored (`backend/controller/updateProductCount.js:9`).
- **There is no "order" entity.** Each cart line becomes one `book` document. The UI groups them into "orders" by matching the creation timestamp to the minute.
- **Password hashes are returned to the browser** by `/api/user-details`, `/api/all-user` and `/api/signup`.
- **Several UI parts are placeholders**: Forgot Password (empty page), Change User Role (empty component), full-screen image preview (empty component), a hard-coded product description, star rating, tax, delivery date and order number, and dummy chart data for most date ranges.

Each of these is documented in detail, with code references, in the relevant document.

## 7. Documentation map

| Document | Contents |
|---|---|
| [REQUIREMENTS.md](REQUIREMENTS.md) | Functional and non-functional requirements as implemented, role/permission matrix, constraints |
| [FEATURE_BREAKDOWN.md](FEATURE_BREAKDOWN.md) | Every feature, its UI, workflow, APIs used, and dependencies between features |
| [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) | Architecture, frontend/backend structure, request lifecycle, key sequence flows, integrations |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Collections, fields, types, constraints, indexes, relationships, queries per collection |
| [API_DOCUMENTATION.md](API_DOCUMENTATION.md) | All 23 endpoints with payloads, responses, auth and error behaviour |
| [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md) | Registration, login, JWT cookie, logout, roles, enforcement gaps |
| [TECHNICAL_DETAILS.md](TECHNICAL_DETAILS.md) | Stack, dependencies, project structure, env vars, build/deploy, open questions |
