# ShopFlick: Database Schema

- **Database**: MongoDB, accessed through **Mongoose 8.4.3** (`backend/package.json`). The connection string comes from `MONGODB_URI` (`backend/config/db.js`).
- **Schemas**: four, in `backend/models/`. All use `{ timestamps: true }`, so every document has `createdAt` and `updatedAt` (Date), maintained by Mongoose.
- **Strict mode**: Mongoose's default `strict: true` applies, so fields not in a schema are silently dropped on save.
- **Migrations / seeds**: none in the repository. The database name is whatever `MONGODB_URI` specifies (**cannot verify**: the `.env` contents were not inspected).

| Model name (code) | Collection name in MongoDB* | File | Purpose |
|---|---|---|---|
| `user` | `users` | `models/userModel.js` | Accounts and roles |
| `product` | `products` | `models/productModel.js` | Catalogue and stock |
| `addToCart` | `addtocarts` | `models/cartProduct.js` | Cart lines (one per user and product) |
| `book` | `books` | `models/bookModel.js` | Order lines (one per ordered product) |

\* Collection names follow Mongoose's default pluralise-and-lowercase rule. They are not set explicitly in code.

---

## 1. `users`

Source: `backend/models/userModel.js`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | PK, auto | |
| `name` | String | — | Not required at schema level. The sign-up controller requires it |
| `email` | String | **`required: true`, `unique: true`** | Unique index. Case-sensitive (no lowercasing or trimming) |
| `password` | String | — | bcrypt hash (`$2a$10$…`). There is no `select: false`, so it is returned by every query |
| `role` | String | — | `"GENERAL"` at sign-up. `"ADMIN"` must be set by hand. No enum |
| `createdAt`, `updatedAt` | Date | auto | |

**Indexes**: `_id_` and a unique index on `email` (created by Mongoose `autoIndex` at startup).

---

## 2. `products`

Source: `backend/models/productModel.js`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | PK, auto | |
| `productName` | String | — | |
| `brandName` | String | — | |
| `category` | String | — | Free text at DB level. The UI uses 13 fixed values (see [REQUIREMENTS §4](REQUIREMENTS.md#4-application-constraints)) |
| `productImage` | Array (`[]` = Mixed) | — | In practice an array of Cloudinary image URL strings. `[0]` is used as the thumbnail everywhere |
| `description` | String | — | Saved by the admin forms but **never shown** in the storefront |
| `price` | Number | — | MRP / original price (shown struck through) |
| `sellingPrice` | Number | — | Actual price. Used for cart totals and analytics |
| `currentQuantity` | Number | — | Stock on hand. Decremented by checkout through `/api/updateCoun` |
| `createdAt`, `updatedAt` | Date | auto | `createdAt` is used to sort the product list |

**Indexes**: `_id_` only.

The file also imports `ObjectId` from the `mongodb` package and never uses it.

---

## 3. `addtocarts` (cart lines)

Source: `backend/models/cartProduct.js`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | PK, auto | Used by the client as the cart-line id for update and delete |
| `productId` | **String**, `ref: 'product'` | — | Logical FK → `products._id`. Stored as a string, not an ObjectId. `.populate('productId')` still works because Mongoose casts it when querying `products` |
| `quantity` | Number | — | Starts at `1`. The client keeps it between 1 and the product's stock |
| `userId` | String | — | Logical FK → `users._id` (string form). Taken from the JWT on add |
| `createdAt`, `updatedAt` | Date | auto | |

**Indexes**: `_id_` only. Uniqueness of `(userId, productId)` is enforced **only in application code**
(`addToCartController.js:8`), so concurrent adds could create duplicates.

---

## 4. `books` (order lines)

Source: `backend/models/bookModel.js`. "Book" here means *booking*, i.e. an order.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `_id` | ObjectId | PK, auto | Used by the admin status editor |
| `productId` | **String**, `ref: 'product'` | — | Logical FK → `products._id`. The client sends the populated product object, and Mongoose casts it to its `_id` string |
| `productName` | String | — | Copy of the product name at order time |
| `quantity` | Number | — | Units ordered |
| `userId` | String | — | Logical FK → `users._id`. **Supplied by the client** (copied from the cart line), not taken from the token |
| `status` | String | — | `Pending` at creation. UI values: `Pending`, `Shipped`, `InTransit`, `Delivered`. No enum |
| `name` | String | — | Shipping: recipient full name |
| `email` | String | — | Shipping: contact email |
| `city` | String | — | Shipping: city (used by the city analytics chart) |
| `mnumber` | Number | — | Shipping: mobile number. Stored as a number, so leading zeros and `+` prefixes are lost; a non-numeric value fails the cast |
| `pincode` | Number | — | Shipping: postal code. Stored as a number |
| `address` | String | — | Shipping: address line |
| `createdAt`, `updatedAt` | Date | auto | `createdAt` truncated to the minute is how the UI groups lines into "orders" |

**Indexes**: `_id_` only.

**Not stored**: unit price at order time, order total, tax, an order/group id, or payment info. Revenue analytics
read the product's **current** `sellingPrice` through populate, so changing a product price rewrites historical revenue.

---

## 5. Relationships

```mermaid
erDiagram
    users ||--o{ addtocarts : "userId (string)"
    users ||--o{ books : "userId (string, client-supplied)"
    products ||--o{ addtocarts : "productId (string, ref product)"
    products ||--o{ books : "productId (string, ref product)"

    users {
        ObjectId _id PK
        String name
        String email UK "required, unique"
        String password "bcrypt hash"
        String role "GENERAL | ADMIN"
        Date createdAt
        Date updatedAt
    }
    products {
        ObjectId _id PK
        String productName
        String brandName
        String category
        Array productImage "URL strings"
        String description
        Number price
        Number sellingPrice
        Number currentQuantity
        Date createdAt
        Date updatedAt
    }
    addtocarts {
        ObjectId _id PK
        String productId FK
        Number quantity
        String userId FK
        Date createdAt
        Date updatedAt
    }
    books {
        ObjectId _id PK
        String productId FK
        String productName
        Number quantity
        String userId FK
        String status
        String name
        String email
        String city
        Number mnumber
        Number pincode
        String address
        Date createdAt
        Date updatedAt
    }
```

- None of these relationships are enforced by the database. MongoDB has no foreign keys and the code does no cascades.
- **Deleting** is never done for users or products, so orphaned references are unlikely from the app itself. A product removed by hand would leave cart and order lines whose populated `productId` is `null`, and the UI would crash on `productId.productImage[0]` in several places (e.g. `ProductStatus.js:53`).
- `userId` is a string copy of the user's ObjectId. The code never populates or joins on it.

---

## 6. Database operations by collection

| Collection | Operation | Mongoose call | Endpoint / controller |
|---|---|---|---|
| users | Find by email | `findOne({email})` | `signup` (dup check), `signin` |
| users | Insert | `new userModel(payload).save()` | `signup` |
| users | Find by id | `findById(req.userId)` | `user-details`, `helpers/permission.js` |
| users | List all | `find()` | `all-user` |
| products | Insert | `new productModel(req.body).save()` | `upload-product` |
| products | Update (merge body) | `findByIdAndUpdate(_id, rest)` (returns the pre-update doc) | `update-product` |
| products | Set stock | `updateOne({_id}, {currentQuantity})` (no-op if the quantity is falsy) | `updateCoun` |
| products | List all, newest first | `find().sort({createdAt:-1})` | `get-product` |
| products | Distinct categories, then one each | `distinct('category')`, then `findOne({category})` per category (N+1) | `get-categoryProduct` |
| products | By category | `find({category})` | `category-product` |
| products | By category list | `find({category: {$in: list}})` | `filter-product` |
| products | Regex search | `find({$or:[{productName: re},{category: re}]})`, `re = new RegExp(q,'i')` | `search` |
| products | By id | `findById(productId)` | `product-details`, `productdet` |
| addtocarts | Exists check | `findOne({productId, userId})` | `addtocart` |
| addtocarts | Insert | `save()` with `quantity: 1` | `addtocart` |
| addtocarts | User's cart | `find({userId}).populate('productId')` | `view-card-product` |
| addtocarts | Update qty | `updateOne({_id}, {quantity})` (no-op if the quantity is falsy; no owner filter) | `update-cart-product` |
| addtocarts | Delete line | `deleteOne({_id})` (no owner filter) | `delete-cart-product` |
| addtocarts | **Delete all** | `deleteMany({})` | `booking` (after each order line) |
| books | Insert | `new bookModel(req.body).save()` | `booking` |
| books | User history | `find({userId}).sort({createdAt:-1}).populate('productId')` | `historyALL` |
| books | All orders | `find().sort({createdAt:-1}).populate('productId')` | `adminOrder` |
| books | Update (merge body) | `findByIdAndUpdate(_id, rest)` (returns the pre-update doc) | `updatestatus` |

**Transactions**: none. **Aggregations**: none on the server (all analytics are computed in the browser).
**Pagination**: none.

---

## 7. Example documents

Field values below are illustrative. They were written to show the shapes the code produces; none were read from a real database.

```jsonc
// users
{ "_id": "6676…", "name": "Asha", "email": "asha@example.com",
  "password": "$2a$10$…", "role": "GENERAL",
  "createdAt": "2024-06-20T09:12:00.000Z", "updatedAt": "…" }

// products
{ "_id": "6677…", "productName": "boAt Airdopes 141", "brandName": "boAt",
  "category": "airpodes", "productImage": ["http://res.cloudinary.com/<cloud>/image/upload/v…/x.jpg"],
  "description": "…", "price": 4490, "sellingPrice": 1299, "currentQuantity": 25, … }

// addtocarts
{ "_id": "6678…", "productId": "6677…", "quantity": 2, "userId": "6676…", … }

// books
{ "_id": "6679…", "productId": "6677…", "productName": "boAt Airdopes 141", "quantity": 2,
  "userId": "6676…", "status": "Pending", "name": "Asha", "email": "asha@example.com",
  "city": "Pune", "mnumber": 9876543210, "pincode": 411001, "address": "…", … }
```
