# Existing system (ShopFlick v1): documentation index and review record

This folder describes **ShopFlick v1**, the MERN application being replaced. It covers how v1 actually behaves, defects included. It does not describe v2.

| Item | Value |
|---|---|
| Source repository | `https://github.com/saras1122/ShopFlick` (branch `main`) |
| Local copy analysed | `E:\ShopFlick` |
| Commit analysed | `626e8a6` |
| Stack | MongoDB + Mongoose 8, Express 4, React 18 (Create React App), Redux Toolkit, Tailwind 3, Cloudinary |

## Documents

| Document | Contents |
|---|---|
| [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) | What v1 does, its roles and main features, and how mature it is |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Functional and non-functional requirements, reverse-engineered, each with a status (✅ / ⚠️ / ❌) |
| [FEATURE_BREAKDOWN.md](FEATURE_BREAKDOWN.md) | Features F1–F14: their UI, workflows, API calls and defects |
| [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) | Architecture, request lifecycle, sequence diagrams (checkout, status update), integrations |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | The 4 MongoDB collections, their fields, relationships and queries |
| [API_DOCUMENTATION.md](API_DOCUMENTATION.md) | All 23 endpoints, with payloads, responses, auth and error behaviour |
| [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md) | Sign-up, sign-in, JWT cookie, roles, and 12 security findings |
| [TECHNICAL_DETAILS.md](TECHNICAL_DETAILS.md) | Dependencies, project structure, env vars, build/deploy, open questions |

These documents are **frozen**: they record v1 as analysed. The v2 decision for each v1 behaviour (keep, fix, complete, replace or drop) is in [../FEATURE_PARITY_MATRIX.md](../FEATURE_PARITY_MATRIX.md).

## Review record (2026-12-09)

Before planning, the documents were checked against the source again.

| Check | Result |
|---|---|
| Every backend file (`index.js`, `routes/index.js`, middleware, helper, 4 models, 23 controllers) read and compared with API_DOCUMENTATION, DATABASE_SCHEMA and AUTH | Matches. All 23 routes, their middleware and their status codes are as documented |
| Every frontend source file appears in at least one document | Yes. The only file not mentioned is `frontend/src/setupTests.js` (CRA boilerplate, no behaviour) |
| Key frontend claims spot-checked (`routes/index.js`, `OrderPage.js`, `Profit.js`, `Header.js`, `helpers/*`) | Matches: client-side checkout loop, "Profit" double-count, SHOES → `/admin-panel`, the 13 categories, the 4 statuses, dummy chart data |

### Additions found during the review

These facts were not in the documents above. The rebuild plan uses them.

1. **Bundled product images, by folder** (`frontend/src/assest/products/`, 28 MB, 655 files): TV 68, airpodes 60, camera 54, earphones 50, mobile 103, mouse 52, printers 7, processor 11, refrigerator 59, shoes 9, speakers 48, trimmers 57, watches 77. Folder names roughly match the category slugs (`TV` → `televisions`, `mobile` → `mobiles`). File names follow the pattern `<product name> <n>.<ext>`, with n = 1–4. v2 can use them to seed a demo catalogue ([OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) Q7).
2. **Banner images**: `BannerProduct.js` imports 5 desktop banners (`img1.webp`, `banner1–4.jfif`). The `*_mobile.*` variants in `assest/banner/` are not used.
3. **Currency format**: `helpers/displayCurrency.js` uses `Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', minimumFractionDigits: 2})`, for example `₹1,299.00`.
4. **Credentials in the public v1 repository**: besides the committed `.env` files, `backend/controller/orderDetails.js` contains, in comments, a Gmail address and the password for it. Both are public on GitHub. **That password must be treated as compromised and changed.** None of these values are reproduced in any v2 document.
5. **`frontend/src/setupTests.js`** imports `@testing-library/jest-dom`. It does nothing else.
6. **Link fix:** `PROJECT_OVERVIEW.md` linked checkout to a non-existent `#f8-…` anchor. It now points to F9. This is the only edit made to the frozen documents.

### Uncertainties carried into the plan

The items listed in [TECHNICAL_DETAILS.md §9](TECHNICAL_DETAILS.md#9-areas-needing-further-investigation) cannot be settled from the source code: production URLs, real MongoDB contents, the Cloudinary preset, some runtime routing behaviour, the Node version, and the business rules that are only half-implemented. They are now in [../OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md). Each one either has a default the plan follows until you decide otherwise, or blocks a specific task.
