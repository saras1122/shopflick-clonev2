<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-1

**Work Order:** WO-1 — docs: phase 0 - analyse v1 and plan the v2 rebuild

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #1 and PR #12. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #1 as written

**PRD reference:** none (Phase 0: analysis and planning)
**Blocked by:** nothing. This issue blocks #2–#10.

#### Goal
Understand ShopFlick v1 (MERN) completely and plan its rebuild on Java 21 / Spring Boot 4.2 / H2 / Next.js 16 / Docker, **keeping every feature**, before any implementation code is written.

#### Acceptance criteria
- [x] The existing-system docs are re-verified against the v1 source, with gaps and uncertainties recorded (`docs/existing-system/README.md`)
- [x] Every v1 behaviour has a v2 decision: keep / fix / complete / replace / drop / new (`docs/FEATURE_PARITY_MATRIX.md`, 103 rows)
- [x] The new stack is analysed and each v1 component is mapped to its v2 implementation (`docs/STACK_MIGRATION.md`)
- [x] PRD with testable acceptance criteria (`docs/PRD.md`, 139 ACs), governing principles, software factory
- [x] Architecture, API spec (with the v1 → v2 map of all 23 endpoints), database design with Flyway DDL, UI design and route map, 8 ADRs
- [x] `docs/IMPLEMENTATION_PLAN.md`: phases, FE/BE/DB tasks, dependencies, testing requirements, acceptance criteria per phase
- [x] `docs/TASK_TRACKER.md`: pending / in-progress / done for all 85 tasks
- [x] Test strategy and a test case catalogue traced to every AC (`docs/TEST_STRATEGY.md`, `docs/TEST_CASES.md`, 237 cases)
- [x] Developer guide (how v2 runs, its configuration, tests and operations)
- [x] Uncertainties documented, each with a default (`docs/OPEN_QUESTIONS.md`, Q1–Q17)
- [x] One issue per phase (#2–#10)
- [ ] **The owner approves the plan and answers the open questions** (or accepts the defaults)

#### Decisions needed from the owner
Please reply on this issue with "Plan approved", plus any answers that differ from the defaults:

| Q | Question | Default |
|---|---|---|
| Q1 | Checkout when some lines are short of stock | All-or-nothing (v1 ordered partially) |
| Q2 | Order status model, transitions, cancellation | Status per order, forward-only, shopper cancels while Pending |
| Q3 | Email | Logged, not sent |
| Q4 | Password policy | 8–72 characters |
| Q5 | v1's flat ₹100 "Tax" | Keep, configurable, label "Tax" |
| Q6 | Product images | Stored by the backend on a Docker volume (v1: Cloudinary) |
| Q7 | Demo catalogue from v1's bundled product photos | Yes, curated subset, dev only |
| Q8 | v1's placeholder marketing copy (DINOS, lorem ipsum, fake address) | Keep as-is |
| Q9 | Font "Hansen" | Josefin Sans |
| Q10 | Static 4.5-star rating | Drop |
| Q11 | "Free delivery / 15 days return" text | Keep |
| Q12 | Product delete | Archive/unarchive |
| Q13 | Migrate v1 MongoDB data | No |
| Q14 | Repo visibility | Public |
| Q15 | H2 in production | Yes (single instance) |
| Q16 | Hosting | Docker Compose only |
| Q17 | Other v1 API consumers | None |

Details: `docs/OPEN_QUESTIONS.md`.

#### Security note
The public v1 repository contains committed `.env` files (database URI, JWT secret) and, in comments in `backend/controller/orderDetails.js`, a Gmail address with its password. Those credentials should be rotated. v2 does not reuse or reproduce any of them.

#### Out of scope
Any implementation code. It starts in #2 after approval.
