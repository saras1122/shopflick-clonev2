# ShopFlick: API Documentation

Source: `backend/routes/index.js` (route table) and `backend/controller/*.js` (handlers). The frontend's map of
these endpoints is `frontend/src/common/index.js` (`SummaryApi`).

## 1. Conventions

| Aspect | Behaviour |
|---|---|
| Base path | `<backend origin>/api` (e.g. `http://localhost:8080/api`) |
| Content type | Request and response bodies are JSON. Parsed by `express.json()` |
| Methods | Only `GET` and `POST`. Updates and deletes are `POST` with `_id` in the body |
| Auth mechanism | Cookie `token` (JWT), read by `middleware/authToken.js`. Clients must send `credentials: 'include'` |
| CORS | `origin: FRONTEND_URL`, `credentials: true` |
| Validation | None beyond the few checks listed per endpoint. Bodies are passed to Mongoose as they are |

### 1.1 Response envelope

```jsonc
// success
{ "message": "…", "data": <payload>, "success": true,  "error": false }
// failure
{ "message": "<error text or Mongoose error message>", "success": false, "error": true }
```

### 1.2 Auth legend used below

| Label | Meaning |
|---|---|
| **Public** | No middleware |
| **Cookie** | `authToken` middleware. See the behaviour below |

`authToken` behaviour (`backend/middleware/authToken.js`):

| Situation | Result |
|---|---|
| No `token` cookie | **HTTP 200** `{"message":"Please Login...!","error":true,"success":false}`. The handler is not called |
| Cookie present, JWT valid | `req.userId = decoded._id`, handler runs |
| Cookie present, JWT invalid or expired | Logs `"error auth"`, **handler still runs** with `req.userId = undefined` |
| Unexpected exception | HTTP 400 `{message, data:[], error:true, success:false, keys:[cookie names]}` |

> **No endpoint checks the user's role.** See [AUTHENTICATION_AND_AUTHORIZATION.md §6](AUTHENTICATION_AND_AUTHORIZATION.md#6-role-based-permissions).

### 1.3 Endpoint summary (23 endpoints)

| # | Method | Path | Auth | Controller | Used by (frontend) |
|---|---|---|---|---|---|
| 1 | POST | `/signup` | Public | `userSignUp.js` | `SignUp.js` |
| 2 | POST | `/signin` | Public | `userSignin.js` | `Login.js` |
| 3 | GET | `/user-details` | Cookie | `userDetails.js` | `App.js` |
| 4 | GET | `/userLogout` | Public | `userLogout.js` | `Header.js` |
| 5 | GET | `/all-user` | Cookie | `allUsers.js` | `AllUsers.js` |
| 6 | POST | `/upload-product` | Cookie | `uploadProduct.js` | `UploadProduct.js` |
| 7 | GET | `/get-product` | Public | `getProduct.js` | `AllProducts.js` |
| 8 | POST | `/update-product` | Cookie | `updateProduct.js` | `AdminEditProduct.js` |
| 9 | GET | `/get-categoryProduct` | Public | `getCategoryProductOne.js` | `CategoryList.js` |
| 10 | POST | `/category-product` | Public | `getCategoryWiseProduct.js` | `helpers/fetchCategoryWiseProduct.js` |
| 11 | POST | `/product-details` | Public | `getProductDetails.js` | `ProductDetails.js` |
| 12 | POST | `/addtocart` | Cookie | `addToCartController.js` | `helpers/addToCart.js` |
| 13 | GET | `/view-card-product` | Cookie | `addToCartViewProduct.js` | `Cart.js`, `OrderPage.js` |
| 14 | POST | `/update-cart-product` | Cookie | `updateAddToCartProduct.js` | `Cart.js` |
| 15 | POST | `/delete-cart-product` | Cookie | `deleteAddToCartProduct.js` | `Cart.js` |
| 16 | GET | `/search` | Public | `searchProduct.js` | `SearchProduct.js` |
| 17 | POST | `/filter-product` | Public | `filterProduct.js` | `CategoryProduct.js` |
| 18 | POST | `/booking` | Cookie | `orderDetails.js` | `OrderPage.js` |
| 19 | GET | `/historyALL` | Cookie | `orderHistory.js` | `HistoryOrders.js`, `SHipping.js`, `Delivered.js` |
| 20 | GET | `/productdet` | Public | `getOneProduct.js` | `Cart.js`, `OrderPage.js` |
| 21 | POST | `/updateCoun` | **Public** | `updateProductCount.js` | `OrderPage.js` |
| 22 | GET | `/adminOrder` | **Public** | `adminOrder.js` | `ProductStatus.js`, `Visits.js`, `AnalysisDelivery.js`, `Sales.js`, `Profit.js` |
| 23 | POST | `/updatestatus` | Cookie | `updateStatus.js` | `EditStatus.js` |

---

## 2. Users and authentication

### 2.1 `POST /api/signup`

Registers a user with role `GENERAL`.

**Request**
```json
{ "name": "Asha", "email": "asha@example.com", "password": "secret", "confirmpassword": "secret" }
```
`confirmpassword` is ignored (it is not in the schema). Any other schema field except `role` and `password` can be set from the body, which is spread into the document. For `users` that only adds `name`/`email`.

**Processing order**: `findOne({email})` → if found, throw `"error"` → require email, password and name → bcrypt hash (salt 10) → save.

**Responses**

| Status | Body |
|---|---|
| 201 | `{ data: <user doc incl. password hash, role:"GENERAL">, success:true, error:false, message:"User created Successfully!" }` |
| 200 | `{ message: "error" }` (email already exists) |
| 200 | `{ message: "Please provide email" \| "Please provide password" \| "Please provide name" \| "Something is wrong" }` |
| 200 | Mongoose error message (e.g. duplicate key from a race) |

### 2.2 `POST /api/signin`

**Request**: `{ "email": "…", "password": "…" }`

**Success, 200**: sets cookie `token=<JWT>` (`HttpOnly; Secure; SameSite=None`, no expiry) and returns
```json
{ "message": "Login successfully", "data": "<JWT string>", "success": true, "error": false }
```
JWT payload: `{ _id, email, iat, exp }`, with `exp = iat + 28800` (8 h).

**Errors (all HTTP 200)**: `"Please provide email"`, `"Please provide password"`, `"User not found"`, `"Please check Password"`.

### 2.3 `GET /api/user-details`

Auth: **Cookie**. Returns the current user.

| Status | Body |
|---|---|
| 200 | `{ data: <full user doc incl. password hash> , success:true, error:false, message:"User details" }` |
| 200 | `{ data: null, success:true, … }` when the token is invalid or expired (middleware passes `undefined`) |
| 200 | `"Please Login...!"` (no cookie) |

### 2.4 `GET /api/userLogout`

Auth: Public. Calls `res.clearCookie("token")` with no options.

**200**: `{ "message": "Logged out successfully", "error": false, "success": true, "data": [] }`

### 2.5 `GET /api/all-user`

Auth: **Cookie** (no role check). Returns every user.

| Status | Body |
|---|---|
| 200 | `{ message:"All User ", data:[<user doc incl. password hash>…], success:true, error:false }` |
| 400 | `{ message, error:true, success:false }` |

---

## 3. Products

Product object, as returned:
```json
{ "_id": "…", "productName": "…", "brandName": "…", "category": "…", "productImage": ["url", "…"],
  "description": "…", "price": 0, "sellingPrice": 0, "currentQuantity": 0,
  "createdAt": "…", "updatedAt": "…", "__v": 0 }
```

### 3.1 `POST /api/upload-product`

Auth: **Cookie**. Intended to be admin-only, but the check is ineffective (`uploadProductPermission` is not awaited).

**Request**: any product fields, e.g.
```json
{ "productName": "…", "brandName": "…", "category": "mobiles", "productImage": ["http://res.cloudinary.com/…"],
  "description": "…", "price": "1999", "sellingPrice": "1499", "currentQuantity": "10" }
```
Numeric fields are sent as strings by the form, and Mongoose casts them to Number.

| Status | Body |
|---|---|
| 201 | `{ message:"Product upload successfully", error:false, success:true, data:<product> }` |
| 200 | `{ message:<error>, error:true, success:false }` (e.g. cast error). `"Permission denied"` is unreachable |

### 3.2 `GET /api/get-product`

Auth: Public. All products, sorted `createdAt` descending.

| Status | Body |
|---|---|
| 200 | `{ message:"All Product", success:true, error:false, data:[product…] }` |
| 400 | error envelope |

### 3.3 `POST /api/update-product`

Auth: **Cookie** (admin check ineffective).

**Request**: `{ "_id": "<productId>", ...fieldsToSet }`. The client sends the whole product. Every key other than `_id` is applied through `findByIdAndUpdate`.

| Status | Body |
|---|---|
| 200 | `{ message:"Product update successfully", data:<product BEFORE update>, success:true, error:false }` |
| 400 | error envelope |

### 3.4 `GET /api/get-categoryProduct`

Auth: Public. One product per distinct `category` (the first one found), used for category tiles.

| Status | Body |
|---|---|
| 200 | `{ message:"category product", data:[product…], success:true, error:false }` |
| 400 | error envelope |

### 3.5 `POST /api/category-product`

Auth: Public.

**Request**: `{ "category": "shoes" }`. The code reads `req.body || req.query`. Because `express.json()` always sets `req.body`, the query fallback is never used in practice.

| Status | Body |
|---|---|
| 200 | `{ data:[product…], message:"Product", success:true, error:false }` (empty array if there is no match or no category) |
| 400 | error envelope |

### 3.6 `POST /api/product-details`

Auth: Public. **Request**: `{ "productId": "<id>" }`

| Status | Body |
|---|---|
| 200 | `{ data:<product or null>, message:"Ok", success:true, error:false }` |
| 200 | `{ message:"Cast to ObjectId failed …", error:true, success:false }` for a malformed id |

### 3.7 `GET /api/productdet?productId=<id>`

Auth: Public. Same lookup as 3.6, but the id comes from the query string. Used for stock checks.

| Status | Body |
|---|---|
| 200 | `{ message:"All Product", success:true, error:false, data:<product or null> }` |
| 400 | error envelope (e.g. malformed id) |

### 3.8 `POST /api/updateCoun`

Auth: **Public (unauthenticated)**. Sets a product's stock.

**Request**: `{ "_id": "<productId>", "quantity": <new currentQuantity> }`

Behaviour: `updateOne({_id}, { ...(quantity && {currentQuantity: quantity}) })`. **If `quantity` is falsy (`0`, `""`, missing), nothing is updated**, and the response is still success.

| Status | Body |
|---|---|
| 200 | `{ message:"Product Updated", data:{acknowledged, matchedCount, modifiedCount, upsertedId, upsertedCount}, error:false, success:true }` |
| 400 | error envelope |

### 3.9 `GET /api/search?q=<text>`

Auth: Public. Case-insensitive regex match on `productName` OR `category`. `q` is used as a regex **without escaping**. A missing `q` matches everything, and an invalid pattern (e.g. `q=(`) returns an error.

| Status | Body |
|---|---|
| 200 | `{ data:[product…], message:"Search Product list", error:false, success:true }` |
| 200 | `{ message:"Invalid regular expression…", error:true, success:false }` |

### 3.10 `POST /api/filter-product`

Auth: Public. **Request**: `{ "category": ["mobiles", "watches"] }`. Products whose `category` is in the list. An empty or missing list returns `[]`.

| Status | Body |
|---|---|
| 200 | `{ data:[product…], message:"product", error:false, success:true }` |
| 200 | error envelope |

---

## 4. Cart

Cart line object as returned by `view-card-product` (with `productId` populated):
```json
{ "_id": "<cartLineId>", "productId": { <product> }, "quantity": 1, "userId": "<userId>",
  "createdAt": "…", "updatedAt": "…", "__v": 0 }
```

### 4.1 `POST /api/addtocart`

Auth: **Cookie**. **Request**: `{ "productId": "<productId>" }`

| Status | Body |
|---|---|
| 200 | `{ data:<cart line, quantity 1>, message:"Product Added in Cart", success:true, error:false }` |
| 200 | `{ message:"Already exits in Add to cart", success:false, error:true }` |
| 200 | `"Please Login...!"` (no cookie) |

The product's existence and stock are not checked.

### 4.2 `GET /api/view-card-product`

Auth: **Cookie**. Returns the caller's cart lines, populated.

**200**: `{ data:[cartLine…], success:true, error:false }` (no `message`).

### 4.3 `POST /api/update-cart-product`

Auth: **Cookie**. **Request**: `{ "_id": "<cartLineId>", "quantity": <n> }`

Updates by `_id` only, with **no ownership check**. A falsy `quantity` means nothing changes. Stock is not checked on the server.

**200**: `{ message:"Product Updated", data:<UpdateResult>, error:false, success:true }`

### 4.4 `POST /api/delete-cart-product`

Auth: **Cookie**. **Request**: `{ "_id": "<cartLineId>" }`. Deletes by `_id` only, with **no ownership check**.

**200**: `{ message:"Product Deleted From Cart", error:false, success:true, data:{acknowledged, deletedCount} }`

---

## 5. Orders

Order line ("book") object:
```json
{ "_id": "…", "productId": "<productId>" | { <product> when populated }, "productName": "…", "quantity": 1,
  "userId": "…", "status": "Pending", "name": "…", "email": "…", "city": "…",
  "mnumber": 9876543210, "pincode": 411001, "address": "…", "createdAt": "…", "updatedAt": "…" }
```

### 5.1 `POST /api/booking`

Auth: **Cookie**. Creates **one** order line, then **deletes every cart line of every user** (`addtocarts.deleteMany({})`).

**Request** (as sent by `OrderPage.js`):
```json
{ "productId": { "_id": "…", "...": "populated product" }, "productName": "…", "quantity": 2,
  "userId": "<from cart line>", "status": "Pending", "name": "…", "email": "…",
  "city": "…", "mnumber": "9876543210", "pincode": "411001", "address": "…" }
```
`userId` is taken from the body, not from the token. Nothing is validated, and stock is not checked here.

| Status | Body |
|---|---|
| 201 | `{ message:"Product upload successfully", error:false, success:true, data:<order line> }` (the message text is copied from the product upload) |
| 200 | error envelope (e.g. `mnumber` cast failure) |

### 5.2 `GET /api/historyALL`

Auth: **Cookie**. The caller's order lines, newest first, with `productId` populated. The server also groups them by minute, but only logs the result to the console.

| Status | Body |
|---|---|
| 200 | `{ message:"All Product", success:true, error:false, data:[orderLine…] }` |
| 400 | error envelope |

### 5.3 `GET /api/adminOrder`

Auth: **Public (unauthenticated)**. Every order line in the system (including customer name, email, phone and address), newest first, with `productId` populated.

| Status | Body |
|---|---|
| 200 | `{ message:"All Product", success:true, error:false, data:[orderLine…] }` |
| 400 | error envelope |

### 5.4 `POST /api/updatestatus`

Auth: **Cookie** (no role check). **Request**: `{ "_id": "<orderLineId>", ...fieldsToSet }`. The UI sends the whole order line with a new `status`. Any field can be overwritten.

| Status | Body |
|---|---|
| 200 | `{ message:"Product update successfully", data:<order line BEFORE update>, success:true, error:false }` |
| 400 | error envelope |

---

## 6. Error behaviour summary

| Endpoint(s) | Success status | Error status |
|---|---|---|
| signup, upload-product, booking | 201 | 200 |
| signin, user-details, userLogout, product-details, addtocart, view-card-product, update-cart-product, delete-cart-product, search, filter-product | 200 | 200 |
| all-user, get-product, update-product, get-categoryProduct, category-product, historyALL, productdet, updateCoun, adminOrder, updatestatus | 200 | 400 |
| Any **Cookie** endpoint without a cookie | — | 200 (`"Please Login...!"`) |

There is no 404 handler for unknown routes, so Express's default HTML `Cannot GET /api/...` response applies. There is
no global error middleware: an exception thrown outside a controller's `try` produces Express's default 500 HTML page.
