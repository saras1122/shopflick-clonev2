# ShopFlick v2 (shopflick-clonev2)

[![CI](https://github.com/saras1122/shopflick-clonev2/actions/workflows/ci.yml/badge.svg)](https://github.com/saras1122/shopflick-clonev2/actions/workflows/ci.yml) [![CodeQL](https://github.com/saras1122/shopflick-clonev2/actions/workflows/codeql.yml/badge.svg)](https://github.com/saras1122/shopflick-clonev2/actions/workflows/codeql.yml)

ShopFlick is a single-store web shop for consumer electronics and shoes, priced in INR. This repository rebuilds the original [ShopFlick](https://github.com/saras1122/ShopFlick) (MongoDB, Express, React, Node) on a new stack, **keeping every feature**. It also fixes v1's security and correctness defects and completes the features v1 left as placeholders.

| | v1 (ShopFlick) | v2 (this repo) |
|---|---|---|
| Frontend | React 18, Create React App, Redux | **Next.js 16**, React 19, TypeScript, Tailwind 4, TanStack Query |
| Backend | Node.js, Express 4 | **Java 21, Spring Boot 4.2** |
| Database | MongoDB (Mongoose) | **H2** with Flyway migrations |
| Images | Cloudinary (unsigned browser upload) | Backend upload, stored on a Docker volume |
| Delivery | Vercel / Netlify (inferred) | **Docker Compose**, GitHub Actions CI |
| Process | — | Automated software factory ([`/factory` loop](#software-factory)): issue → spec → build → 4 parallel reviews + CI → approve → merge |

## Status

**`v2.0.0` is released (2026-12-10): phases 1–9 are built and accepted** ([release readiness](docs/RELEASE_READINESS.md)). What changed for users is in [docs/CHANGES_FROM_V1.md](docs/CHANGES_FROM_V1.md); progress is tracked in [docs/TASK_TRACKER.md](docs/TASK_TRACKER.md).

Since the release (#36–#48):
- the home page was matched to the live v1 site;
- checkout, cart, orders, shop, the product page and the admin panel were restyled with motion that respects reduced-motion settings;
- admins can sort orders by date.

From #57 on, every job runs through the automated [`/factory` loop](#software-factory).

## What it does

- **Guests:** browse the home page (banner, categories, shoes showcases), filter by category, sort by price, search, view products.
- **Shoppers:** sign up and sign in, keep a cart that respects stock, check out with shipping details (no online payment), track orders (On Shipping / Delivered / Cancelled), cancel a pending order, reset a forgotten password.
- **Admins:** manage users and roles, products and images, order status, and see sales, city, category and revenue analytics.

## How it fits together

```mermaid
flowchart LR
  U((Shopper / Admin)) --> FE["Next.js 16 :3000<br/>pages + /api proxy"]
  FE -- "/api/* (same origin)" --> BE["Spring Boot 4.2<br/>internal only"]
  BE --> DB[("H2 + Flyway<br/>Docker volume")]
```

The browser only talks to the frontend origin, so the session cookie is `HttpOnly; SameSite=Lax` and no CORS is needed. Spring is never exposed. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Engineering highlights

- **Race-safe checkout:** one transaction takes stock with a conditional `UPDATE … WHERE stock >= :q` in product-id order, all or nothing. Two buyers can't both get the last unit, overlapping carts can't deadlock, and a double click can't place two orders. Concurrency tests prove it ([ADR-0006](docs/adr/0006-transactional-checkout.md)).
- **v1 defects fixed:** v1 let the browser set stock and had unauthenticated admin endpoints. v2 adds server-side rules, role checks on every call, CSRF and DTO-only APIs ([FEATURE_PARITY_MATRIX.md](docs/FEATURE_PARITY_MATRIX.md)).
- **Architecture enforced by tests:** ArchUnit rules (controllers → services → repositories, no entities over HTTP, injected `Clock`), plus JaCoCo gates: ≥ 80 % lines, ≥ 90 % in services.
- **Nothing from v1 silently dropped:** CI's parity sweep (`tools/check-parity.mjs`) fails if a kept or fixed v1 behaviour has no implemented test.
- **Real-browser checks:** Playwright e2e at 1280 px and 360 px with axe accessibility scans, against the Docker stack. CI also drills backup and restore.

## Quick start

```bash
cp .env.example .env        # works as is on localhost; set your own secret before sharing
docker compose up --build   # then open http://localhost:3000
```

Without Docker: `cd backend && ./mvnw spring-boot:run` and, in another terminal, `cd frontend && npm ci && npm run dev`.

**Admin sign-in:** the first admin is created at start-up from `SHOPFLICK_ADMIN_EMAIL` and `SHOPFLICK_ADMIN_PASSWORD`. Docker Compose reads them from `.env`. When you run the backend with `./mvnw`, export them in that shell first (for example `set -a && . ./.env && set +a`). Set your own values before the first start, then log in with them to open `/admin-panel`.

Details, local development without Docker, and tests: [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md).

## Software factory

Every change goes through the same line. Since #57 it is an automated loop: the [`/factory`](.claude/skills/factory/SKILL.md) skill makes the Claude Code session the orchestrator, which drives subagents through spec → build → parallel reviews → approval → merge. Its live board is [factory/dashboard.html](factory/README.md).

| Piece | Where |
|---|---|
| The process: stations, gates, risk questions, record mapping | [docs/SOFTWARE_FACTORY.md](docs/SOFTWARE_FACTORY.md) |
| The rules every PR is checked against | [docs/GOVERNING_PRINCIPLES.md](docs/GOVERNING_PRINCIPLES.md) |
| The agent operating manual | [AGENTS.md](AGENTS.md) |
| The orchestrator (skill) and its agents | [.claude/skills/factory/](.claude/skills/factory/SKILL.md), [.claude/agents/](.claude/agents/) |
| Board, dashboard, backlog and per-job records (spec, build, review rounds, decision) | [factory/](factory/README.md) |
| Archive: records from before the loop (WO-1 … WO-57) | [.sw-factory/](.sw-factory/README.md) |
| Requirements → Blueprints → Work Orders | [PRD](docs/PRD.md) → [architecture docs and ADRs](docs/ARCHITECTURE.md) → GitHub issues |
| Intake and review templates | [.github/ISSUE_TEMPLATE/](.github/ISSUE_TEMPLATE/), [PR template](.github/pull_request_template.md) |
| Automated gates | [CI](.github/workflows/ci.yml) (backend, frontend, docker, e2e), [CodeQL](.github/workflows/codeql.yml), [parity sweep](tools/check-parity.mjs) |

## Documentation

| Read this | For |
|---|---|
| [docs/PRD.md](docs/PRD.md) | What v2 does: features F0–F12 with 139 acceptance criteria |
| [docs/FEATURE_PARITY_MATRIX.md](docs/FEATURE_PARITY_MATRIX.md) | Every v1 behaviour and what v2 does with it (keep / fix / complete / replace / drop / new) |
| [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) | The 17 product questions v1 left open, and the decision for each (all decided on 2026-12-09) |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Phases 0–9, tasks, dependencies, tests, exit criteria, risks |
| [docs/TASK_TRACKER.md](docs/TASK_TRACKER.md) | Live status of all 85 tasks |
| [docs/GOVERNING_PRINCIPLES.md](docs/GOVERNING_PRINCIPLES.md) | The boundaries every change must respect |
| [docs/SOFTWARE_FACTORY.md](docs/SOFTWARE_FACTORY.md) | How work moves from issue to `main` |
| [docs/STACK_MIGRATION.md](docs/STACK_MIGRATION.md) | Stack analysis and the v1 → v2 component mapping |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/adr/](docs/adr/) | How v2 is built, and why |
| [docs/API_SPEC.md](docs/API_SPEC.md) | REST contract, including the map of v1's 23 endpoints |
| [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Schema, Flyway migrations, constraints, queries |
| [docs/UI_DESIGN.md](docs/UI_DESIGN.md) | Design tokens, route map (all v1 URLs kept), page patterns, accessibility |
| [docs/TEST_STRATEGY.md](docs/TEST_STRATEGY.md) and [docs/TEST_CASES.md](docs/TEST_CASES.md) | How v2 is tested, and 237 test cases traced to acceptance criteria |
| [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md) | Run, configure, test and operate |
| [docs/existing-system/](docs/existing-system/) | How v1 works today, defects included |
| [AGENTS.md](AGENTS.md) | Rules for AI coding agents (and people) |
| [factory/](factory/README.md) | The factory loop: board, dashboard, backlog, job records |
| [.sw-factory/](.sw-factory/README.md) | Archive of Work Order records from before the loop |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Every change starts as an issue and runs through `/factory`: a spec, a build on `factory/<job-id>`, four independent reviews, an approver decision, and a squash-merged pull request with green CI.
