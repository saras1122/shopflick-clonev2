# ShopFlick v2: Developer Guide

How to run, configure, test and operate ShopFlick v2.

> **Status: target guide.** The application code is not written yet. This guide describes how the system will run once Phase 1 is done. Task T1.12 runs every command here on a clean clone and corrects anything that differs. Until then, treat the commands as the specification for the scaffolding.

## 1. The system at a glance

| Part | Tech | Port | Folder |
|---|---|---|---|
| Frontend | Next.js 16 (React 19, TypeScript), Node 26 | 3000 | `frontend/` |
| Backend | Spring Boot 4.2, Java 21 | 8080 | `backend/` |
| Database | H2 (file) via Flyway | — (embedded) | `./backend/data` (dev) · volume `shopflick-data` (Docker) |
| Images | Files via `ImageStorage` | — | `./backend/data/images` (dev) · volume (Docker) |

The browser only talks to `:3000`. Next.js forwards `/api/*` to the backend ([ARCHITECTURE.md §1](ARCHITECTURE.md#1-context)).

## 2. Prerequisites

| Tool | Version | Needed for | Check |
|---|---|---|---|
| Docker Desktop (Compose v2) | recent | Quick start, E2E | `docker compose version` |
| JDK | 21 (Temurin recommended) | Backend dev | `java -version` |
| Node.js | 26 LTS (npm 11) | Frontend dev | `node -v` |
| Git | 2.4x | Everything | `git --version` |
| GitHub CLI (optional) | 2.x | Issues and PRs from the terminal | `gh auth status` |

Maven is **not** needed: use the wrapper `./mvnw` (`mvnw.cmd` on Windows).

## 3. Quick start (Docker)

```bash
git clone https://github.com/saras1122/shopflick-clonev2.git
cd shopflick-clonev2
cp .env.example .env            # works as is on localhost; set your own secret and admin before sharing
docker compose up --build       # first build takes a few minutes
```

Open **http://localhost:3000**. Sign in with the admin email and password from `.env`, or sign up as a shopper.

| Command | What it does |
|---|---|
| `docker compose up -d` | Start in the background |
| `docker compose logs -f backend` | Follow the backend logs |
| `docker compose logs backend \| grep MAIL` | See "emails" (order confirmations, reset links) |
| `docker compose down` | Stop; data is kept in the `shopflick-data` volume |
| `docker compose down -v` | Stop **and delete all data** |

Generate a JWT secret: `openssl rand -base64 48` (in PowerShell: `[Convert]::ToBase64String((1..48 | % {Get-Random -Max 256}))`).

## 4. Configuration

All configuration comes from environment variables. `.env.example` lists them with placeholder values. Never commit `.env`.

| Variable | Default | Profile notes | Purpose |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` (local), `prod` (Docker) | | Profile selection |
| `SHOPFLICK_JWT_SECRET` | dev-only built-in value | **required** in `prod` (≥ 32 bytes) | Signs session tokens |
| `SHOPFLICK_COOKIE_SECURE` | `false` dev, `true` prod | set `false` for plain `http://localhost` Docker | `Secure` flag on cookies |
| `SHOPFLICK_ADMIN_EMAIL` | — | | First admin, created at start-up if missing (F1-AC13) |
| `SHOPFLICK_ADMIN_PASSWORD` | — | 8–72 characters | First admin's password |
| `SHOPFLICK_DB_URL` | `jdbc:h2:file:./data/shopflick;LOCK_TIMEOUT=10000` | Docker: `jdbc:h2:file:/data/db/shopflick;LOCK_TIMEOUT=10000` | Database. Keep `LOCK_TIMEOUT`: a second checkout by the same shopper waits for the first (F5-AC14) |
| `SHOPFLICK_DB_USER` / `SHOPFLICK_DB_PASSWORD` | `sa` / empty | set a password in prod | Database credentials |
| `SHOPFLICK_IMAGE_DIR` | `./data/images` | Docker: `/data/images` | Image storage folder. Images that no product or order uses are deleted after 24 h by a daily job (`shopflick.images.cleanup-cron`, 03:30 India time; `shopflick.scheduling.enabled: false` turns jobs off) |
| `shopflick.demo.orders` | `0` | — | Dev profile only: adds that many seeded demo orders at start-up to try the analytics pages, e.g. `./mvnw spring-boot:run -Dspring-boot.run.arguments=--shopflick.demo.orders=10000` |
| `SHOPFLICK_SEED_DEMO` | `true` in dev, `false` otherwise | | Load the demo catalogue (F2-AC17) on an empty database. Data: `backend/src/main/resources/seed/`, rebuilt with `node tools/pick-seed.mjs <v1>/frontend/src/assest/products` |
| `SHOPFLICK_ORDER_FLAT_FEE` | `100` | | Flat fee added to every order (Q5) |
| `SHOPFLICK_ORDER_FEE_LABEL` | `Tax` | | Label shown for the fee (Q5) |
| `SHOPFLICK_ORDER_DELIVERY_DAYS` | `5` | | Delivery estimate offset (F5-AC2) |
| `SHOPFLICK_BUSINESS_ZONE` | `Asia/Kolkata` | | Zone for business dates and analytics |
| `SHOPFLICK_APP_BASE_URL` | `http://localhost:3000` | | Base for links in emails |
| `SHOPFLICK_MAIL_LOG_BODY` | `true` | | Log email bodies (and reset links) to the `MAIL` logger (Q3); with `false` only recipient (masked) and subject are logged. Reset tokens older than 7 days are deleted daily at 03:45 India time (`shopflick.password-reset.purge-cron`) |
| `SHOPFLICK_STORE_CONTACT` | v1 text | | Contact block on the checkout page (Q8) |
| `BACKEND_URL` | `http://localhost:8080` | Docker: `http://backend:8080` | **Frontend server only**: rewrite target for `/api/*` |

Profiles:

| Profile | Database | Extras |
|---|---|---|
| `dev` | H2 file `./data` | Swagger UI `/swagger-ui.html`, H2 console `/h2-console`, demo seed, readable logs, `Secure` off |
| `test` | H2 in-memory | `MutableClock`; mail is checked with a spy on `MailGateway` |
| `e2e` | Added to `prod` by `docker-compose.e2e.yml` (CI removes the volume afterwards) | `CapturingMailGateway` with `GET /api/test/mail?to=` (this profile only; never deploy with it) |
| `prod` | H2 file `/data/db` | JSON logs, no Swagger or H2 console, secret required |

## 5. Local development (without Docker)

### Backend

```bash
cd backend
./mvnw spring-boot:run                           # dev profile by default; http://localhost:8080
# Windows PowerShell: .\mvnw.cmd spring-boot:run
```

- Swagger UI: http://localhost:8080/swagger-ui.html
- H2 console: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:file:./data/shopflick`, user `sa`)
- Health: http://localhost:8080/actuator/health
- Reset local data: stop the app and delete `backend/data/`

### Frontend

```bash
cd frontend
npm ci
npm run dev                                      # http://localhost:3000, proxies /api to BACKEND_URL
```

| Script | Does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` then `tsc --noEmit` |
| `npm test` | Vitest (once); `npm run test:watch` to watch |
| `npm run check` | lint + typecheck + test (what CI runs, apart from build) |
| `npm run e2e` | Playwright against `http://localhost:3000` (needs the stack running) |

## 6. Accounts for trying things

| Who | How |
|---|---|
| Admin | `SHOPFLICK_ADMIN_EMAIL` / `SHOPFLICK_ADMIN_PASSWORD`, created at start-up |
| Shopper | Sign up at `/sign-up` |
| Another admin | Admin panel → All users → Action → make ADMIN |

Flows to try (they are also the release checklist in [TEST_CASES.md §10](TEST_CASES.md#10-release-acceptance-checklist)): browse and filter → add to cart → checkout → order confirmation → history → cancel; admin → create a product with images → move an order to Delivered → analytics.

## 7. Tests

| What | Command | Report |
|---|---|---|
| Backend unit + integration + ArchUnit + coverage gate | `cd backend && ./mvnw verify` | `backend/target/site/jacoco/index.html` |
| One backend test class | `./mvnw -Dtest=CartServiceTest test` / `-Dit.test=CartControllerIT verify` | |
| Frontend unit + component | `cd frontend && npm test` (`npm run test:coverage` for coverage) | `frontend/coverage/index.html` |
| E2E | `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d --build` then `cd frontend && npm run e2e` | `frontend/playwright-report/index.html` |
| E2E headed / debugging | `npx playwright test --ui` | |

The admin specs sign in as the first admin from the stack's `.env`. They default to the `.env.example` placeholders, which is what CI uses; if your local `.env` has other values, set `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` before `npm run e2e`.

Where the tests live: backend tests mirror `src/main` under `src/test/java/com/shopflick/<feature>/`. Unit tests are `*Test`, integration tests `*IT`. Frontend tests sit next to the component (`Thing.test.tsx`). E2E specs are in `frontend/e2e/`. Cases are catalogued in [TEST_CASES.md](TEST_CASES.md), and the strategy is in [TEST_STRATEGY.md](TEST_STRATEGY.md).

## 8. Operations

### Logs and "emails"

- `docker compose logs backend` holds structured logs. Every line has `requestId`, which the API also returns in the `X-Request-Id` header and in error bodies, so a user-reported error can be found.
- Emails (order confirmations, password-reset links) go to the `MAIL` logger: `docker compose logs backend | grep MAIL`.

### Backup and restore

```bash
# backup (database + images)
docker compose stop backend
docker run --rm -v shopflick-clonev2_shopflick-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/shopflick-data-$(date +%F).tgz -C / data
docker compose start backend

# restore
docker compose stop backend
docker run --rm -v shopflick-clonev2_shopflick-data:/data -v "$PWD":/backup alpine \
  sh -c "rm -rf /data/* && tar xzf /backup/shopflick-data-YYYY-MM-DD.tgz -C /"
docker compose start backend
```

The volume name is prefixed with the Compose project name. Check it with `docker volume ls`.

CI runs this drill on every change (the `docker` job: sign up, back up, wipe, restore, sign in).

### Releases and checks outside CI

- A `v*` tag (for example `v2.0.0-rc.1`) runs `release.yml`, which pushes `ghcr.io/saras1122/shopflick-clonev2-backend:<version>` and `-frontend:<version>`; final versions also get `latest`.
- CodeQL scans Java and TypeScript on every PR. Dependabot version updates are off (owner decision, 2026-12-10); dependencies are updated by hand.
- `node tools/check-parity.mjs --write` refreshes the parity matrix's "Verified by" column after a test case is added; CI fails while it is stale.
- Performance targets that CI does not time: `k6 run tools/perf/shop.js` against the running stack, and Lighthouse on `/` ([RELEASE_READINESS](RELEASE_READINESS.md)).

### Upgrading

New versions apply Flyway migrations automatically at start-up. Take a backup first. If a migration fails, the backend refuses to start, and the database is left as it was (each migration runs in a transaction).

## 9. Working on the code

1. Pick or open an issue. Write the plan in it ([SOFTWARE_FACTORY.md](SOFTWARE_FACTORY.md)).
2. Read [AGENTS.md](../AGENTS.md) for where code goes and the hard rules.
3. Branch `feat/<issue>-<slug>`, commit in Conventional Commit style, run `./mvnw verify` and `npm run check`.
4. Open a PR with `Closes #<issue>`, and complete the checklist.

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Backend exits with "SHOPFLICK_JWT_SECRET must be at least 32 bytes" | Missing or short secret in `prod` | Set it in `.env` |
| Signed in, but the next request is signed out (Docker on http) | `Secure` cookie over plain http | `SHOPFLICK_COOKIE_SECURE=false` for local Docker |
| `Database may be already in use` | Two processes opened the same H2 file (e.g. the app and an IDE) | Stop one; use the H2 console from the running app |
| `403 FORBIDDEN` on every POST in a custom client | Missing CSRF header | `GET /api/auth/csrf`, then send `X-XSRF-TOKEN` = the `XSRF-TOKEN` cookie |
| Next build fails with "useSearchParams() should be wrapped in a suspense boundary" | Next 16 Cache Components rule | Wrap the component in `<Suspense>` ([STACK_MIGRATION §6](STACK_MIGRATION.md#6-known-stack-pitfalls)) |
| `./mvnw: Permission denied` (Linux/macOS/CI) | Executable bit lost on Windows | `git update-index --chmod=+x backend/mvnw` |
| CRLF errors in shell scripts | Windows line endings | `.gitattributes` forces LF; re-checkout the file |
| Images missing after `docker compose down -v` | The volume was deleted | Restore from backup; the demo seed runs again with `SHOPFLICK_SEED_DEMO=true` |
