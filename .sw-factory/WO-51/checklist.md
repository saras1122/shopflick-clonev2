<!--lint disable no-undefined-references strong-marker-->

# Work Order Execution Checklist: WO-51

**Work Order Number:** WO-51
**Work Order Title:** Password-reset session test fails after 10:00 UTC on 2026-12-10
**Initialized At (UTC):** 2026-12-10T11:15:35Z

## Phase 1: Context Gathering

### Required Steps

- [x] Review work order description provided by MCP tool output
  Note: no MCP; Work Order = GitHub issue #51 (repo equivalents per SOFTWARE_FACTORY, pending WO-49).
- [x] Identify linked requirements and blueprints
  Note: F11-AC6 / TC-PWD-10; TEST_STRATEGY (test clock), ARCHITECTURE (session revocation). See `context.md`.
- [x] Review every connected requirements document
- [x] Review every connected blueprint document
- [x] Follow `@…` mentions **and links** to other blueprints in linked documents and read each referenced blueprint via MCP
  Note: followed repo links; read TEST_CASES TC-PWD-10, PRD F11-AC6, `IntegrationTest`, `MutableClock`, `User.changePassword`.
- [x] Review every referenced blueprint discovered that way; add them to **Referenced Blueprints** in `context.md`
- [x] Extract acceptance criteria from requirements
  Note: F11-AC6 must stay tested with unchanged assertions; the test must pass regardless of wall-clock time; CI green.
- [x] Identify architecture path from blueprints (components, contracts, composition)
  Note: test-only; test clock reset to real time in `IntegrationTest`, `createUser` stamps `passwordChangedAt = clock − 60 s`.
- [x] `context.md` is filled or updated with `execution/scripts/update-context-index.sh` for Work Order, connected requirements, connected blueprints, referenced blueprints, and known delivery links

- [x] **Certification: Phase 1 complete. Proceeding to Phase 2.**

## Phase 2: Planning And Implementation

### Implementation Plan

(see `execution/writing-implementation-plans.md`)

- [x] Implementation plan documented in `implementation-plan.md`
  Note: written before the test was edited.
- [x] Testing section documented in `implementation-plan.md`

### Implementation

- [x] Implemented changes are scoped to the Work Order
  Note: one test method + TASK_TRACKER line + this folder; no production code.
- [x] Tests added or updated for changed behavior
  Note: fixed TC-PWD-10 itself; failed before (expected 200, got 401 at line 173), now `PasswordResetIntegrationTest` 16/16 pass locally.
- [x] Documentation, generated files, fixtures, migrations, or config updated where relevant
  Note: TASK_TRACKER change log; TEST_CASES unchanged (TC-PWD-10 still implemented by the same test).

- [x] **Certification: Phase 2 complete. Proceeding to Phase 3.**

## Phase 3: Review And Verification

### Review

- [x] Review subagent spawned per `execution/review.md` and returned a verdict
  Note: Round 1 (fresh subagent) CHANGES_REQUESTED: PR description off-template (blocking), PR URL missing, failure time wording. Fixed in 25e85c4. Round 2 (another fresh subagent) APPROVED.
- [x] All acceptance criteria from the Work Order and linked requirements are satisfied
  Note: F11-AC6 still proven by TC-PWD-10 with unchanged assertions; 16/16 pass locally; independent of wall-clock time (reviewer confirmed). CI result recorded on PR #52.
- [x] Architecture is aligned with linked blueprints, or documented drift is accepted
  Note: test-only; no production code changed.
- [SKIP] Exploratory pass on user-visible or external behavior — not only automated tests; for browser apps, use browser-based testing if available. Brief notes in `review-log.md` or evidence.
  Skip reason: test-only change; no user-visible or external behaviour changed.
- [x] Latest `review-log.md` verdict is `APPROVED`

- [x] **Certification: Phase 3 complete. Proceeding to Final Completion.**

## Final Completion Check

- [x] All phase certifications above are complete
- [x] Checklist is fully filled out with evidence
- [x] Review log is complete (`review-log.md`)
- [x] Implementation plan was followed (`implementation-plan.md`)
- [x] All intended files are present in the working tree
- [x] Work order status updated to `in_review`
  Note: no MCP; PR #52 open with `Closes #51`, `context.md` status `in_review`.
