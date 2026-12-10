<!--lint disable no-undefined-references strong-marker-->

# Work Order Execution Checklist: WO-55

**Work Order Number:** WO-55
**Work Order Title:** docs: add the build prompt (prompt_build.md)
**Initialized At (UTC):** 2026-12-10T15:15:35Z

## Phase 1: Context Gathering

### Required Steps

- [x] Review work order description provided by MCP tool output
  Note: GitHub issue #55 (the repo equivalent of the MCP Work Order).
- [x] Identify linked requirements and blueprints
  Note: no PRD feature; the process docs `docs/SOFTWARE_FACTORY.md` and `AGENTS.md`.
- [SKIP] Review every connected requirements document
  Skip reason: no requirement is linked; this adds a documentation file only.
- [x] Review every connected blueprint document
  Note: SOFTWARE_FACTORY.md (execution method and review rules) and AGENTS.md (hard rules: issue, plan, branch, PR, independent review).
- [SKIP] Follow `@…` mentions **and links** to other blueprints in linked documents and read each referenced blueprint via MCP
  Skip reason: no further blueprint bears on adding one root-level Markdown file.
- [SKIP] Review every referenced blueprint discovered that way; add them to **Referenced Blueprints** in `context.md`
  Skip reason: none were followed (see above); `context.md` says "None needed".
- [x] Extract acceptance criteria from requirements
  Note: from issue #55: the file is on `main` with the owner's text unchanged; the tracker records it.
- [SKIP] Identify architecture path from blueprints (components, contracts, composition)
  Skip reason: documentation only; no architecture is involved.
- [x] `context.md` is filled or updated with `execution/scripts/update-context-index.sh` for Work Order, connected requirements, connected blueprints, referenced blueprints, and known delivery links

- [x] **Certification: Phase 1 complete. Proceeding to Phase 2.**

## Phase 2: Planning And Implementation

### Implementation Plan

(see `execution/writing-implementation-plans.md`)

- [x] Implementation plan documented in `implementation-plan.md`
  Note: written before the file was committed.
- [x] Testing section documented in `implementation-plan.md`

### Implementation

- [x] Implemented changes are scoped to the Work Order
  Note: `git diff --name-only main...HEAD` lists only `prompt_build.md`, `docs/TASK_TRACKER.md` and `.sw-factory/WO-55/`.
- [SKIP] Tests added or updated for changed behavior
  Skip reason: no runtime behaviour changes. Checked instead that the committed `prompt_build.md` is byte for byte the owner's file (`git diff --no-index` empty).
- [x] Documentation, generated files, fixtures, migrations, or config updated where relevant
  Note: `docs/TASK_TRACKER.md` change log.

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
