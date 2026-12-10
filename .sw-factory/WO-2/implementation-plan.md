<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-2

**Work Order:** WO-2 — feat: phase 1 - foundation

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #2 and PR #12. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #2 as written

**PRD reference:** F0 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-97…P-101 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 1](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-1-foundation-issue-2-f0)  
**Blocked by:** Approval of the plan (#1), Q15, Q17

#### Goal
Both apps build, run in Docker and are guarded by CI; errors, security and architecture rules exist before any feature.

#### Acceptance criteria
- [ ] **F0-AC1** `backend/` (Spring Boot 4.2, Java 21, Maven wrapper) and `frontend/` (Next.js 16, TypeScript strict) build from a clean clone
- [ ] **F0-AC2** CI runs the backend, frontend and docker jobs on every PR. `main` requires them to pass
- [ ] **F0-AC3** `GET /actuator/health` returns `{"status":"UP"}`, including the database check
- [ ] **F0-AC4** Every error response is `application/problem+json` with `type`, `title`, `status`, `detail`, `code`, `requestId`. Validation errors add `errors[]` (field, message). Unknown routes under `/api` return 404 problem JSON
- [ ] **F0-AC5** `cp .env.example .env && docker compose up --build` starts the stack. The shop is at `http://localhost:3000`, and data survives `docker compose down` / `up` (named volume)
- [ ] **F0-AC6** In the `dev` profile, OpenAPI is served at `/v3/api-docs` and Swagger UI at `/swagger-ui.html`. Both are disabled in `prod`
- [ ] **F0-AC7** Security is deny-by-default: an endpoint not listed as public returns 401 to guests
- [ ] **F0-AC8** ArchUnit tests enforce the layering rules of [Principles §2.2](GOVERNING_PRINCIPLES.md#2-architecture-boundaries)
- [ ] **F0-AC9** Every request gets an `X-Request-Id`, taken from the incoming header or generated, echoed in the response and included in every log line

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T1.01 | BE | Spring Boot 4.2 project, profiles, `AppProperties` |
| T1.02 | BE | Problem-details error handling, `PageResponse` |
| T1.03 | BE | Request id filter, logging config |
| T1.04 | BE | Security skeleton, CSRF, headers |
| T1.05 | BE | Actuator, springdoc (dev), `Clock` |
| T1.06 | DB | H2 + Flyway per profile |
| T1.07 | QA | Integration test base, ArchUnit, JaCoCo gate |
| T1.08 | FE | Next.js 16 app, Tailwind tokens, test tooling, rewrites |
| T1.09 | FE | `api.ts`, providers, layout shell, 404, `QueryState` |
| T1.10 | INF | Dockerfiles, Compose, `.env.example` |
| T1.11 | INF | CI workflow + required checks |
| T1.12 | DOC | Verify DEVELOPER_GUIDE on a clean clone |

**Risks:** Boot 4 starter names and Jackson 3 packages ([STACK_MIGRATION §6](STACK_MIGRATION.md#6-known-stack-pitfalls)). H2 file locking on Windows (document it). Next 16 Suspense rules (catch them with a build in CI from day one).

**Exit:** F0-AC1…9 pass. `docker compose up` shows the placeholder home page; the backend container is healthy (`/actuator/health` UP); and `curl -i localhost:3000/api/auth/csrf` returns 204 through the `/api` rewrite. CI is required on `main`.

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #2

### Comment by saras1122 on 2026-12-09

##### Sharpened plan (station 3), recorded after the build

**Process deviation:** [SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/docs/1-rebuild-plan/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue) asks for this plan *before* the branch is created. It was skipped for Phase 1, and the code was built straight from the IMPLEMENTATION_PLAN draft. This comment records the plan as built, so PR #12 can be reviewed against it. From Phase 2 on, the plan is posted and approved first.

###### API
| Method + path | Request → response | Who |
|---|---|---|
| `GET /api/auth/csrf` (A1) | — → `204`, sets the readable `XSRF-TOKEN` cookie (Path=/, SameSite=Lax, Secure from `SHOPFLICK_COOKIE_SECURE`) | public |
| `GET /actuator/health`, `/actuator/info` | → `{"status":"UP"}`, no details for guests; the database takes part | public |
| `/v3/api-docs`, `/swagger-ui.html` | dev profile only; 404 elsewhere | public (dev) |
| `/error` | container errors rendered as problem JSON | internal |
| everything else | `401 UNAUTHENTICATED` for guests; `/api/admin/**` needs ADMIN (`403 FORBIDDEN`); unsafe methods need `X-XSRF-TOKEN` (`403`) | — |

Error contract: RFC 9457 with `type`, `title`, `status`, `detail`, `instance`, `code` and `requestId`, plus `errors[]` for `VALIDATION_FAILED`. Codes follow ARCHITECTURE §3.6, with generic codes added for framework errors (`METHOD_NOT_ALLOWED`, `NOT_ACCEPTABLE`, `BAD_REQUEST`, `CONFLICT`).

###### Data
No migration. Flyway is configured with an empty `db/migration`, `ddl-auto=validate`, and per-profile H2: dev `./data`, test in-memory, prod `/data/db`. `V1__users.sql` arrives in Phase 2.

###### UI
A placeholder home page, the layout shell (black header with the brand wordmark, footer, skip link), `not-found`, and `QueryState` (loading skeleton / error with Retry / empty) for later data views. Includes the UI_DESIGN §1 tokens and the 2 px brand focus ring.

###### Tests
TC-F0-01…09 automated (backend integration + unit, ArchUnit with bad fixtures). TC-F0-10 runs in the CI `docker` job: compose up, curl smoke, Playwright + axe, volume survives down/up. TC-F0-11 is a manual check of branch protection.

###### Risks (the six questions)
| Question | Phase 1 answer |
|---|---|
| Two at once | No writes yet. The unique-key race mapping (`DataIntegrityViolationException` → code by constraint name) is in place for Phase 2+ |
| Whose data | Deny-by-default; `/api/admin/**` needs ADMIN; ownership checks arrive with the features |
| Bad input | Malformed JSON, type mismatches and constraint violations → `400 VALIDATION_FAILED` with no internals. An unsafe `X-Request-Id` is replaced |
| Limits | Multipart limit → `413 FILE_TOO_LARGE` mapping |
| Stale views | Not applicable yet. The query client exists, with keys in `queryKeys` |
| Failure | Problem JSON everywhere. The frontend `ApiError` covers network failures (`NETWORK_ERROR`); the query client does not retry 4xx; `QueryState` shows Retry |

Stack risks: Boot 4 module names and Jackson 3, Security 7 CSRF cookie attributes, Next 16 Cache Components. All are covered by CI builds.

###### Deviations from the IMPLEMENTATION_PLAN draft
- The oauth2 resource-server starter moves to T2.03, where it is first used.
- Generic error codes were added (see above).

###### Out of scope
Accounts, sessions and every feature endpoint (Phase 2+); the e2e job as a separate required check (from Phase 3).
