<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-10

**Work Order:** WO-10 — feat: phase 9 - hardening and release

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #10 and PR #22. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #10 as written

**PRD reference:** F12 (optional), NFRs ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** all rows (verification) ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 9](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-9-hardening-and-release-issue-10)  
**Blocked by:** #8, #9, Q13, Q16

#### Goal
Prove parity and the non-functional requirements, then release v2.0.0.

#### Acceptance criteria
- [ ] **F12-AC1** An import command reads `mongoexport` JSON files (users, products, addtocarts, books) and writes them into the v2 schema in one run, producing a report of counts and rejected records
- [ ] **F12-AC2** Users keep their bcrypt hashes (v1 `$2a$10$` hashes verify in Spring Security). Emails are lower-cased; collisions after lower-casing are reported and not imported
- [ ] **F12-AC3** Products are mapped to category slugs (`Mouse` → `mouse`; unknown → reported). Images are downloaded from their Cloudinary URLs into image storage
- [ ] **F12-AC4** `books` rows are grouped into orders by (userId, `createdAt` to the minute), the same rule v1's UI used. Unit prices use the product's selling price at import time, and those orders are flagged `imported_price_estimated`
- [ ] **F12-AC5** Running the import again does not duplicate data (checked by a `legacy_id` column)
- [ ] Every Keep/Fix/Complete/Replace/New row of the parity matrix links a passing test (T9.01)
- [ ] PRD §6 non-functional targets met or deviations accepted in writing
- [ ] Release acceptance checklist ([TEST_CASES §10](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md#10-release-acceptance-checklist)) walked through by the owner

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T9.01 | QA | Parity sweep (every matrix row → passing test) |
| T9.02 | QA | Accessibility audit |
| T9.03 | QA | Security review, authorization matrix, scanning |
| T9.04 | QA | Performance (k6, Lighthouse) |
| T9.05 | INF | Backup/restore drill, release image tagging |
| T9.06 | DOC | Final docs, CHANGES_FROM_V1 |
| T9.07 | BE | Optional v1 data importer (F12) |
| T9.08 | — | Owner acceptance, tag `v2.0.0` |

**Exit:** every PRD acceptance criterion has a passing test, NFR targets are met (or deviations accepted in writing), and `v2.0.0` is tagged with images built.

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #10

### Comment by saras1122 on 2026-12-09

##### Plan (sharpened before building)

| Task | What |
|---|---|
| T9.01 | Add a **Verified by** column to every Keep/Fix/Complete/Replace/New row of FEATURE_PARITY_MATRIX, generated from the rows' acceptance criteria and TEST_CASES (test IDs whose AC overlaps). `tools/check-parity.mjs` fails CI if such a row has no test or names a test case with no implementation. Gaps found are fixed in this PR or listed. |
| T9.02 | `e2e/a11y-sweep.spec.ts`: axe (0 serious/critical) on every route of UI_DESIGN §2 as guest, shopper and admin, at 360 and 1280 px. Manual NVDA/keyboard pass → owner checklist. |
| T9.03 | Generated **authorization matrix** test: every handler route × guest (401 unless on the public allowlist), shopper (403 on `/api/admin/**`), admin. Dependabot (maven, npm, actions, docker), CodeQL workflow (Java + TypeScript), `npm audit --omit=dev --audit-level=high` in CI. Headers are already covered by `SecurityIntegrationTest`. OWASP dependency-check is not added (needs an NVD key; Dependabot + CodeQL cover it): recorded as a deviation. |
| T9.04 | `tools/perf/` k6 script (catalogue, cart, checkout, analytics) + how to run it against Docker with demo orders. Not run in CI; Lighthouse likewise manual → deviations to accept. The analytics p95 is already enforced by `AnalyticsPerformanceTest`. |
| T9.05 | CI docker job runs the DEVELOPER_GUIDE §8 **backup/restore drill** (sign up → backup → wipe → restore → the account still signs in). `release.yml`: on a `v*` tag, build and push backend/frontend images to GHCR tagged with the version. |
| T9.06 | `docs/CHANGES_FROM_V1.md`, `docs/RELEASE_READINESS.md` (NFR status, deviations for written acceptance, the owner checklist), README status, TASK_TRACKER. |
| T9.07 | **Not built:** Q13 = No (fresh start, accepted 2026-12-09), so F12 is out of scope. |
| T9.08 | After merge: the owner walks TEST_CASES §10 and accepts the deviations; then `v2.0.0` is tagged (images build from the tag). |

### Comment by saras1122 on 2026-12-09

Owner decision (2026-12-10, in the working session): deviations D1–D6 in docs/RELEASE_READINESS.md are **accepted**, and the release goes ahead without a separate walk-through of the TEST_CASES §10 checklist. Plan: merge #22 when CI is green, tag `v2.0.0-rc.1`, then `v2.0.0`, and close this issue.
