# ShopFlick v2 (shopflick-clonev2)

ShopFlick is a single-store web shop for consumer electronics and shoes, priced in INR. This repository rebuilds the original [ShopFlick](https://github.com/saras1122/ShopFlick) (MongoDB, Express, React, Node) on a new stack, **keeping every feature**. It also fixes v1's security and correctness defects and completes the features v1 left as placeholders.

| | v1 (ShopFlick) | v2 (this repo) |
|---|---|---|
| Frontend | React 18, Create React App, Redux | **Next.js 16**, React 19, TypeScript, Tailwind 4, TanStack Query |
| Backend | Node.js, Express 4 | **Java 21, Spring Boot 4.2** |
| Database | MongoDB (Mongoose) | **H2** with Flyway migrations |
| Images | Cloudinary (unsigned browser upload) | Backend upload, stored on a Docker volume |
| Delivery | Vercel / Netlify (inferred) | **Docker Compose**, GitHub Actions CI |
| Process | — | Software factory: issue → plan → PR → CI → merge |

## Status

**`v2.0.0` is released (2026-12-10): phases 1–9 are built and accepted** ([release readiness](docs/RELEASE_READINESS.md)). What changed for users is in [docs/CHANGES_FROM_V1.md](docs/CHANGES_FROM_V1.md); progress is tracked in [docs/TASK_TRACKER.md](docs/TASK_TRACKER.md).

## What it does

- **Guests:** browse the home page (banner, categories, shoes showcases), filter by category, sort by price, search, view products.
- **Shoppers:** sign up and sign in, keep a cart that respects stock, check out with shipping details (no online payment), track orders (On Shipping / Delivered / Cancelled), cancel a pending order, reset a forgotten password.
- **Admins:** manage users and roles, products and images, order status, and see sales, city, category and revenue analytics.

## Quick start

```bash
cp .env.example .env        # works as is on localhost; set your own secret before sharing
docker compose up --build   # then open http://localhost:3000
```

Without Docker: `cd backend && ./mvnw spring-boot:run` and, in another terminal, `cd frontend && npm ci && npm run dev`.

Details, local development without Docker, and tests: [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md).

## Documentation

| Read this | For |
|---|---|
| [docs/PRD.md](docs/PRD.md) | What v2 does: features F0–F12 with 139 acceptance criteria |
| [docs/FEATURE_PARITY_MATRIX.md](docs/FEATURE_PARITY_MATRIX.md) | Every v1 behaviour and what v2 does with it (keep / fix / complete / replace / drop / new) |
| [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) | **Decisions that need the owner's answer**, each with a default |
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

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Every change starts as an issue and lands through a pull request with green CI.
