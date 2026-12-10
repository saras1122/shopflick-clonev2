<!--lint disable no-undefined-references strong-marker-->

# Work Order Execution Checklist: WO-49

**Work Order Number:** WO-49
**Work Order Title:** Adopt the Software Factory execution method
**Initialized At (UTC):** 2026-12-10T11:04:25Z

## Phase 1: Context Gathering

### Required Steps

- [x] Review work order description provided by MCP tool output
  Note: Software Factory MCP is not connected; the Work Order is GitHub issue #49, read with `gh issue view 49`.
- [x] Identify linked requirements and blueprints
  Note: requirements = issue #49 scope/acceptance + GOVERNING_PRINCIPLES §6–§7; blueprints = SOFTWARE_FACTORY.md, AGENTS.md, README.md (see `context.md`).
- [x] Review every connected requirements document
- [x] Review every connected blueprint document
- [x] Follow `@…` mentions **and links** to other blueprints in linked documents and read each referenced blueprint via MCP
  Note: followed repo links instead of MCP: CONTRIBUTING.md, ARCHITECTURE.md §1, the PR template, the installed skill files.
- [x] Review every referenced blueprint discovered that way; add them to **Referenced Blueprints** in `context.md`
- [x] Extract acceptance criteria from requirements
  Note: (1) skill installed and committed; (2) `.sw-factory/WO-49/` complete, every item `[x]`/`[SKIP]`, final verdict `APPROVED` by a separate review subagent; (3) SOFTWARE_FACTORY.md, AGENTS.md, README (and CONTRIBUTING, which summarises the process) consistent; (4) CI green.
- [x] Identify architecture path from blueprints (components, contracts, composition)
  Note: docs-only; the "architecture" is the process: stations 1–8 in SOFTWARE_FACTORY.md, with station 6 now run by a review subagent and recorded in `review-log.md`.
- [x] `context.md` is filled or updated with `execution/scripts/update-context-index.sh` for Work Order, connected requirements, connected blueprints, referenced blueprints, and known delivery links

- [x] **Certification: Phase 1 complete. Proceeding to Phase 2.**

## Phase 2: Planning And Implementation

### Implementation Plan

(see `execution/writing-implementation-plans.md`)

- [x] Implementation plan documented in `implementation-plan.md`
  Note: written before any change except the skill install (bootstrap: the init script ships inside the skill); summary posted on issue #49.
- [x] Testing section documented in `implementation-plan.md`

### Implementation

- [x] Implemented changes are scoped to the Work Order
  Note: changed files are only the skill (plus its LICENSE), `skills-lock.json`, `.sw-factory/`, README, AGENTS, CONTRIBUTING, SOFTWARE_FACTORY, IMPLEMENTATION_PLAN (one anchor link) and TASK_TRACKER (`git diff --name-only main...HEAD` checked). No product code.
- [SKIP] Tests added or updated for changed behavior
  Skip reason: documentation and agent configuration only; no runtime behaviour changes. Verified instead by the plan's checks: 0 broken relative links or anchors across the changed docs (README, AGENTS, CONTRIBUTING, SOFTWARE_FACTORY, `.sw-factory/README.md`), no secret values in the change (the only `.env` value it contains is the public `http://localhost:3000`, which is also in `.env.example`), `npx skills ls` lists `software-factory`.
- [x] Documentation, generated files, fixtures, migrations, or config updated where relevant
  Note: TASK_TRACKER change log updated; CONTRIBUTING aligned with SOFTWARE_FACTORY.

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
