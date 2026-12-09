# ShopFlick v2: Governing Principles

Every change to ShopFlick v2 must stay within these boundaries, whether a person or an AI agent writes it. A pull request that breaks one is not merged, even when CI is green.

- **MUST**: never broken.
- **SHOULD**: break only with a written reason in the PR.
- **MAY**: allowed.

To change this document, open a pull request labelled `governance` and add an ADR in [adr/](adr/) that explains why.

---

## 1. Product boundaries

1.1. ShopFlick is a **single-store** web shop for consumer electronics and shoes, priced in **INR**. It has three kinds of user: guest, `GENERAL` (shopper) and `ADMIN`.

1.2. **Parity first.** v2 MUST keep every v1 feature listed as *Keep*, *Fix* or *Complete* in [FEATURE_PARITY_MATRIX.md](FEATURE_PARITY_MATRIX.md). A v1 behaviour may be dropped only where the matrix says *Drop* and gives a reason.

1.3. The feature set is defined by the [PRD](PRD.md). Anything not in the PRD needs a PRD change first (an issue labelled `prd`).

1.4. Out of scope until the PRD says otherwise: real payment processing, multiple vendors, multiple currencies, product reviews and ratings, coupons, and sending real email. The UI MUST NOT pretend to do any of these. For example, there is no button labelled "Payment" when no payment happens, and no star ratings when nobody can rate.

1.5. **v1 URLs keep working.** Every v1 route (`/product-category`, `/booking`, `/history/...`, `/admin-panel/...` and the rest) either renders the matching v2 page or redirects to it ([UI_DESIGN.md §2](UI_DESIGN.md#2-route-map)).

## 2. Architecture boundaries

2.1. **The backend owns every business rule.** The Spring Boot API decides prices, totals, fees, stock, delivery estimates, order status and permissions. The frontend MAY display them, but it MUST NOT send a price, total or stock level for the server to trust. *(v1 computed stock in the browser: [SYSTEM_DESIGN §6.4](existing-system/SYSTEM_DESIGN.md#64-checkout-flow).)*

2.2. **Layering, by feature package.** The packages are `auth`, `catalog`, `cart`, `order`, `admin`, `analytics`, `media`, plus the shared packages `common` and `config`.
- **Controllers** handle HTTP only: binding, validation and status codes. They contain no business logic.
- **Services** hold the business rules and own transactions.
- **Repositories** access the data. Only services call them.
- **JPA entities MUST NOT leave the service layer.** Controllers accept and return DTOs (Java `record`s) only.
- An ArchUnit test enforces these rules ([TEST_STRATEGY.md §3](TEST_STRATEGY.md#3-backend)).

2.3. **Writes are transactional.** An operation that changes more than one row runs inside one `@Transactional` service method. Stock is decremented with an atomic conditional update (`UPDATE ... SET stock = stock - :q WHERE id = :id AND stock >= :q`), never with read-then-write.

2.4. **Money.** Money is `BigDecimal` in Java and `DECIMAL(12,2)` in the database, never `double`. An order stores the unit price, line totals, fee and grand total **at the time of purchase**. Reports read these stored values, never a product's current price.

2.5. **Schema changes go through Flyway** (`backend/src/main/resources/db/migration/V<n>__<what>.sql`). Hibernate runs with `ddl-auto=validate`. A merged migration MUST NOT be edited; write a new one. SQL stays portable (H2 now, possibly PostgreSQL later).

2.6. **One API style.** The API is REST under `/api`: nouns in the path, HTTP verbs for actions, and correct status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `413`, `415`, `429`). Errors use **RFC 9457 `application/problem+json`**. Every endpoint is in the OpenAPI document, and [API_SPEC.md](API_SPEC.md) is kept in step with it.

2.7. **The browser talks to the API only through the frontend's own origin** (`/api/*`, which Next.js rewrites to the backend). The cookie stays first-party, and no CORS is needed. All frontend calls go through `frontend/src/lib/api.ts`.

2.8. **Lists are paginated** on the server. No endpoint returns an unbounded collection, except fixed small sets such as categories.

## 3. Security boundaries (non-negotiable)

3.1. **Deny by default.** Spring Security lists each public route explicitly. Everything else requires sign-in. Everything under `/api/admin/**` requires the `ADMIN` role, **checked on the server**. Hiding a link in the UI is not access control. *(v1: [AUTH §6–7](existing-system/AUTHENTICATION_AND_AUTHORIZATION.md#6-role-based-permissions).)*

3.2. **Ownership.** A shopper can read or change only their own cart items and orders. The service layer checks ownership. A request for someone else's resource returns `404`, so the response does not reveal that the resource exists.

3.3. **An invalid or expired token means signed out.** It is never ignored to let the request continue.

3.4. **No secrets in git.** Configuration comes from environment variables. The repo holds only `.env.example` files with placeholder values. A PR that adds a real secret is closed, and the secret is rotated.

3.5. **No mass assignment.** Each request DTO lists exactly the fields a client may set. A client can never set `role` (except through the admin role endpoint), `id`, `status` (except through the admin status or cancel endpoints), `userId`, prices on orders, stock on orders, or timestamps.

3.6. **No credentials in output.** Password hashes, JWTs and reset tokens never appear in responses or logs. The one exception is `LoggingMailGateway`, which stands in for email until real delivery exists ([OPEN_QUESTIONS Q3](OPEN_QUESTIONS.md)). It writes the message body, reset link included, to a dedicated `MAIL` logger. That logger can be turned off with `SHOPFLICK_MAIL_LOG_BODY=false`.

3.7. **Validate at the boundary.** Every request DTO uses Bean Validation. Search text is a bound parameter with LIKE wildcards escaped. It is never concatenated into SQL or a regex.

3.8. **Auth cookie.** The JWT sits in an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie that is `Secure` outside local development and lives 8 hours. Requests that change state also need the CSRF token ([ADR-0002](adr/0002-auth-cookie-same-origin.md)).

3.9. **Passwords** are hashed with BCrypt (cost 10 or more). Password-reset tokens are random (at least 256 bits), single-use, stored only as a SHA-256 hash, and expire after 30 minutes.

3.10. **Uploads** accept only JPEG, PNG and WebP, up to 5 MB each and 8 per product. The type is checked from the file's content, not its name. Stored files get server-generated names.

## 4. Quality gates

4.1. **Every change starts as a GitHub issue** and lands through **one pull request** that says `Closes #<issue>`. Nobody pushes to `main` directly. Branch protection enforces this.

4.2. **CI MUST be green before merge.** The pipeline runs:
- **backend**: compile, unit and integration tests, ArchUnit rules, and the JaCoCo coverage gate (≥ 80 % lines overall, ≥ 90 % lines in `*Service` classes)
- **frontend**: lint, type check, unit and component tests (≥ 70 % lines in `src/lib` and `src/components`), and the production build
- **e2e**: Playwright against the Docker Compose stack (from Phase 3 on)
- **docker**: both images build

4.3. **Tests come with the behaviour.**
- Every business rule in a service has a unit test.
- Every endpoint has a MockMvc test for success, validation failure and **authorization failure**: signed out → 401, wrong role → 403, someone else's resource → 404.
- A bug fix starts with a test that fails without the fix.
- Each acceptance criterion in the PRD maps to at least one test case in [TEST_CASES.md](TEST_CASES.md).

4.4. Tests MUST NOT be deleted, skipped or weakened to make CI pass. The same goes for the security configuration.

4.5. Coverage thresholds and lint rules MAY go up. They MUST NOT go down without a `governance` PR.

## 5. Code conventions

5.1. **Branches:** `feat/<issue>-<slug>`, `fix/<issue>-<slug>`, `chore/<issue>-<slug>`, `docs/<issue>-<slug>`.

5.2. **Commits and PR titles** follow [Conventional Commits](https://www.conventionalcommits.org), for example `feat(cart): reject quantity above stock`. PRs are squash-merged, so the PR title becomes the commit on `main`.

5.3. **Backend:** Java 21 (records, sealed types and switch expressions where they help). Constructor injection only. No Lombok. Package by feature. `java.time` with UTC on the server.

5.4. **Frontend:** TypeScript `strict`. No `any` without a comment explaining why. Server state lives in TanStack Query. No global client store for server data. Forms use React Hook Form with Zod schemas.

5.5. **Dependencies:** a new runtime dependency needs one sentence in the PR explaining why the platform (Spring, Next.js, the JDK) is not enough. Versions are pinned through the lockfile and the Spring Boot BOM.

5.6. **Logging:** structured, one line per event. Never log request bodies on auth endpoints. Every log line carries a request id.

## 6. Rules for AI agents

An AI agent working in this repo (for example Claude Code) follows everything above, plus:

6.1. Read [AGENTS.md](../AGENTS.md), this file, the PRD section and the issue before writing code.

6.2. Stay inside the issue's scope. Anything else you notice goes into a **new issue**, not into this PR.

6.3. Never merge a PR with failing or pending checks. Never force-push `main`. Never use `--no-verify` or skip hooks.

6.4. If the issue conflicts with these principles, stop and say so on the issue instead of working around the conflict.

6.5. The merge decision stays with a person, unless a person has explicitly told the agent to merge green PRs.

## 7. Definition of Done

A change is done when all of these are true:

- [ ] The issue's acceptance criteria are met and checked off in the PR
- [ ] Tests for the new behaviour exist and pass, including the authorization cases, and [TEST_CASES.md](TEST_CASES.md) lists them
- [ ] CI is green
- [ ] OpenAPI and [API_SPEC.md](API_SPEC.md) agree. README, [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md) and other docs are updated if behaviour or setup changed
- [ ] UI work follows [UI_DESIGN.md](UI_DESIGN.md): loading, empty and error states, keyboard use, contrast, and screenshots at 360 px and 1280 px
- [ ] [TASK_TRACKER.md](TASK_TRACKER.md) is updated
- [ ] No secrets, no debug leftovers, no `TODO` without a linked issue
- [ ] The PR is squash-merged and its issue is closed
