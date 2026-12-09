# ShopFlick: Authentication and Authorization

| Concern | Implementation | Files |
|---|---|---|
| Identity store | `users` collection (email, bcrypt hash, role) | `backend/models/userModel.js` |
| Password hashing | `bcryptjs`, salt rounds 10 | `backend/controller/userSignUp.js:25-26` |
| Credential check | `bcrypt.compare` | `backend/controller/userSignin.js:21` |
| Token | JWT via `jsonwebtoken` (default HS256), 8 h expiry | `backend/controller/userSignin.js:26-30` |
| Token transport | httpOnly cookie `token` | `backend/controller/userSignin.js:32-38` |
| Request authentication | `authToken` middleware | `backend/middleware/authToken.js` |
| Role check (server) | `uploadProductPermission` (async, **never awaited**) | `backend/helpers/permission.js` |
| Role check (client) | Header "ADMIN" link `onClick` only | `frontend/src/components/Header.js:55-64` |
| Client session state | Redux `user` slice, filled from `/api/user-details` | `frontend/src/App.js`, `store/userSlice.js` |

---

## 1. Roles

Defined as plain strings. The constants live in `frontend/src/common/role.js`:

```js
const ROLE = { ADMIN: "ADMIN", GENERAL: "GENERAL" }
```

- New users always get `GENERAL` (`userSignUp.js:34`). The spread `...req.body` comes **before** `role: "GENERAL"`, so a client cannot choose its own role at sign-up.
- **There is no way to grant `ADMIN` in the application.** No endpoint updates `role`, and `ChangeUserRole.js` is an empty component. An operator must edit the document in MongoDB by hand (e.g. `db.users.updateOne({email}, {$set:{role:"ADMIN"}})`).
- The backend never reads `ROLE`. It compares against the literal `'ADMIN'` in `helpers/permission.js:7`.

---

## 2. Registration flow

```mermaid
sequenceDiagram
    participant UI as SignUp.js
    participant API as POST /api/signup
    participant DB as users
    UI->>API: {name, email, password, confirmpassword}
    API->>DB: findOne({email})
    alt exists
        API-->>UI: 200 {error:true, message:"error"}
        Note over UI: no toast shown on failure
    else
        API->>API: require email, password, name
        API->>API: salt = genSaltSync(10); hash = hashSync(password, salt)
        API->>DB: save({...body, role:"GENERAL", password:hash})
        API-->>UI: 201 {success:true, data:<user incl. hash>}
        UI->>UI: toast.success → navigate("/login")
    end
```

Observations:
- There is **no password policy** (length, complexity), **no email format check** on the server (the client uses `type="email"`), and **no email normalisation** (`A@x.com` and `a@x.com` are different users).
- Confirm password is collected but never compared.
- Hashing uses the **synchronous** bcrypt API (`genSaltSync`/`hashSync`) inside an async handler, which blocks the event loop for each sign-up. The `await` on `hashSync` does nothing.
- The response includes the password hash.
- There is no email verification and no automatic login after sign-up.

---

## 3. Login flow

```mermaid
sequenceDiagram
    participant UI as Login.js
    participant API as POST /api/signin
    participant DB as users
    participant App as App.js (Context.fetchUserDetails)
    UI->>API: {email, password} (credentials: include)
    API->>API: require email & password
    API->>DB: findOne({email})
    alt not found
        API-->>UI: 200 {error:true, "User not found"}
    else found
        API->>API: bcrypt.compare(password, user.password)
        alt mismatch
            API-->>UI: 200 {error:true, "Please check Password"}
        else match
            API->>API: jwt.sign({_id, email}, TOKEN_SECRET_KEY, {expiresIn: 28800})
            API-->>UI: 200 Set-Cookie: token=<jwt>; HttpOnly; Secure; SameSite=None<br/>{success:true, data:<jwt>}
            UI->>App: fetchUserDetails()
            App->>App: GET /api/user-details → dispatch(setUserDetails(user))
            UI->>UI: toast.success → navigate("/")
        end
    end
```

Observations:
- The different messages "User not found" and "Please check Password" let a caller **find out which emails are registered**.
- There is no rate limiting, lockout or CAPTCHA.
- The JWT is **also returned in the JSON body** (`data`). The frontend ignores it.
- The login page logs its form state, including the typed password, to the browser console on every render (`Login.js:55`).

---

## 4. Request authentication (middleware)

`backend/middleware/authToken.js`:

```js
const token = req.cookies?.token
if (!token) return res.status(200).json({ message: "Please Login...!", error: true, success: false })

jwt.verify(token, process.env.TOKEN_SECRET_KEY, function (err, decoded) {
    if (err) { console.log("error auth", err) }
    req.userId = decoded?._id
    next()                       // ← called even when err is set
});
```

| Case | Outcome |
|---|---|
| No cookie | Request ends with HTTP 200 and `error:true`. The client shows "Please Login...!" |
| Valid token | `req.userId` = user's id string, and the handler runs |
| **Expired or tampered token** | `req.userId = undefined`, and **the handler still runs** |

So the "protected" endpoints only check that *a cookie named `token` exists*. What a handler then does with
`req.userId === undefined` depends on that handler:
- `user-details` → `findById(undefined)` → `data: null`, so the client treats the user as logged out.
- `upload-product`, `update-product`, `all-user`, `updatestatus`, `update-cart-product`, `delete-cart-product` → they **do not use `userId` for authorization**, so they **work fully** with any garbage cookie value.
- `addtocart`, `view-card-product`, `historyALL` → they query or store with `userId: undefined`. How Mongoose and the driver treat an `undefined` filter value here was **not verified**.

The user id is never looked up in the database by the middleware, so a deleted user's valid token keeps working until it expires.

---

## 5. Session and token management

| Property | Value |
|---|---|
| Token type | JWT, signed with the symmetric secret `TOKEN_SECRET_KEY` (algorithm is the `jsonwebtoken` default, HS256) |
| Claims | `_id`, `email`, `iat`, `exp` (no role claim) |
| Lifetime | 8 hours (`expiresIn: 60*60*8`) |
| Cookie name | `token` |
| Cookie flags | `HttpOnly`, `Secure`, `SameSite=None`. **No `Max-Age`/`Expires`**, so it is a browser-session cookie. No `domain`. Path defaults to `/` |
| Refresh | None. After 8 h the token fails verification, but because of §4 the user mostly keeps their privileges. Only `user-details` returns `null`, so the header shows "Login" |
| Revocation | None (no denylist, no token versioning) |
| Client storage | Only the httpOnly cookie. The Redux store holds the user object returned by `/user-details` (in memory, lost on reload, rebuilt on mount) |
| CSRF protection | No CSRF token. It relies on CORS (single origin) and on the JSON content type, which forces a preflight for cross-origin requests |

### Logout

`GET /api/userLogout` calls `res.clearCookie("token")` **without** the `secure`/`sameSite` options used when the
cookie was set. In a cross-site deployment (frontend and API on different sites), browsers may refuse the
clearing `Set-Cookie`, because a cookie without `SameSite=None; Secure` cannot be set on a cross-site response.
In that case the cookie survives, even though the client sets its Redux user to `null`. *(Inferred from browser
cookie rules; not verified against a running deployment.)* Logout is a `GET` and requires no authentication.

---

## 6. Role-based permissions

### 6.1 The server-side permission helper

```js
// backend/helpers/permission.js
const uploadProductPermission = async (userId) => {
    const user = await userModel.findById(userId)
    if (user.role === 'ADMIN') return true
    return false
}
```

It is used like this:

```js
// backend/controller/uploadProduct.js:7  and  backend/controller/updateProduct.js:7
if (!uploadProductPermission(sessionUserId)) { throw new Error("Permission denied") }
```

Because the helper is `async`, it returns a **Promise**, which is always truthy. `!Promise` is `false`, so the
check **never fails**, and any caller that gets past `authToken` can create or modify products. The Promise also
runs unobserved: if `userId` is undefined, `user` is `null`, `user.role` throws, and the result is an unhandled
promise rejection.

No other controller calls the helper at all.

### 6.2 Effective permission matrix (backend)

| Endpoint | Intended | Actually enforced |
|---|---|---|
| `signup`, `signin`, `userLogout` | Public | Public |
| `get-product`, `get-categoryProduct`, `category-product`, `product-details`, `productdet`, `search`, `filter-product` | Public | Public |
| `user-details` | Logged-in user | Cookie present |
| `addtocart`, `view-card-product` | Owner | Cookie present. Scoped by `req.userId` |
| `update-cart-product`, `delete-cart-product` | Owner of the cart line | Cookie present. **Any cart line by `_id`** |
| `booking` | Logged-in user, for themselves | Cookie present. `userId` taken from the body. **Wipes all carts** |
| `historyALL` | Owner | Cookie present. Scoped by `req.userId` |
| `upload-product`, `update-product` | ADMIN | Cookie present (role check broken) |
| `all-user` | ADMIN | Cookie present |
| `updatestatus` | ADMIN | Cookie present |
| `adminOrder` | ADMIN | **Nobody: public** |
| `updateCoun` | System (checkout) | **Nobody: public** |

---

## 7. Protected routes and authorization checks

### 7.1 Frontend

There are **no route guards** in `frontend/src/routes/index.js`. The only checks are:

| Place | Check | Effect |
|---|---|---|
| `Header.js:55-64` ("ADMIN" link) | `user?.role === 'ADMIN'` | Non-admins get the toast "You do not have permission to access this page." and navigation is blocked |
| `Header.js:85` ("SHOES" link) | none | Links straight to `/admin-panel`, **skipping the check above** |
| `Header.js:104` | `user?._id` | Shows Logout or Login |
| `AdminPanel.js` | none | Renders for anyone who reaches the URL (and always shows the label "ADMIN") |
| Cart, Booking, History pages | none | For guests the API calls fail or return "Please Login...!" and the pages show empty states |

So `/admin-panel` and every sub-page can be opened by guests or customers by typing the URL. What they then see depends only on the backend:
- Guests: the users list fails ("Please Login...!" toast), products load (public), **orders and analytics load (public `adminOrder`)**, and uploads fail.
- Logged-in customers: **everything works**, including user listing, product creation/editing and order status changes.

### 7.2 Backend

Covered by §4 and §6. In short: authentication means "a cookie exists", and authorization does not exist.

---

## 8. Password handling summary

| Aspect | Behaviour |
|---|---|
| Algorithm | bcrypt (pure-JS `bcryptjs`), cost 10, per-user random salt embedded in the hash |
| Where hashed | Server, at sign-up only. No password change or reset flow exists |
| Transport | Plain JSON over the connection (HTTPS is assumed in production because of the `Secure` cookie) |
| Exposure | Hash returned by `signup`, `user-details` and `all-user`, and stored in Redux on the client. `userDetails.js:15` also logs the full user to the server console |
| Reset | Not implemented (`/forgot-password` is an empty page) |

---

## 9. Security findings related to auth (consolidated)

| # | Finding | Location |
|---|---|---|
| 1 | Admin permission check always passes (missing `await`) | `uploadProduct.js:7`, `updateProduct.js:7` |
| 2 | Invalid or expired JWT still passes the middleware | `authToken.js:22-28` |
| 3 | No role check on `all-user` or `updatestatus` | `routes/index.js:57,59` |
| 4 | `adminOrder` and `updateCoun` are unauthenticated | `routes/index.js:55-56` |
| 5 | Cart update/delete lack an ownership check | `updateAddToCartProduct.js:10`, `deleteAddToCartProduct.js:8` |
| 6 | Order `userId` is supplied by the client | `orderDetails.js:6`, `OrderPage.js:33` |
| 7 | Password hashes returned to clients | `userSignUp.js:42`, `userDetails.js:8-13`, `allUsers.js:7-11` |
| 8 | Logout may not clear the cookie cross-site | `userLogout.js:3` |
| 9 | Messages reveal which emails are registered | `userSignin.js:18,46` |
| 10 | Admin UI reachable by URL. "SHOES" link bypasses the client check | `Header.js:85`, `AdminPanel.js` |
| 11 | Secrets committed (`backend/.env`, `frontend/.env`). Hard-coded Gmail credentials in comments | repo, `orderDetails.js:13-16` |
| 12 | Typed password logged to the browser console | `Login.js:55` |
