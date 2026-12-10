# AGENTS.md

The rulebook for AI coding agents (Claude Code, Codex, Cursor, Copilot and others) working in this repository. People follow it too. `CLAUDE.md` imports this file, so there is only one set of rules.

> **Current state:** the plan was approved on 2026-12-09. Build phase by phase. Work on a phase issue only after it has lost its `status:awaiting-approval` label.

## Read before changing anything

1. [docs/GOVERNING_PRINCIPLES.md](docs/GOVERNING_PRINCIPLES.md): the boundaries. They are not optional.
2. [docs/SOFTWARE_FACTORY.md](docs/SOFTWARE_FACTORY.md): issue → plan → approval → branch → PR → CI → review → merge.
3. The [`software-factory` skill](.claude/skills/software-factory/SKILL.md) (Software Factory execution method): how to execute a Work Order with `.sw-factory/WO-<n>/` ([SOFTWARE_FACTORY §execution method](docs/SOFTWARE_FACTORY.md#software-factory-execution-method)).
4. The issue, the [PRD](docs/PRD.md) section it references, and its rows in the [parity matrix](docs/FEATURE_PARITY_MATRIX.md).
5. The phase in [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) and the test cases in [docs/TEST_CASES.md](docs/TEST_CASES.md).
6. Backend or data changes: [ARCHITECTURE.md](docs/ARCHITECTURE.md), [API_SPEC.md](docs/API_SPEC.md), [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md), the [ADRs](docs/adr/).
7. UI changes: [UI_DESIGN.md](docs/UI_DESIGN.md).
8. Frontend: Next.js 16 differs from older training data. Read the guide you need in `frontend/node_modules/next/dist/docs/` before using an API you are unsure of ([STACK_MIGRATION §6](docs/STACK_MIGRATION.md#6-known-stack-pitfalls)).
9. To see how v1 behaves: [docs/existing-system/](docs/existing-system/). The v1 source is at `https://github.com/saras1122/ShopFlick`.

## Stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 4.2 (Spring Framework 7, Security 7, Hibernate 7, Jackson 3), Flyway, H2 |
| Frontend | Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, TanStack Query 5, React Hook Form + Zod |
| Tests | JUnit 6 + Mockito + MockMvcTester + ArchUnit + JaCoCo; Vitest + RTL + MSW; Playwright + axe |
| Delivery | GitHub Actions CI, Docker Compose |

## Commands (available from Phase 1)

| Task | Command |
|---|---|
| Backend tests + coverage gate | `cd backend && ./mvnw verify` |
| Run backend (dev profile) | `cd backend && ./mvnw spring-boot:run` |
| Frontend checks | `cd frontend && npm run check` (lint, typecheck, tests) |
| Frontend build | `cd frontend && npm run build` |
| Frontend dev server | `cd frontend && npm run dev` (proxies `/api` to `http://localhost:8080`) |
| Whole stack | `cp .env.example .env && docker compose up --build` |
| E2E | stack up, then `cd frontend && npm run e2e` |

A change is finished only when `./mvnw verify`, `npm run check` and `npm run build` all pass. CI runs the same checks.

## Where things go

- **Backend feature:** package `com.shopflick.<feature>` (`auth`, `catalog`, `media`, `cart`, `order`, `admin`, `analytics`, `mail`) with a controller, a service, repositories and DTO records. Admin endpoints live in `com.shopflick.admin` and call feature services. Shared types are in `com.shopflick.common`.
- **Pure rules** (prices, status transitions, buckets) go in plain Java classes without Spring, so they are easy to unit-test.
- **Schema change:** a new `backend/src/main/resources/db/migration/V<n>__<what>.sql`. Never edit a merged migration.
- **Errors:** throw `ApiException` with an `ErrorCode`. `GlobalExceptionHandler` turns it into `application/problem+json`.
- **Frontend API calls** go through `frontend/src/lib/api.ts`. Hooks go in `frontend/src/lib/queries.ts`, with keys from `queryKeys`.
- **Components** go in `frontend/src/components/<area>/`. Tests sit next to them (`Thing.test.tsx`).
- **Static marketing copy** lives in `frontend/src/content/marketing.ts`.

## Hard rules

- Every endpoint gets MockMvc tests for success, validation failure and authorization failure (401 / 403 / 404 for someone else's data).
- Never weaken a test, a coverage gate or the security config to make CI pass.
- Never commit secrets. Only `.env.example` with placeholders is committed. Never copy values from v1's committed `.env` files or its commented mail code.
- The backend owns business rules. The frontend never sends prices, totals or stock to be trusted.
- Never return entities from controllers, and never bind request bodies to entities. Use DTO records.
- Money is `BigDecimal` on the server and is formatted only with `formatINR` on the client.
- Keep every v1 URL working ([UI_DESIGN §2](docs/UI_DESIGN.md#2-route-map)).
- Write the plan in the issue before creating the branch. If the code must differ from the plan, update the plan first.
- Execute every Work Order (issue) with the `software-factory` skill: create `.sw-factory/WO-<issue>/` with its script, write `implementation-plan.md` before any code, end every checklist item `[x]` or `[SKIP]` with a reason, and commit the folder with the change. Where the skill says "MCP", use the repo equivalents in [SOFTWARE_FACTORY.md](docs/SOFTWARE_FACTORY.md#software-factory-execution-method).
- Never review your own work. A separate reviewer (a review subagent, or a person who did not write the change) writes `review-log.md`. Merge only when CI is green and the latest verdict is `APPROVED`.
- Records for past work must be clearly labelled retrospective records built from real history (see [.sw-factory/README.md](.sw-factory/README.md)). Never invent a review round, and never tick a step without evidence.
- Stay inside the issue's scope. Open a new issue for anything else you notice.
- Don't add a dependency without explaining why in the PR.
- Update [docs/TASK_TRACKER.md](docs/TASK_TRACKER.md) and the **Impl** column of [docs/TEST_CASES.md](docs/TEST_CASES.md) in the PR.
- Never merge a PR yourself unless a person has told you to.

## Commits and pull requests

- Branch: `<type>/<issue>-<slug>`, for example `feat/5-cart`.
- Commits follow Conventional Commits: `feat(cart): ...`, `fix(auth): ...`, `docs: ...`.
- The PR uses `.github/pull_request_template.md`, says `Closes #<issue>`, and completes the checklist honestly.
- PRs are squash-merged after CI passes and the owner approves.
