# ShopFlick: Technical Details

## 1. Technology stack

| Tier | Technology | Version (declared) | Notes |
|---|---|---|---|
| Runtime | Node.js | not pinned (no `engines`, `.nvmrc` or Dockerfile) | **Unverified** which Node version was used |
| Backend framework | Express | `^4.19.2` (installed: 4.19.2) | CommonJS modules |
| ODM | Mongoose | `^8.4.3` (installed: 8.4.3) | |
| Database | MongoDB | n/a | Hosted location not visible in code (connection string in `.env`) |
| Frontend framework | React | `^18.3.1` | Function components and hooks |
| Build tooling | Create React App (`react-scripts`) | `5.0.1` | Webpack/Babel/ESLint hidden by CRA |
| Routing | React Router DOM | `^6.23.1` | `createBrowserRouter` data router |
| State | Redux Toolkit + React Redux | `^2.2.5` / `^9.1.2` | One slice (`user`) |
| Styling | Tailwind CSS | `^3.4.3` (dev) | Plus plain CSS files |
| Image hosting | Cloudinary | REST API | Unsigned browser uploads |
| Hosting (backend) | Vercel | `vercel.json` v2 | See §7 |

---

## 2. Dependencies and their purpose

### 2.1 Backend (`backend/package.json`)

| Package | Purpose in this code | Used? |
|---|---|---|
| `express` | HTTP server and router | ✅ |
| `cors` | Cross-origin requests from `FRONTEND_URL` with credentials | ✅ |
| `cookie-parser` | Read the `token` cookie | ✅ |
| `dotenv` | Load `.env` | ✅ |
| `mongoose` | Models and queries | ✅ |
| `bcryptjs` | Password hashing and compare | ✅ |
| `jsonwebtoken` | Sign and verify the JWT | ✅ |
| `nodemailer` | Order email | ⚠️ Imported in `orderDetails.js`, but every use is commented out |
| `mongodb` | Native driver | ⚠️ Only imported for `ObjectId`/`MongoClient`, never used (`productModel.js:2`, `getOneProduct.js:2`) |
| `bson` | BSON utilities | ❌ Not imported anywhere |
| `nodemon` | Dev auto-reload (`npm run dev`) | ✅ (dev only, but listed under `dependencies`) |

### 2.2 Frontend (`frontend/package.json`)

| Package | Purpose in this code | Used? |
|---|---|---|
| `react`, `react-dom` | UI | ✅ |
| `react-router-dom` | Client routing | ✅ |
| `@reduxjs/toolkit`, `react-redux` | Current user state | ✅ |
| `react-toastify` | Toast notifications | ✅ |
| `react-icons` | Icons (fa, fa6, md, cg, ci, gi, io, ri, tb sets) | ✅ |
| `recharts` | Admin pie and bar charts | ✅ |
| `aos` | Scroll animations (also loaded from the unpkg CDN in `index.html`) | ✅ |
| `moment` | Date formatting in the users table | ✅ |
| `chart.js`, `react-chartjs-2` | — | ❌ Never imported |
| `web-vitals` | CRA `reportWebVitals()` (no callback passed, so a no-op) | ⚠️ |
| `@testing-library/*` | CRA test setup | ⚠️ One stale test |
| `tailwindcss` (dev) | Utility CSS (`content: ./src/**/*.{html,js}`) | ✅ |

---

## 3. Project structure

```text
ShopFlick/
├── .gitignore                 # ignores .env and node_modules (but both .env files are tracked anyway)
├── backend/
│   ├── .env                   # MONGODB_URI, TOKEN_SECRET_KEY, FRONTEND_URL  (committed!)
│   ├── index.js               # app bootstrap: cors, json, cookies, /api router, connect → listen
│   ├── vercel.json            # @vercel/node build, all paths → index.js
│   ├── package.json
│   ├── config/db.js           # mongoose.connect(MONGODB_URI) (errors swallowed)
│   ├── routes/index.js        # 23 routes
│   ├── middleware/authToken.js
│   ├── helpers/permission.js  # uploadProductPermission (async)
│   ├── models/                # userModel, productModel, cartProduct, bookModel
│   ├── controller/            # 23 single-purpose handlers
│   └── node_modules/          # ⚠ committed to git (~2,260 files)
└── frontend/
    ├── .env                   # REACT_APP_BACKEND_URL, REACT_APP_CLOUD_NAME_CLOUDINARY (committed!)
    ├── package.json
    ├── tailwind.config.js
    ├── public/                # index.html (title "ShopFlick", AOS via CDN), manifest, robots
    └── src/
        ├── index.js           # Redux Provider + RouterProvider
        ├── App.js / App.css   # layout + session bootstrap
        ├── routes/index.js    # route tree
        ├── common/            # index.js (SummaryApi), role.js
        ├── context/           # React Context (fetchUserDetails)
        ├── store/             # store.js, userSlice.js
        ├── helpers/           # addToCart, uploadImage, displayCurrency, fetchCategoryWiseProduct,
        │                      # productCategory (13 categories), updateCategory (4 statuses), dateAnalysis (dummy data)
        ├── pages/             # Home, Login, SignUp, ForgetPassword, Cart, CategoryProduct, ProductDetails,
        │                      # SearchProduct, OrderPage, HistoryOrders, AdminPanel, AllUsers, AllProducts
        ├── components/        # Header, Footer, cards, carousels, admin modals, analytics, history lists
        └── assest/            # (sic) banners, gifs, ~680 product images (unreferenced)
```

Naming conventions are loose: file names differ from export names (e.g. `getCategoryProductOne.js` exports
`getCategoryProduct`, and `orderDetails.js` exports `oderDetails`), there are typos (`assest`, `SHipping`,
`updateCoun`, `view-card-product`), and component casing is mixed.

---

## 4. Configuration and environment variables

| Variable | Where | Used in | Purpose |
|---|---|---|---|
| `MONGODB_URI` | `backend/.env` | `config/db.js:6` | MongoDB connection string |
| `TOKEN_SECRET_KEY` | `backend/.env` | `userSignin.js:30`, `authToken.js:22` | JWT HMAC secret |
| `FRONTEND_URL` | `backend/.env` | `index.js:11` | Allowed CORS origin |
| `PORT` | env (optional) | `index.js:18` | Listen port, default `8080` |
| `REACT_APP_BACKEND_URL` | `frontend/.env` | `common/index.js:1` | API base URL (no trailing `/api`) |
| `REACT_APP_CLOUD_NAME_CLOUDINARY` | `frontend/.env` | `helpers/uploadImage.js:1` | Cloudinary cloud name |

Hard-coded configuration:
- Cloudinary upload preset `mern_product` (`uploadImage.js:6`). It must exist as an **unsigned** preset.
- JWT lifetime of 8 h and cookie flags (`userSignin.js`).
- Category list, status list and dummy chart data (`frontend/src/helpers/`).
- Tax `100` and delivery date `14-06-2024` (`OrderPage.js`).

> The **values** in the committed `.env` files were deliberately not read or reproduced in this documentation. Both
> files are tracked by git despite the root `.gitignore`, so the real secrets (DB credentials, JWT secret) are in the
> repository history and should be treated as compromised.

---

## 5. Scripts

| Location | Command | Effect |
|---|---|---|
| backend | `npm start` | `node index.js` |
| backend | `npm run dev` | `nodemon index.js` |
| backend | `npm test` | Prints "no test specified" and exits 1 |
| frontend | `npm start` | CRA dev server (port 3000) |
| frontend | `npm run build` | Production build into `frontend/build/` |
| frontend | `npm test` | Jest watch mode. The only test (`App.test.js`) renders `<App/>` outside a Router/Provider and looks for "learn react", so it would fail |
| frontend | `npm run eject` | CRA eject |

Local run (deduced from the code, not tested):
1. `backend/.env` with the three variables. `FRONTEND_URL=http://localhost:3000`.
2. `frontend/.env` with `REACT_APP_BACKEND_URL=http://localhost:8080` and the cloud name.
3. `cd backend && npm run dev`, then `cd frontend && npm start`.
4. Note: the auth cookie is `Secure; SameSite=None`. Whether the browser stores it over plain `http://localhost` depends on the browser (Chromium treats `localhost` as a secure context). **Unverified.**

---

## 6. Background jobs and integrations

- **Background jobs, cron, queues, schedulers, websockets, webhooks: none.**
- **Integrations**: MongoDB (backend), Cloudinary (browser), unpkg CDN for AOS, and Nodemailer/Gmail (disabled). Details are in [SYSTEM_DESIGN.md §5](SYSTEM_DESIGN.md#5-external-service-integrations).

---

## 7. Build and deployment

### Backend (Vercel)

`backend/vercel.json`:
```json
{ "version": 2, "name": "shopflick",
  "builds": [{ "src": "./index.js", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "/" }] }
```
- Every request is sent to the `index.js` function.
- `index.js` calls `app.listen()` and **does not export the app**. Whether this works on Vercel's Node runtime (which usually expects an exported handler) **cannot be verified from the repo**.
- On Vercel, the database connection is opened when each serverless instance starts. Nothing reuses connections explicitly.

### Frontend

- No deployment configuration exists in the repo (no `netlify.toml`, `_redirects` or `vercel.json` in `frontend/`).
- A commented URL in `backend/controller/addToCartController.js:11` (`https://endearing-empanada-87e9e0.netlify.app`) suggests the frontend was once hosted on **Netlify**. **Unverified.**
- Because it uses `createBrowserRouter`, the static host needs an SPA fallback (all paths → `index.html`) so that deep links work. None is configured in the repo.
- `REACT_APP_*` variables are baked in at build time.

### CI/CD

None (no `.github/workflows` or similar).

---

## 8. Code quality observations relevant to a rebuild

| Area | Observation |
|---|---|
| Repository hygiene | `backend/node_modules` committed. Both `.env` files committed. The 10 commits are all titled "first commit" |
| Dead code | See [FEATURE_BREAKDOWN F14](FEATURE_BREAKDOWN.md#f14-unimplemented-placeholder-or-unused-functionality) |
| Duplication | `SHipping.js` and `Delivered.js` are near-identical (they differ only in the filter). The four analytics components share ~90% of their code. `UploadProduct` and `AdminEditProduct` duplicate the form |
| Logging | Pervasive `console.log`, including sensitive data (user docs on the server, the typed password on the client) |
| React patterns | Effects with missing dependencies. State mutation (`preve.sort`). Modals rendered inside list maps. A `key` missing in several lists |
| Data integrity | No schema validation. Numeric fields arrive as strings and rely on Mongoose casting. No transactions |
| Performance | No pagination. N+1 category query. Analytics fetch the entire orders collection to the browser |

---

## 9. Areas needing further investigation

These could not be settled from source code alone:

1. **Production URLs and hosting**: where the frontend and backend run today, and whether the Vercel config actually serves the API given `app.listen` without an export.
2. **MongoDB contents**: real category values in use, whether any `ADMIN` users exist, data volume, and any indexes created by hand outside Mongoose.
3. **Cloudinary setup**: whether the `mern_product` unsigned preset still exists, and its restrictions (folders, formats, size limits).
4. **Runtime routing behaviour**: (a) `/history` descendant `<Routes>` versus declared children, and (b) relative links `"product/" + id` used from the product detail page. Both were inferred from React Router semantics.
5. **Undefined-`userId` queries**: what `find({userId: undefined})` and saving with `userId: undefined` do under this Mongoose version when a stale token is used.
6. **Cookie behaviour in local development** (`Secure` cookie on `http://localhost`) and **logout in cross-site production**.
7. **Product image assets** in `frontend/src/assest/products/`: whether they were the source images uploaded to Cloudinary (they are not referenced by code).
8. **Node.js version** used for development and deployment.
9. **Intended business rules** that the code only half-implements: tax computation, delivery-date estimation, order numbering, cancellation and returns (UI mentions "15 days free return"), and the meaning of the "Profit" chart.
