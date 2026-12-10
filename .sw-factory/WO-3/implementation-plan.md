<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-3

**Work Order:** WO-3 — feat: phase 2 - accounts and sessions

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #3 and PR #13. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #3 as written

**PRD reference:** F1 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-06, P-12…P-28 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 2](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-2-accounts-and-sessions-issue-3-f1)  
**Blocked by:** #2, Q4

#### Goal
People can sign up, sign in, stay signed in for 8 hours and sign out safely; the first admin exists.

#### Acceptance criteria
- [ ] **F1-AC1** A guest registers with name (1–100 chars), email, password and confirm password, each password field with a show/hide toggle. Success → `201` with the user (id, name, email, role, createdAt). No session cookie is set
- [ ] **F1-AC2** Confirm password must equal password, checked in the form and on the server (`400`, field `confirmPassword`)
- [ ] **F1-AC3** Email is trimmed and lower-cased before saving and before lookup. `A@x.com` and `a@x.com` are the same account
- [ ] **F1-AC4** A duplicate email returns `409` `EMAIL_TAKEN`, shown under the email field. Two sign-ups with the same email at the same moment give one `201` and one `409`, never a `500`
- [ ] **F1-AC5** Password length is 8–72 characters (`400` otherwise)
- [ ] **F1-AC6** New users are always `GENERAL`. A `role` field in the request is ignored
- [ ] **F1-AC7** After sign-up the user lands on `/login` with the toast "Account created. Please sign in."
- [ ] **F1-AC8** Sign-in with the right email and password → `200`, `Set-Cookie: SHOPFLICK_SESSION` (HttpOnly, SameSite=Lax, Path=/, Max-Age=28800, Secure outside dev), and the user in the body. A wrong email or wrong password both return `401` "Email or password is incorrect"
- [ ] **F1-AC9** On every page load the app calls `GET /api/auth/me` (200 user / 401) and shows **Login** or **Logout** in the header
- [ ] **F1-AC10** After 5 failed sign-ins for one email within 15 minutes, further attempts return `429` with `Retry-After` until 15 minutes after the 5th failure. A successful sign-in resets the count. The tracking store is bounded
- [ ] **F1-AC11** A token older than 8 hours, with a bad signature, or for a deleted user is treated as signed out: `401` on protected endpoints and no 500. Tokens issued before the user's last password change are rejected
- [ ] **F1-AC12** `POST /api/auth/logout` → `204`, and the cookie is cleared with the same attributes. Afterwards `/api/auth/me` returns 401, and the client drops every cached query, so nothing of the previous user is shown to the next one
- [ ] **F1-AC13** If `SHOPFLICK_ADMIN_EMAIL` and `SHOPFLICK_ADMIN_PASSWORD` are set and no user has that email, an `ADMIN` with that email is created at start-up. Running it again changes nothing
- [ ] **F1-AC14** No response or log line contains a password hash or a JWT. One test checks every user-shaped DTO
- [ ] **F1-AC15** The login page's `?next=` parameter is followed only when it is a same-origin relative path (`/…`, not `//…`). Otherwise the user goes to `/`

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T2.01 | DB | `V1__users.sql` |
| T2.02 | BE | User entity, registration service |
| T2.03 | BE | JWT, session cookies, token resolver, user loader |
| T2.04 | BE | Auth controller (register, login, logout, me) |
| T2.05 | BE | Login lockout |
| T2.06 | BE | Admin bootstrap |
| T2.07 | FE | Session hooks, header Login/Logout |
| T2.08 | FE | Login and sign-up pages |
| T2.09 | FE | `proxy.ts` route guard |
| T2.10 | QA | TC-AUTH-01…22, E2E auth |

**Risks:** two sign-ups at once (unique constraint → 409, test with two threads). Open redirect in `next` (allow only `^/(?!/)`). Previous user's cache after switching accounts (`queryClient.clear()`, E2E test). Bounded lockout map (Caffeine `maximumSize`). Password over 72 bytes (validated as ≤ 72 **bytes**, not chars; test with Hindi text).

**Exit:** F1-AC1…15 pass. `v2.0.0-alpha.1` tagged (Phases 1–2).

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #3

### Comment by saras1122 on 2026-12-09

##### Plan (station 3): Phase 2, accounts and sessions

Sharpened from [IMPLEMENTATION_PLAN Phase 2](https://github.com/saras1122/shopflick-clonev2/blob/docs/1-rebuild-plan/docs/IMPLEMENTATION_PLAN.md#phase-2-accounts-and-sessions-issue-3-f1). Branch: `feat/3-accounts`, stacked on #12 until #11 and #12 are merged. **Waiting for approval:** remove `status:awaiting-approval` to start building.

###### API (API_SPEC §2)
| ID | Method + path | Request → response | Who |
|---|---|---|---|
| A2 | `POST /api/auth/register` | `{name, email, password, confirmPassword}` → `201` `UserDto`, `Location: /api/auth/me`, **no** session cookie. `400 VALIDATION_FAILED` (field errors) · `409 EMAIL_TAKEN` | public + CSRF |
| A3 | `POST /api/auth/login` | `{email, password}` → `200` `UserDto` + `Set-Cookie: SHOPFLICK_SESSION` (HttpOnly, SameSite=Lax, Path=/, Max-Age=28800, Secure when `SHOPFLICK_COOKIE_SECURE`). `401 BAD_CREDENTIALS` "Email or password is incorrect" (same body for an unknown email and a wrong password) · `429 TOO_MANY_ATTEMPTS` + `Retry-After` | public + CSRF |
| A4 | `POST /api/auth/logout` | → `204`, cookie cleared with identical attributes and `Max-Age=0` | public + CSRF |
| A5 | `GET /api/auth/me` | → `200` `UserDto` · `401 UNAUTHENTICATED` | public (401 if signed out) |

- `UserDto = {id, name, email, role, createdAt}`. It is the only user shape returned and never carries a hash or token.
- Session token: HS256 JWT (Nimbus) with `sub` = user id, `iat`, and `exp` = `iat` + 8 h, read from the cookie by a `CookieBearerTokenResolver` on the resource server. `SessionUserConverter` loads the user on every request and rejects a token when the user is missing or `iat` < `password_changed_at`. Token time checks use the `Clock` bean, so tests can move time.
- Every invalid token (expired, tampered, `alg: none`, garbage) → treated as signed out → `401` problem JSON, never a 500.

###### Data
`V1__users.sql`, exactly as in DATABASE_DESIGN §V1: `users` with `uk_users_email`, `ck_users_role`, `ck_users_email_lower`, a `version` column, UTC timestamps, and `ix_users_role`. JPA entity `User` + `UserRepository` in `com.shopflick.auth`.

###### Backend
- **`AuthService.register`:** trims and lower-cases the email (also on lookup), BCrypt strength 10, role always `GENERAL` (a `role` field in the body is ignored because the DTO has no such field), `existsByEmail` check plus a unique-key race → `409 EMAIL_TAKEN` (mapping already in place).
- **`RegisterRequest` validation:**
  - name 1–100 characters after trim
  - email format, ≤ 254 characters
  - password 8–72 characters **and** ≤ 72 UTF-8 bytes (BCrypt's limit; see the clarification below)
  - class-level `@PasswordsMatch` reports on `confirmPassword`
- **`LoginAttemptService`:**
  - keyed by lower-cased email, bounded at 10,000 keys (ARCHITECTURE §3.2)
  - the 5th failure within 15 minutes locks the email until 15 minutes after that failure
  - attempts during the lockout don't extend it, and a success clears the count
  - time comes from the `Clock` bean
- **`AdminBootstrap`** (`ApplicationRunner`): when `SHOPFLICK_ADMIN_EMAIL` and `SHOPFLICK_ADMIN_PASSWORD` are set and no user has that email, it creates an ADMIN. It is idempotent, warns and leaves an existing user unchanged, and never logs the password.
- **Config:** `AppProperties` gains `admin.email` and `admin.password`. `ErrorCode` gains `BAD_CREDENTIALS` (401), and ARCHITECTURE §3.6 is updated.
- **New dependencies:** `spring-boot-starter-security-oauth2-resource-server` (JWT decoding and validation), `com.github.ben-manes.caffeine:caffeine` (the bounded, expiring lockout store named in ARCHITECTURE).

###### UI (UI_DESIGN §2, §4)
- **Hooks** in `lib/queries.ts`:
  - `useSession()` = `useQuery(queryKeys.session)`, which treats 401 as signed out (`null`), not as an error
  - `useLogin`, `useRegister`, `useLogout`; login and logout call `queryClient.clear()` and then set the session
- **Header:** shows **Login** or **Logout** from `useSession()`. While loading it reserves the space (no flicker); if `/me` fails with a 5xx it shows Login and keeps the page usable.
- **`/login`:**
  - fields: email, password with a show/hide toggle, and a "Forgot password?" link to `/forgot-password` (that page arrives in Phase 8)
  - errors: field errors inline; a 401 shows "Email or password is incorrect"; a 429 shows "Too many attempts. Try again in N minutes."; a network failure shows the generic message
  - after success it redirects to `safeNext(next)`
- **`/sign-up`:**
  - four fields, show/hide toggles on both password fields, and a Zod schema that mirrors the server rules
  - the server's field errors are mapped onto the form, and a 409 appears under the email field
  - success shows the toast "Account created. Please sign in." and goes to `/login`
  - the submit button is disabled while the request runs
- **`safeNext`:** allows only same-origin relative paths (`/…`, not `//…`, `/\…` or absolute URLs); anything else goes to `/`.
- **`proxy.ts`:** requests without the session cookie on `/cart`, `/booking`, `/history/*` and `/admin-panel/*` are sent to `/login?next=<path+query>`. This only checks that the cookie exists; the server stays the authority.
- **New dependencies:** `react-hook-form`, `zod`, `@hookform/resolvers` (forms, from the approved stack).

###### Tests (TEST_CASES §3)
- TC-AUTH-01…19 backend: `I` integration and `U` unit; TC-AUTH-06 is a two-thread `K` test. Adds `MutableClock` and user/session helpers to `IntegrationTest`.
- TC-AUTH-20 and TC-AUTH-21: frontend `C` tests (`safeNext`, login and sign-up forms, header).
- TC-AUTH-22: E2E `auth.spec.ts` in the CI docker job.
- Every new endpoint gets success, validation and authorization tests: 401 for `/me` signed out, and 403 without CSRF on each POST.

###### Risks (the six questions)
| Question | Answer in this plan |
|---|---|
| **Two at once** | Two sign-ups with one email: the unique key plus the 409 mapping. TC-AUTH-06 runs two threads and expects exactly one 201 and one 409. Double-clicked submit: the button is disabled while the request runs |
| **Whose data** | `/me` returns only the caller. Login and logout call `queryClient.clear()`, so the next user never sees the previous user's cache (TC-AUTH-22). No hash or JWT in any response or log (TC-AUTH-19) |
| **Bad input** | Field validation on the server and mirrored in Zod. A password over 72 bytes (25 Hindi characters) → 400. `role` in the body is ignored. Open redirect in `?next=` blocked by `safeNext`. Email case and whitespace normalised |
| **Limits** | The 5th failed sign-in → lockout, then a 429 with `Retry-After`. The lockout store is bounded (TC-AUTH-16). The token expires at exactly 8 h (TC-AUTH-11) |
| **Stale views** | The header's Login/Logout follows the session query, which is cleared and refetched on login and logout. Protected pages are guarded in `proxy.ts` |
| **Failure** | An expired or invalid cookie means signed out, with no 500. Network failure: the form shows the message and keeps the input. A 5xx from `/me` shows Login without breaking the page |

###### Clarifications (not plan changes)
- **F1-AC5** says "8–72 characters". BCrypt only uses the first 72 **bytes**, so the server also limits the password to 72 UTF-8 bytes. That is what TC-AUTH-03 and the IMPLEMENTATION_PLAN risk note expect. The validation message says so.
- The CSRF token is not rotated at sign-in in this phase (the session is a stateless JWT cookie; ADR-0002 accepts this). Hardening is reviewed in Phase 9.

###### Out of scope
- Password reset pages and endpoints (Phase 8). The link exists but leads to a 404 until then.
- Admin user management (Phase 7).
- Cart and orders, which only exist here as guarded paths.

**Exit:** F1-AC1…15 pass, CI is green, and `v2.0.0-alpha.1` is tagged after merge (Phases 1–2).
