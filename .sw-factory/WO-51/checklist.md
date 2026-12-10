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

- [ ] Review subagent spawned per `execution/review.md` and returned a verdict
- [ ] All acceptance criteria from the Work Order and linked requirements are satisfied
- [ ] Architecture is aligned with linked blueprints, or documented drift is accepted
- [ ] Exploratory pass on user-visible or external behavior — not only automated tests; for browser apps, use browser-based testing if available. Brief notes in `review-log.md` or evidence.
- [ ] Latest `review-log.md` verdict is `APPROVED`

- [ ] **Certification: Phase 3 complete. Proceeding to Final Completion.**

## Final Completion Check

- [ ] All phase certifications above are complete
- [ ] Checklist is fully filled out with evidence
- [ ] Review log is complete (`review-log.md`)
- [ ] Implementation plan was followed (`implementation-plan.md`)
- [ ] All intended files are present in the working tree
- [ ] Work order status updated to `in_review`
